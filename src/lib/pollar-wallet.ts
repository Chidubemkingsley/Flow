/**
 * Wallet readiness guard derived from Pollar's documented lifecycle:
 * login() returns before the on-chain account exists (provisioning CREATING),
 * and any payment before READY answers SDK_WALLET_NOT_READY.
 */
export type PollarWalletLike = {
  address: string | null;
  provisioning?: "NONE" | "CREATING" | "READY" | string;
  chain?: string;
} | null;

export function walletReady(wallet: PollarWalletLike): boolean {
  return !!wallet?.address && wallet.provisioning === "READY";
}

export function walletStatus(wallet: PollarWalletLike): string {
  if (!wallet) return "No wallet for this session";
  if (wallet.provisioning === "NONE") return "Wallet not created";
  if (wallet.provisioning === "CREATING") return "Creating wallet on-chain…";
  if (wallet.provisioning === "READY") return "Wallet ready";
  return "Wallet status unknown";
}

export function shortAddress(address: string): string {
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
