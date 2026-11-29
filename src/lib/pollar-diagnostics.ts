import { config } from "./env";

/** Translate Pollar error codes into the exact dashboard fix. */
export function explainPollarError(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error ?? "Unknown error");
  if (raw.includes("APPLICATION_HAS_NO_REDIRECT_URIS")) {
    return `${raw} — Go to dashboard.pollar.xyz → Developers → Websites → Allowed redirect URIs and add ${window.location.origin}.`;
  }
  if (raw.includes("REDIRECT_URI_NOT_ALLOWED")) {
    return `${raw} — Add ${window.location.origin} under Allowed redirect URIs in the Pollar dashboard.`;
  }
  if (raw.includes("ORIGIN_NOT_ALLOWED")) {
    return `${raw} — Add ${window.location.origin} under Allowed origins in the Pollar dashboard.`;
  }
  if (raw.includes("API_KEY_NOT_FOUND") || raw.includes("API_KEY_TYPE_NOT_ALLOWED")) {
    return `${raw} — Use a publishable key (pub_testnet_ or pub_mainnet_), not a secret key, and make sure it belongs to this app.`;
  }
  if (raw.includes("SDK_WALLET_NOT_READY")) {
    return `${raw} — The wallet is still being created on-chain. Wait a few seconds and retry.`;
  }
  return raw;
}

/** What the browser is actually sending to Pollar. */
export function pollSetupInfo() {
  const key = config.pollarPublishableKey;
  return {
    hasKey: key.startsWith("pub_"),
    keyPrefix: key ? `${key.slice(0, 12)}…` : "none",
    network: key.startsWith("pub_mainnet_") ? "mainnet" : key.startsWith("pub_testnet_") ? "testnet" : "unknown",
    origin: typeof window !== "undefined" ? window.location.origin : "server",
  };
}
