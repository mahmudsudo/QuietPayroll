# BNB Privacy Hackathon — Zama Submission Pack

## Project
**QuietPayroll — Encrypted salaries and confidential USDC payouts**

One-line: Store salary values as FHE ciphertexts, let employees decrypt only their own records, and pay employees with confidential USDC on BNB Smart Chain.

- Track: Zama — Confidential Onchain Finance
- Repository: https://github.com/mahmudsudo/veilpay
- Demo: https://quietpayroll.onrender.com
- Network: BNB Smart Chain Testnet, chain ID 97
- Protocol: Zama FHEVM and confidential-token SDK

## What it does
QuietPayroll combines two layers.

1. A custom FHE salary ledger. Salary inputs are encrypted client-side, stored as euint64 ciphertexts within each payroll batch and updated through FHE arithmetic. Employees receive ACL permission for their own salary handle. The owner must explicitly grant ACL access to the encrypted payroll aggregate before decrypting it.
2. Confidential USDCMock payouts using Zama's deployed cUSDCMock wrapper. The frontend discovers wrapper pairs from the on-chain registry and supports shielding, confidential transfers and unshielding.

The custom ledger does not itself move tokens. Payouts use the confidential token wrapper. Wallet addresses, transaction timing and contract interactions remain public.

## Demo sequence
1. Connect a wallet to BNB Smart Chain Testnet.
2. Select cUSDCMock from the registry and authorize a decryption permit.
3. Mint 10 test USDCMock units, then shield a small amount into confidential balance.
4. Send a confidential payout to an employee test wallet.
5. Deploy QuietPayroll using the GitHub Actions workflow if not already deployed.
6. Open a payroll batch and submit an encrypted salary.
7. Connect as the employee and decrypt only their own salary.
8. Connect as the owner, explicitly grant access to the encrypted aggregate, then decrypt it.

Do not claim the ledger is deployed until its contract address is set in the Render app.

## X post draft
Payroll should not expose everyone's salary on a public blockchain.

QuietPayroll uses Zama FHE on BNB Smart Chain: encrypted salary records, employee-specific decryption access and confidential USDC payouts through cUSDCMock.

The salary ledger and token payout are separate, explicit flows. The owner must grant access to the aggregate before decrypting it.

Demo: https://quietpayroll.onrender.com
Code: https://github.com/mahmudsudo/veilpay

@zama @BNBCHAIN #ZamaDeveloperProgram #BNBPrivacyHackathon

## 3-minute video outline
0:00–0:25 — Problem: public salary amounts expose sensitive employee and company information. Payroll needs computation and settlement without making salary data public.

0:25–0:55 — Product: introduce QuietPayroll and explain its two layers: encrypted salary ledger and confidential token payout.

0:55–1:30 — Confidential token demo: connect to BNB testnet, select cUSDCMock, authorize the private balance, shield test USDCMock and send a confidential payout.

1:30–2:10 — Encrypted salary demo: open a payroll batch, encrypt a salary with the Zama SDK and submit the encrypted input proof to QuietPayroll.

2:10–2:40 — Access control: show employee-only salary decryption. Then show the owner's separate explicit ACL grant for the encrypted payroll total.

2:40–3:00 — Close: explain why confidentiality is essential to payroll and show repo, deployed app and BNB testnet contract.

## Previous-season Zama community bonus

The earlier VeilRun submission was made under the same GitHub account (mahmudsudo) in a previous Zama Developer Program season. Zama's published bonus rules say a prior-season submitter can share the additional 10,000 cUSDT pool if they win any BNB Privacy Hackathon track with a project that integrates Zama Protocol, using the same GitHub account. This is a shared pool, not a guaranteed 10,000 cUSDT per winner.

## Submission checklist
- [x] Public source repository
- [x] Live web app on Render
- [x] Zama React SDK and BNB testnet integration
- [x] FHE salary contract and tests
- [x] Manual GitHub Actions deployment workflow
- [ ] Add BSC_TESTNET_PRIVATE_KEY to repository Actions secrets
- [ ] Run Deploy QuietPayroll to BNB Testnet workflow
- [ ] Set NEXT_PUBLIC_PAYROLL_ADDRESS on Render
- [ ] Complete an end-to-end confidential payout and encrypted salary demo
- [ ] Publish X post and upload 3-minute video
- [ ] Paste all links into HackQuest
