"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { IndexedDBStorage, createConfig, indexedDBStorage } from "@zama-fhe/sdk";
import { bscTestnet as fheBscTestnet } from "@zama-fhe/sdk/chains";
import { web } from "@zama-fhe/sdk/web";
import { ViemProvider, ViemSigner } from "@zama-fhe/sdk/viem";
import { ZamaProvider } from "@zama-fhe/react-sdk";
import {
  createWalletClient,
  createPublicClient,
  custom,
  http,
  getAddress,
  type Address,
} from "viem";
import { bscTestnet, BSC_TESTNET_RPC_URL } from "@/lib/config";
import { getEthereumProvider } from "@/lib/ethereum";

const permitStorage = new IndexedDBStorage("QuietPayrollPermitStore");
const queryClient = new QueryClient();
const relayerProxyUrl =
  typeof window === "undefined" ? "http://localhost/api/relayer" : `${window.location.origin}/api/relayer`;

export function Providers({ children }: { children: ReactNode }) {
  const liveAccounts = useRef<readonly string[]>([]);
  const seeded = useRef(false);
  const [walletKey, setWalletKey] = useState(0);

  useEffect(() => {
    const ethereum = getEthereumProvider();
    if (!ethereum) return;
    ethereum.request({ method: "eth_accounts" }).then((accounts: unknown) => {
      liveAccounts.current = accounts as string[];
      seeded.current = true;
      if (liveAccounts.current.length) setWalletKey(k => k + 1);
    }).catch(() => { seeded.current = true; });
    const onAccounts = (accounts: unknown) => {
      const next = accounts as string[];
      const previous = liveAccounts.current[0];
      liveAccounts.current = next;
      if (seeded.current && next[0] !== previous) setWalletKey(k => k + 1);
    };
    const onChain = () => {
      setWalletKey(k => k + 1);
      queryClient.invalidateQueries();
    };
    // The app can request wallet access after this provider has mounted.
    // Refresh the SDK signer explicitly instead of relying only on the
    // wallet's optional accountsChanged event.
    const onWalletConnected = () => {
      ethereum.request({ method: "eth_accounts" }).then((accounts: unknown) => {
        liveAccounts.current = accounts as string[];
        setWalletKey(k => k + 1);
      }).catch(() => undefined);
    };
    ethereum.on("accountsChanged", onAccounts);
    ethereum.on("chainChanged", onChain);
    window.addEventListener("quietpayroll:wallet-connected", onWalletConnected);
    return () => {
      ethereum.removeListener("accountsChanged", onAccounts);
      ethereum.removeListener("chainChanged", onChain);
      window.removeEventListener("quietpayroll:wallet-connected", onWalletConnected);
    };
  }, []);

  const config = useMemo(() => {
    const ethereum = getEthereumProvider();
    const publicClient = createPublicClient({ chain: bscTestnet, transport: http(BSC_TESTNET_RPC_URL) });
    const provider = new ViemProvider({ publicClient });
    const chain = { ...fheBscTestnet, relayerUrl: relayerProxyUrl, network: BSC_TESTNET_RPC_URL } as const;
    let signer: ViemSigner | undefined;
    if (ethereum) {
      const raw = liveAccounts.current[0];
      const account = raw ? (getAddress(raw) as Address) : undefined;
      const walletClient = createWalletClient({
        ...(account ? { account } : {}),
        chain: bscTestnet,
        transport: custom(ethereum),
      });
      signer = new ViemSigner({ walletClient, ethereum });
    }
    return createConfig({
      chains: [chain],
      provider,
      signer,
      storage: indexedDBStorage,
      permitStorage,
      relayers: { [chain.id]: web() },
    });
  }, [walletKey]);

  return <QueryClientProvider client={queryClient}><ZamaProvider key={walletKey} config={config}>{children}</ZamaProvider></QueryClientProvider>;
}
