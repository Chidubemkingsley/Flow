"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { PollarProvider as PollarReactProvider, usePollar } from "@pollar/react";
import { solanaWalletStandardAdapters } from "@pollar/solana-wallet-standard-adapter";
import { config } from "@/lib/env";
import i18n from "@/i18n";

/** Wait for Pollar to finish restoring the saved session before rendering
 * pages, so a signed-in user is never shown the sign-in state on a cold load. */
function SessionReady({ children }: { children: ReactNode }) {
  const { getClient } = usePollar();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    getClient()
      .ready()
      .catch(() => undefined)
      .finally(() => setReady(true));
  }, [getClient]);

  if (!ready) return null;
  return <>{children}</>;
}

/**
 * One provider, one stable client config. Never remount it after login —
 * that resets the auth store and makes the main app look signed out.
 */
export function FlowPollarProvider({ children }: { children: ReactNode }) {
  // Keep the i18n module in the production bundle even if a bundler ignores
  // side-effect-only imports.
  void i18n;

  const client = useMemo(
    () => ({
      apiKey: config.pollarPublishableKey,
      walletAdapters: [...solanaWalletStandardAdapters()],
      ...(typeof window !== "undefined"
        ? { oauthRedirectUri: window.location.origin }
        : {}),
    }),
    [],
  );

  return (
    <PollarReactProvider client={client}>
      <SessionReady>{children}</SessionReady>
    </PollarReactProvider>
  );
}
