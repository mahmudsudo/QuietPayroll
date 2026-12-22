import { defineChain } from "viem";
import { bscTestnet as viemBscTestnet } from "viem/chains";

export const BSC_TESTNET_CHAIN_ID = 97;
export const BSC_TESTNET_CHAIN_ID_HEX = "0x61";
export const BSC_TESTNET_RPC_URL =
  process.env.NEXT_PUBLIC_BSC_TESTNET_RPC_URL || "https://bsc-testnet.publicnode.com";
export const BSC_TESTNET_EXPLORER = "https://testnet.bscscan.com";

export const bscTestnet = defineChain({
  ...viemBscTestnet,
  rpcUrls: { default: { http: [BSC_TESTNET_RPC_URL] } },
  blockExplorers: {
    default: { name: "BscScan Testnet", url: BSC_TESTNET_EXPLORER },
  },
});
