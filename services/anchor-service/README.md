# Flow Anchor Service

Node service that signs `record_receipt` on the deployed `flow-receipts` program. The main app runs its server in a Cloudflare Worker, which cannot bundle `@solana/web3.js`, so this service is deployed separately.

```bash
cd services/anchor-service
npm install
VITE_RECEIPT_PROGRAM_ID=<deployed program id> \
VITE_SOLANA_RPC_URL=https://api.devnet.solana.com \
RECEIPT_AUTHORITY_SECRET_KEY=<base58 secret key> \
npm start
```

Set `ANCHOR_SERVICE_URL=http://localhost:8787/receipt` in the main app's `.env`.
