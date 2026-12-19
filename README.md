# QuietPayroll (formerly VeilPay)

Confidential payroll ledger built with Zama FHEVM for the BNB Smart Chain testnet track.

## What is implemented

- Owner-controlled public payroll batch metadata.
- Salary values accepted as FHE-encrypted uint64 inputs with input proofs.
- Persistent ciphertext access granted to the employee and contract.
- Encrypted payroll aggregate updated without exposing salary amounts.
- Employees can retrieve only their own encrypted salary handle.
- Salary replacement subtracts the previous encrypted salary before adding the new one.

## What remains

This contract records encrypted payroll values; it does not transfer tokens, prove that payroll is funded, implement payroll authorization workflows, or provide an auditor disclosure flow. Employee addresses and batch membership remain public. A production-ready submission still needs client-side input encryption/decryption using the Zama relayer SDK, end-to-end FHEVM tests, BNB testnet deployment, wallet UX, and demo evidence.

## Setup

Node.js 20+ and npm 7+ are required.

```bash
npm install
npm run compile
npm test
```

## BNB Smart Chain Testnet deployment

Set a funded testnet private key and optional RPC override:

```bash
export PRIVATE_KEY=0x...
export BSC_TESTNET_RPC_URL=https://bsc-testnet-dataseed.bnbchain.org
npm run deploy:bsc-testnet
```

The deployment script refuses to run unless the selected network is `bscTestnet` (chain ID 97).

## Privacy model

- Public: employer/owner, employee wallet addresses, batch identifiers, timestamps, transaction metadata, ciphertext handles.
- Encrypted: salary values and aggregate payroll total.
- Access: each employee is granted access to their own salary ciphertext; the contract retains access for encrypted updates.
- Not provided yet: token settlement, selective auditor disclosure, payroll funding attestations, or a third-party security audit.

## References

- [Zama FHEVM Hardhat template](https://github.com/zama-ai/fhevm-hardhat-template)
- [Zama Protocol on BNB Chain](https://www.zama.org/post/zama-is-now-multichain-bringing-confidentiality-to-the-bnb-chain-ecosystem)

Unaudited hackathon software. Do not use with production funds.
