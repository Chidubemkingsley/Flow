import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-only database client. Supabase talks plain HTTP, so it works in the
 * Cloudflare Worker runtime. The service-role key must never be exposed to
 * the browser (no VITE_ prefix).
 */
let client: SupabaseClient | null = null;

export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env["SUPABASE_URL"];
  // New Supabase secret keys (sb_secret_...) replace legacy service_role keys.
  const key =
    process.env["SUPABASE_SECRET_KEY"] ??
    process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!url || !key) {
    throw new Error(
      `Database not configured in this server process: SUPABASE_URL=${url ? "set" : "missing"}, SUPABASE_SECRET_KEY=${process.env["SUPABASE_SECRET_KEY"] ? "set" : "missing"}, SUPABASE_SERVICE_ROLE_KEY=${process.env["SUPABASE_SERVICE_ROLE_KEY"] ? "set" : "missing"}. Put them in /home/emperor-caesar/drips/Flow/.env and restart the dev server.`,
    );
  }
  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: fetch },
  });
  return client;
}

export type BillRow = {
  id: string;
  owner: string;
  provider_ref: string;
  country: string;
  biller: string;
  recipient: string;
  local_amount: number;
  fiat_currency: string;
  usd_amount: number;
  fee_usd: number;
  solana_signature: string | null;
  status: string;
  created_at: string;
};

export type ReceiptRow = {
  id: string;
  bill_id: string;
  owner: string;
  pda: string;
  signature: string;
  created_at: string;
};

export type AgentSettingsRow = {
  owner: string;
  paused: boolean;
  whatsapp_enabled: boolean;
  weekly_allowance_usd: number;
  updated_at: string;
};

export type AutopayRuleRow = {
  id: string;
  owner: string;
  label: string;
  schedule: string;
  country: string;
  biller: string;
  recipient: string;
  local_amount: number;
  enabled: boolean;
  created_at: string;
};

export type ProfileRow = {
  owner: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  country: string | null;
  city: string | null;
  preferred_currency: string | null;
  notify_whatsapp: boolean;
  notify_email: boolean;
  updated_at: string;
};

export type SupportedCountryRow = {
  code: string;
  name: string;
  currency: string;
  symbol: string;
  per_usd: number;
  active: boolean;
  updated_at: string;
};

export type CreditPositionRow = {
  id: string;
  owner: string;
  principal_usd: number;
  apr: number;
  opened_at: string | null;
  updated_at: string;
};
