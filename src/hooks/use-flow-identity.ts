"use client";

import { usePollar } from "@pollar/react";

/**
 * A stable account key for backend records.
 *
 * Pollar can authenticate a user before the app's wallet exists (the dashboard
 * currently has walletProvisioning NONE). Deriving the key only from
 * wallet.address made every page think a signed-in user was signed out.
 */
export function useFlowIdentity() {
  const pollar = usePollar();
  const auth = pollar.getClient().getAuthState();

  const sessionId =
    auth.step === "authenticated"
      ? auth.session.user.id ?? auth.session.userId ?? auth.session.clientSessionId
      : "";

  return {
    ...pollar,
    identity: pollar.wallet?.address ?? sessionId,
    hasWallet: pollar.hasWallet,
    isAuthenticated: pollar.isAuthenticated,
  };
}
