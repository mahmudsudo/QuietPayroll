# VeilPay — confidential payroll on BNB Chain

VeilPay is a private payroll and treasury workflow: prepare a multi-recipient payout batch, validate it, and settle amounts through confidential onchain computation so employee compensation and treasury positions are not exposed in public calldata or state.

## Design principles
- Confidentiality must be essential to the workflow, not a decorative UI toggle.
- Separate public metadata (batch identifier, lifecycle, timestamps) from confidential amounts and balances.
- Require explicit human confirmation before any transaction.
- Keep testnet-only defaults and clearly label unaudited contracts.

## Planned architecture
- Frontend: Next.js + TypeScript.
- Contracts: Solidity + Zama FHEVM integration on BNB Chain testnet.
- Workflow: draft batch → validate recipients and totals → encrypt amounts → submit confidential batch → authorized result/decryption flow.
- Tests: contract unit tests, encryption-flow tests, and end-to-end testnet evidence.

## Important naming note
The name "VeilPay" is already used by another publicly listed project. Before external submission, choose a distinct product name and update the repository title/metadata to avoid confusion or any appearance of affiliation.

## Status
Bootstrap only. No contract deployment, audit, or testnet transaction is claimed.
