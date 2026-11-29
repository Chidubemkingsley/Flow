/**
 * Browser-safe configuration.
 *
 * Vite only exposes variables prefixed with VITE_. Everything in here must be
 * safe to ship to the browser: the Pollar *publishable* key, an RPC URL, the
 * USDC mint and your own program id. Secrets stay in server functions.
 */
const env = import.meta.env;

export const config = {
  pollarPublishableKey: (env["VITE_POLLAR_PUBLISHABLE_KEY"] ?? "") as string,
  solanaRpcUrl: (env["VITE_SOLANA_RPC_URL"] ?? "https://api.devnet.solana.com") as string,
  usdcMint: (env["VITE_USDC_MINT"] ??
    "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU") as string,
  receiptProgramId: (env["VITE_RECEIPT_PROGRAM_ID"] ?? "") as string,
  /** App treasury that receives USDC before the biller API settles the bill. */
  treasuryAddress: (env["VITE_TREASURY_ADDRESS"] ?? "") as string,
  explorerCluster: "devnet" as const,
};

export const hasPollar = config.pollarPublishableKey.startsWith("pub_");
export const hasOnChainProgram = config.receiptProgramId.length > 0;

/** Pollar sends SPL amounts in the mint's smallest unit (USDC = 6 decimals). */
export const toBaseUnits = (usdc: number): string =>
  BigInt(Math.round(usdc * 1_000_000)).toString();

export const explorerTxUrl = (signature: string) =>
  `https://explorer.solana.com/tx/${signature}?cluster=${config.explorerCluster}`;

export const explorerAddressUrl = (address: string) =>
  `https://explorer.solana.com/address/${address}?cluster=${config.explorerCluster}`;
