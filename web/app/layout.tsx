import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "QuietPayroll — Confidential Payroll on BNB Chain",
  description: "Encrypted payroll records and private USDC payouts using Zama FHE on BNB Smart Chain testnet.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body><Providers>{children}</Providers></body></html>;
}
