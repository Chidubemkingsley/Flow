# Flow — pay any bill in any country with USDC on Solana

Flow turns a plain-language request like *"pay ₦2,000 airtime for mum"* into a paid bill with a receipt anchored on Solana. You sign in with Google, never see a seed phrase, never buy gas, and never stand in a queue.

There is no mock data in this app. Balances, bills, receipts, scores, credit positions, settings, profiles and the destination list all come from Pollar, Supabase, Groq or the Solana program. If a service is not configured, the UI shows the configuration error instead of invented numbers.

## What each service does

- **Pollar** — Google login, Solana wallet, USDC `sendPayment` with sponsored fees, on/off-ramps, transaction history.
- **Groq** — parses the sentence into a structured bill (country, biller, recipient, amount). Runs in a server function; the key never reaches the browser. It never touches money.
- **Biller API** — delivers airtime, data or electricity to the recipient.
- **Anchor program** — `flow-receipts` stores one receipt PDA per settled bill.
- **Supabase** — bills, receipts, profiles, agent settings, autopay rules, credit ledger, supported countries.
- **Solana** — fast, cheap settlement plus verifiable proof of every payment.

## Coverage — stated honestly

The app never claims a hardcoded country count. The schema seeds 28 destinations: the existing African, Indian and Mexican ones plus Spanish-speaking South America (Argentina, Chile, Colombia, Peru, Uruguay, Bolivia, Paraguay, Venezuela, Ecuador) and Asia (Indonesia, Vietnam, Thailand, Malaysia, Singapore, Pakistan, Bangladesh, Nepal, Sri Lanka, South Korea, Japan, China).

These 28 are **quotable destinations, not confirmed payable corridors**. Delivery still depends on your biller provider supporting each country. The landing page, the pay screen and this README all state the same thing.

FX rates are not hardcoded. `src/lib/fx.ts` fetches live USD rates from the free `open.er-api.com` endpoint (updated daily, no key), caches them for six hours, and refreshes the cached rate in `supported_countries` when it is older than 12 hours. The pay screen shows the rate source and timestamp. The landing page displays the actual number of active rows.

To go beyond the seeded list, set `BILLER_COUNTRIES_URL` to your provider's catalogue endpoint and click "Sync countries from biller" on the Agent settings page. The provider's countries are upserted with live FX rates. DingConnect advertises 150+ countries and 500+ operators; Flow reaches that coverage once such a provider is connected, not before.

VTpass authentication: POST requests need `api-key` and `secret-key` headers; GET requests need `api-key` and `public-key` headers. Copy all three from your VTpass profile → API Keys tab. VTpass sandbox base URL is `https://sandbox.vtpass.com/api/` and live base URL is `https://vtpass.com/api/`. A sandbox wallet balance (for example 2,000,000 NGN) is test credit, not real money.

## Fiat rails — what actually works

Documented from `docs.pollar.xyz` operator guide (Providers, Routes, Sandbox anchor, Cards):

- **Live Pollar fiat corridors:** Abroad Finance covers BRL (Pix) and COP (BreB); Etherfuse covers MXN via SPEI with provider KYC; Stereum covers BOB by bank QR and bank withdrawal on Polygon; Anclap is a SEP-24 hosted anchor whose countries are set in the dashboard. Bridge and PagFinance are marked upcoming.
- **Testnet only:** the ARS / PEN / COP anchor at `sandbox-anchor.pollar.xyz` explicitly moves no real money. Flow never presents those as live cash-out.
- **Everywhere else:** Pollar still gives the user a Solana wallet from Google login, sponsored USDC transfers, history and a Live virtual card (funded from the wallet, subject to provider KYC). What is missing is a local fiat rail — that needs a third-party ramp/biller such as DingConnect, synced through `BILLER_COUNTRIES_URL`.

`src/lib/corridors.ts` holds this researched status per country. The landing page's "Check your country" popup lists all seeded destinations with their real status, and the landing page always shows the seeded destination count even before Supabase is configured.

## Wallet flow

`login({ provider: 'google' })` performs a full-page OAuth redirect — do not navigate after calling it. The SDK creates the Solana wallet at login; `wallet.provisioning` goes from `CREATING` to `READY`, and any payment before `READY` returns `SDK_WALLET_NOT_READY`. The dashboard and pay screen now guard every money action with `walletReady()`, show the actual wallet status, and expose `openRampModal()` for on/off-ramp and `openCardModal()` for the virtual card. With sponsor transfers enabled in the dashboard, the app's GAS wallet pays fees and creates recipient token accounts, so users need no SOL.

## Do you need to deploy a contract?

Only for on-chain receipts. Google login, Pollar wallets, USDC payments, biller settlement and Supabase records all work without it. If the anchor service is unavailable, the app skips anchoring instead of failing the bill — the receipt stays in Supabase.

### Already deployed on devnet

- Program ID: `7grNw7gyFEhNLfMv24a7frpcv4KUeVwopoy1tgTXmvJK`
- Deploy signature: `5uMxiSEBmSgEdBmTBdLGU4kuhYQ52CTUBohJWgoZ4kHVMS3Gd4cLAyGcB9sYJNLM7JamtvWC6D8DWKEHZ72kSkFL`
- IDL account: `J61zbqt1qE4Dhh6pJziXcsyEt9PsjwAjmeQPGCsrSy6c`
- Upgrade authority: the keypair at `~/.config/solana/id.json`

The same program ID is set in `Anchor.toml`, in `declare_id!()` in `programs/flow-receipts/src/lib.rs`, in `VITE_RECEIPT_PROGRAM_ID` in the app `.env`, and in `services/anchor-service/.env`. The generated IDL is copied to `src/idl/flow_receipts.json`.

### How it was deployed (repeatable)

```bash
# 1. Fund the deployer on devnet
solana-keygen new -o ~/.config/solana/id.json
solana airdrop 2   # if rate-limited, transfer SOL from another funded wallet

# 2. Build the program
anchor build
# Anchor 0.32 generates the IDL but not the .so or the program keypair here.
mkdir -p target/deploy
solana-keygen new --no-bip39-passphrase --silent --outfile target/deploy/flow_receipts-keypair.json
solana-keygen pubkey target/deploy/flow_receipts-keypair.json

# 3. Put that id in declare_id!() and Anchor.toml, then rebuild both outputs
anchor build
cargo build-sbf --manifest-path programs/flow-receipts/Cargo.toml --sbf-out-dir target/deploy

# 4. Deploy and wire the id into the app
anchor deploy --provider.cluster devnet
cp target/idl/flow_receipts.json src/idl/flow_receipts.json
# VITE_RECEIPT_PROGRAM_ID=<program id> in .env

# 5. Fund the authority keypair used by the anchor service
solana-keygen new --no-bip39-passphrase -o ~/flow-authority.json
AUTH=$(solana-keygen pubkey ~/flow-authority.json)
solana transfer "$AUTH" 0.5 --keypair ~/.config/solana/id.json \
  --url https://api.devnet.solana.com --allow-unfunded-recipient
node --input-type=module -e "import fs from 'node:fs';import bs58 from 'bs58';console.log(bs58.encode(new Uint8Array(JSON.parse(fs.readFileSync(process.env.HOME+'/flow-authority.json')))))"
```

The last command prints the base58 secret. Put it in `services/anchor-service/.env` as `RECEIPT_AUTHORITY_SECRET_KEY`, along with `VITE_RECEIPT_PROGRAM_ID`, `VITE_SOLANA_RPC_URL` and `PORT=8787`.

### Run the anchor service

```bash
cd services/anchor-service
npm install
node --env-file=.env server.mjs
curl http://localhost:8787/health
```

A successful health check returns the deployed program ID. A test write through `POST /receipt` produced PDA `9KM7nAG6dDeVJ1aN7grEKupQtrJacDxSWbqVZdm8zd4c` and signature `2U3hUstH771pcUSs58oLRgaKkdLMo96PJcNCEjarh577Rz8JFkugpDiaKuxS2ZME7Zn3uhSN1qTVg3TWfDcHnC7x`.

If you skip all of this, leave `VITE_RECEIPT_PROGRAM_ID` empty and do not run the anchor service — receipts remain in Supabase only.

## Dev ports 8080–8085

`bun run dev:ports` runs the real Vite server on **8080** and lightweight HTTP proxies on **8081–8085**, all forwarding to 8080. A browser opened on any of those ports loads the same app.

Pollar checks the browser `Origin` header, so serving the ports is not enough: every origin must be registered in the dashboard. Create a Personal Access Token in the dashboard account sidebar with `applications:write`, set `POLLAR_PAT` and `POLLAR_APP_ID` in `.env`, then run `bun run pollar:register-origins`. The script uses the MCP Gateway tools `update_application_domains` and `update_application_redirect_uris` to register all six origins, then `check_application_readiness`.

Both MCP tools **replace** the entire list, so if you need other origins (staging, production), add them to the `ORIGINS` array in `scripts/register-origins.mjs` before running it. If you prefer not to use a PAT, add `http://localhost:8080` through `http://localhost:8085` manually under Developers → Websites → both allowlists.

## Languages

The app has a real language switcher in the landing header and the app sidebar. It supports 15 languages: English, Spanish, Portuguese, Indonesian, Vietnamese, Thai, Chinese, Japanese, Korean, Hindi, Urdu, Bengali, Filipino, Malay and Swahili. The selection is saved in local storage and detected from the browser on first visit. Every destination has a sensible default language in `COUNTRY_LANGUAGE` (for example `AR → es`, `ID → id`, `VN → vi`, `PK → ur`, `JP → ja`), and switching country in the pay form can be paired with the matching language.

Translations live in `src/i18n/resources.ts` and are loaded through `i18next` + `react-i18next`. Missing keys fall back to English, so a partially translated language remains usable. Groq is told the interface language and is instructed to parse requests in any of these languages into the same structured bill — so a user can type "recarga de 2000 pesos para mi mamá" or "₫500,000 cho mẹ" and get the same result as the English example.

## Stack

- TanStack Start + React 19 + TypeScript + Tailwind 4
- `@pollar/react` / `@pollar/core` 0.12 — login, wallets, payments, ramps
- `@pollar/solana-wallet-standard-adapter` — Phantom / Solflare / Backpack login
- `i18next` + `react-i18next` + `i18next-browser-languagedetector` — 15-language UI
- `ai` + `@ai-sdk/groq` + `zod` — multilingual bill parsing
- `@supabase/supabase-js` — persisted data over HTTP
- `@solana/web3.js` + `@coral-xyz/anchor` in `services/anchor-service/` — receipt writes
- `axios` — biller API calls

## Setup

1. Run `src/lib/db/schema.sql` in your Supabase SQL editor. It creates `bills`, `receipts`, `profiles`, `agent_settings`, `autopay_rules`, `credit_positions`, `supported_countries` and the `reliability_scores` view.
2. Copy `.env.example` to `.env` and fill in every value. Browser values use the `VITE_` prefix; secrets never do.
3. In `dashboard.pollar.xyz` → your app:
   - enable **Solana** under Wallets → Settings → Enabled chains;
   - enable **USDC** as a token and turn on **sponsor transfers** so users pay no gas;
   - under **Developers → Websites**, add your exact dev origin (for example `http://localhost:5173`) to **Allowed origins**;
   - on the same page, add it to **Allowed redirect URIs** too. If that list is empty, every Google login fails with `APPLICATION_HAS_NO_REDIRECT_URIS`.
4. Deploy the program with `anchor build && anchor deploy --provider.cluster devnet`. Copy `target/idl/flow_receipts.json` into `src/idl/`, and set `VITE_RECEIPT_PROGRAM_ID` in both the app and the anchor service.
5. Start the anchor service: `cd services/anchor-service && npm install && npm start`, and set `ANCHOR_SERVICE_URL` in the app.
6. `bun install && bun run dev`. Read the local URL in the terminal and make sure it matches what you registered in step 3.

## If Google sign-in fails

The error is shown on the landing page. Match it to the fix:

- `APPLICATION_HAS_NO_REDIRECT_URIS` → add the origin under **Allowed redirect URIs**.
- `REDIRECT_URI_NOT_ALLOWED` → the origin is not covered by that list.
- `ORIGIN_NOT_ALLOWED` → add the origin under **Allowed origins**.
- `API_KEY_NOT_FOUND` → the publishable key is wrong or belongs to another app.
- Missing key → set `VITE_POLLAR_PUBLISHABLE_KEY` with a `pub_testnet_` or `pub_mainnet_` key.

Google needs no OAuth credentials in your app — Pollar handles the consent screen. Use `openLoginModal()` (the documented entry point) rather than calling `login()` directly; the modal handles the redirect and "Authenticating..." callback states.

If Pollar cannot load `/v3/applications/config` for your origin (for example `config: error` with `http://localhost:8082`), the provider automatically falls back to a local `appConfig`, which the docs define as a replacement that skips that fetch. This keeps the app usable while you register the exact origin — including protocol and port — under **Developers → Websites → Allowed origins** and **Allowed redirect URIs** in the dashboard. The fallback does not bypass origin checks on later API calls; if the origin is still wrong, login will surface the specific Pollar error code.

## Where the deployed addresses go

Pollar needs **no contract address** — only `VITE_POLLAR_PUBLISHABLE_KEY`; chains, assets and providers are dashboard config. The secret key is `sec_testnet_` / `sec_mainnet_` and stays on the server.

Your program id goes in `VITE_RECEIPT_PROGRAM_ID`: `src/lib/solana.ts` uses it with plain JSON-RPC to read receipts, and the anchor service uses it with `RECEIPT_AUTHORITY_SECRET_KEY` to sign `record_receipt`. The USDC mint is the Circle constant in `VITE_USDC_MINT`.

Pollar-managed Solana wallets can only call `sendPayment` (`buildTx` / `signTx` are unavailable on Solana), so they cannot invoke your program. The browser sends USDC, the anchor service signs the receipt, and Supabase stores both sides of the record.

## Screens

- Landing page — product context, four-step flow, Groq explanation, live coverage count
- `/app` — real Pollar balance, reliability score, recent bills
- `/app/pay` — Groq parsing, live quote, USDC payment, biller settlement, on-chain receipt
- `/app/receipts` — persisted bills with payment signatures and receipt PDAs
- `/app/credit` — borrow/repay against verified bill history
- `/app/settings` — persisted agent allowances, autopay rules, kill switch
- `/app/profile` — name, email, phone, country, city, preferred currency, notification preferences

## Commands

```bash
bun install
bun run dev
npx tsc --noEmit
npx vitest run
bun run build
```
