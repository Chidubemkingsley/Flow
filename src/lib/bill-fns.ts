import { createServerFn } from "@tanstack/react-start";
import { createGroq } from "@ai-sdk/groq";
import { generateObject } from "ai";
import axios from "axios";
import {
  db,
  type BillRow,
  type ReceiptRow,
  type AgentSettingsRow,
  type AutopayRuleRow,
  type CreditPositionRow,
  type ProfileRow,
  type SupportedCountryRow,
} from "./db/client";
import {
  billSchema,
  quoteBill,
  CURRENCIES,
  type Bill,
  type Quote,
  type CountryCode,
} from "./bill-schema";
import { getFxRates, rateFor } from "./fx";

/**
 * All server functions in this file run in a Cloudflare Worker. They use
 * fetch-based clients only (Supabase REST, axios, Groq, the Anchor HTTP
 * service). @solana/web3.js cannot be bundled here — see services/anchor-service/.
 */

export type BillRecord = {
  id: string;
  who: string;
  country: string;
  amount: number;
  local: string;
  when: string;
  status: string;
  pda: string | null;
  signature: string | null;
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not configured.`);
  return value;
}

function flag(code: string): string {
  if (!/^[A-Z]{2}$/.test(code)) return "🌍";
  return String.fromCodePoint(
    ...[...code].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65),
  );
}

function currencyOf(code: string) {
  return CURRENCIES[code as CountryCode] ?? { currency: code, symbol: "", name: code };
}

/** Derived from the real tables, so no database view is required. */
async function scoreForOwner(owner: string) {
  const { count, error } = await db()
    .from("bills")
    .select("id", { count: "exact", head: true })
    .eq("owner", owner)
    .eq("status", "settled");
  if (error) throw new Error(error.message);
  const paidBills = count ?? 0;
  // No verified bills means no score and no borrowing power — never invent one.
  const score = paidBills === 0 ? null : Math.min(850, 300 + paidBills * 17);
  return { paidBills, score, borrowLimit: score === null ? 0 : score / 4 };
}

/** Groq parses the request into a typed bill. No regex fallback — no mocks. */
/**
 * Active destinations. Cached FX values in the table are refreshed from the
 * live provider when older than 12 hours, so quotes never use stale rates.
 */
export const getSupportedCountriesFn = createServerFn({ method: "GET" })
  .handler(async (): Promise<SupportedCountryRow[]> => {
    const { data, error } = await db()
      .from("supported_countries")
      .select("*")
      .eq("active", true)
      .order("name");
    if (error) throw new Error(error.message);

    const rows = data ?? [];
    const stale = rows.some(
      (r) =>
        !r.per_usd ||
        Date.now() - new Date(r.updated_at).getTime() > 12 * 60 * 60 * 1000,
    );
    if (!stale || !rows.length) return rows;

    const fx = await getFxRates();
    const refreshed: SupportedCountryRow[] = [];
    for (const row of rows) {
      const rate = fx.rates[row.currency];
      if (!rate || !Number.isFinite(rate)) {
        refreshed.push(row);
        continue;
      }
      const { data: updated, error: updateError } = await db()
        .from("supported_countries")
        .update({ per_usd: rate, updated_at: new Date().toISOString() })
        .eq("code", row.code)
        .select()
        .single();
      if (updateError) throw new Error(updateError.message);
      refreshed.push(updated);
    }
    return refreshed;
  });

/**
 * Pull the live country/product catalogue from your biller provider and
 * upsert it into supported_countries. This is how Flow reaches a global
 * provider's full coverage (e.g. DingConnect's 150+ countries) instead of
 * hardcoding a number.
 */
export const syncCountriesFn = createServerFn({ method: "POST" })
  .inputValidator((d: { apiKey?: string }) => d)
  .handler(async ({ data }): Promise<{ synced: number }> => {
    const url = requireEnv("BILLER_COUNTRIES_URL");
    const key = data.apiKey ?? requireEnv("BILLER_API_KEY");
    // VTpass GET requests use api-key + public-key headers.
    const publicKey = process.env["BILLER_PUBLIC_KEY"];
    const headers: Record<string, string> = { accept: "application/json" };
    if (publicKey) {
      headers["api-key"] = key;
      headers["public-key"] = publicKey;
    } else {
      headers["Authorization"] = `Bearer ${key}`;
    }
    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Biller catalogue returned ${response.status}`);

    const body: any = await response.json();
    const list: any[] = Array.isArray(body)
      ? body
      : Array.isArray(body?.countries)
        ? body.countries
        : Array.isArray(body?.data)
          ? body.data
          : [];
    if (!list.length) throw new Error("Biller catalogue contained no countries");

    const fx = await getFxRates();
    let synced = 0;
    for (const item of list) {
      const code = String(item.code ?? item.countryCode ?? item.iso2 ?? "").toUpperCase();
      const currency = String(item.currency ?? item.currencyCode ?? "").toUpperCase();
      if (code.length !== 2 || !currency || !fx.rates[currency]) continue;

      const { error } = await db().from("supported_countries").upsert({
        code,
        name: String(item.name ?? item.countryName ?? code),
        currency,
        symbol: String(item.symbol ?? currency),
        per_usd: fx.rates[currency],
        active: item.active !== false,
        updated_at: new Date().toISOString(),
      });
      if (error) throw new Error(error.message);
      synced += 1;
    }
    return { synced };
  });

export const getProfileFn = createServerFn({ method: "GET" })
  .inputValidator((d: { owner: string }) => d)
  .handler(async ({ data }): Promise<ProfileRow> => {
    const { data: row, error } = await db()
      .from("profiles")
      .select("*")
      .eq("owner", data.owner)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (row) return row;
    return {
      owner: data.owner,
      full_name: "",
      email: null,
      phone: null,
      country: null,
      city: null,
      preferred_currency: null,
      notify_whatsapp: false,
      notify_email: true,
      updated_at: new Date().toISOString(),
    };
  });

export const saveProfileFn = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      owner: string;
      full_name: string;
      email: string;
      phone: string;
      country: string;
      city: string;
      preferred_currency: string;
      notify_whatsapp: boolean;
      notify_email: boolean;
    }) => d,
  )
  .handler(async ({ data }): Promise<ProfileRow> => {
    if (!data.full_name.trim()) throw new Error("Name is required.");
    const { data: row, error } = await db()
      .from("profiles")
      .upsert({
        ...data,
        email: data.email || null,
        phone: data.phone || null,
        country: data.country || null,
        city: data.city || null,
        preferred_currency: data.preferred_currency || null,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const parseBillFn = createServerFn({ method: "POST" })
  .inputValidator((d: { text: string; language: string | undefined }) => d)
  .handler(async ({ data }): Promise<Bill> => {
    const groq = createGroq({ apiKey: requireEnv("GROQ_API_KEY") });
    const { object } = await generateObject({
      model: groq(process.env["AI_MODEL"] ?? "gpt-oss-120b"),
      schema: billSchema,
      system:
        "You parse remittance-style requests into bill payments in ANY language. " +
        "The user may write in Spanish, Portuguese, Indonesian, Vietnamese, Thai, " +
        "Chinese, Japanese, Korean, Hindi, Urdu, Bengali, Filipino, Malay or Swahili. " +
        `The user's interface language is ${data.language ?? "en"}; treat the request ` +
        "as that language unless it is clearly another. Map currency symbols, local " +
        "words for airtime/data/electricity and phone prefixes to a supported country " +
        "code. Amount is always in the destination country's local currency. " +
        "Return only the structured bill.",
      prompt: data.text,
    });
    const bill = billSchema.parse(object);
    const { data: allowed } = await db()
      .from("supported_countries")
      .select("code")
      .eq("active", true)
      .eq("code", bill.country)
      .maybeSingle();
    if (!allowed) {
      throw new Error(`${bill.country} is not an active destination. Add it to supported_countries.`);
    }
    return bill;
  });

export const quoteBillFn = createServerFn({ method: "POST" })
  .inputValidator((d: { bill: Bill }) => d)
  .handler(async ({ data }): Promise<Quote & { symbol: string }> => {
    const cur = currencyOf(data.bill.country);
    const { rate, snapshot } = await rateFor(cur.currency);
    return {
      ...quoteBill(data.bill, rate, snapshot.source, snapshot.asOf),
      symbol: cur.symbol,
    };
  });

/**
 * Settle with the biller, anchor the receipt through the Node Anchor service,
 * and persist both the bill and the receipt in Postgres. Every step requires
 * a real configuration; failures surface to the UI instead of being faked.
 */
export const executeBillFn = createServerFn({ method: "POST" })
  .inputValidator((d: { bill: Bill; owner: string; signature: string }) => d)
  .handler(async ({ data }): Promise<BillRecord> => {
    const { bill, owner, signature } = data;
    if (!owner || owner === "demo") throw new Error("Connect a Pollar wallet first.");
    if (!signature) throw new Error("No Solana payment signature was returned.");

    const cur = currencyOf(bill.country);
    const { rate, snapshot } = await rateFor(cur.currency);
    const quote = quoteBill(bill, rate, snapshot.source, snapshot.asOf);
    const providerRef = signature;
    const apiKey = requireEnv("BILLER_API_KEY");
    const baseUrl = requireEnv("BILLER_BASE_URL");

    // VTpass POST requests use api-key + secret-key headers. Other providers
    // use Bearer, so support both.
    const secret = process.env["BILLER_SECRET_KEY"];
    const billerHeaders: Record<string, string> = {
      "content-type": "application/json",
    };
    if (secret) {
      billerHeaders["api-key"] = apiKey;
      billerHeaders["secret-key"] = secret;
    } else {
      billerHeaders["Authorization"] = `Bearer ${apiKey}`;
    }

    await axios.post(
      `${baseUrl}/airtime`,
      {
        country: bill.country,
        biller: bill.biller,
        recipient: bill.recipient,
        amount: bill.amount,
        reference: providerRef,
      },
      { headers: billerHeaders, timeout: 15000 },
    );

    // On-chain anchoring is optional. Without a deployed program the bill is
    // still settled and stored in Supabase, with no fake PDA.
    let anchor: { pda: string; signature: string } | null = null;
    const anchorUrl = process.env["ANCHOR_SERVICE_URL"];
    if (process.env["VITE_RECEIPT_PROGRAM_ID"] && anchorUrl) {
      const { data } = await axios.post<{ pda: string; signature: string }>(
        anchorUrl,
        {
          owner,
          providerRef,
          biller: bill.biller,
          recipient: bill.recipient,
          amountUsdc: quote.usdAmount,
          fiatAmount: bill.amount,
          country: bill.country,
        },
        { timeout: 30000 },
      );
      anchor = data;
    }

    const { data: inserted, error: billError } = await db()
      .from("bills")
      .insert({
        owner,
        provider_ref: providerRef,
        country: bill.country,
        biller: bill.biller,
        recipient: bill.recipient,
        local_amount: bill.amount,
        fiat_currency: cur.currency,
        usd_amount: quote.usdAmount,
        fee_usd: quote.feeUsd,
        solana_signature: signature,
        status: "settled",
      })
      .select()
      .single();
    if (billError) throw new Error(billError.message);

    if (anchor) {
      const { error: receiptError } = await db().from("receipts").insert({
        bill_id: inserted.id,
        owner,
        pda: anchor.pda,
        signature: anchor.signature,
      });
      if (receiptError) throw new Error(receiptError.message);
    }

    return {
      id: signature.slice(0, 4) + "…" + signature.slice(-4),
      who: `${bill.biller} · ${bill.recipient}`,
      country: flag(bill.country),
      amount: quote.usdAmount,
      local: `${cur.symbol}${bill.amount.toLocaleString()}`,
      when: "just now",
      status: "settled",
      pda: anchor?.pda ?? null,
      signature,
    };
  });

function toBillRecord(row: BillRow & { receipts: ReceiptRow[] }): BillRecord {
  const receipt = row.receipts?.[0];
  return {
    id: row.provider_ref.slice(0, 4) + "…" + row.provider_ref.slice(-4),
    who: `${row.biller} · ${row.recipient}`,
    country: flag(row.country),
    amount: Number(row.usd_amount),
    local: `${currencyOf(row.country).symbol}${Number(row.local_amount).toLocaleString()}`,
    when: new Date(row.created_at).toLocaleString(),
    status: row.status,
    pda: receipt?.pda ?? null,
    signature: row.solana_signature,
  };
}

export const listBillsFn = createServerFn({ method: "GET" })
  .inputValidator((d: { owner: string }) => d)
  .handler(async ({ data }): Promise<BillRecord[]> => {
    const { data: rows, error } = await db()
      .from("bills")
      .select("*, receipts(*)")
      .eq("owner", data.owner)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r: any) => toBillRecord(r));
  });

export type DashboardData = {
  paidBills: number;
  score: number | null;
  borrowLimit: number;
  recent: BillRecord[];
};

export const getDashboardFn = createServerFn({ method: "GET" })
  .inputValidator((d: { owner: string }) => d)
  .handler(async ({ data }): Promise<DashboardData> => {
    const scoreInfo = await scoreForOwner(data.owner);

    const { data: rows, error } = await db()
      .from("bills")
      .select("*, receipts(*)")
      .eq("owner", data.owner)
      .order("created_at", { ascending: false })
      .limit(5);
    if (error) throw new Error(error.message);

    return {
      paidBills: scoreInfo.paidBills,
      score: scoreInfo.score,
      borrowLimit: scoreInfo.borrowLimit,
      recent: (rows ?? []).map((r: any) => toBillRecord(r)),
    };
  });

export const getAgentSettingsFn = createServerFn({ method: "GET" })
  .inputValidator((d: { owner: string }) => d)
  .handler(async ({ data }): Promise<AgentSettingsRow> => {
    const { data: row, error } = await db()
      .from("agent_settings")
      .select("*")
      .eq("owner", data.owner)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (row) return row;

    const { data: created, error: insertError } = await db()
      .from("agent_settings")
      .insert({ owner: data.owner })
      .select()
      .single();
    if (insertError) throw new Error(insertError.message);
    return created;
  });

export const saveAgentSettingsFn = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      owner: string;
      paused: boolean;
      whatsapp_enabled: boolean;
      weekly_allowance_usd: number;
    }) => d,
  )
  .handler(async ({ data }): Promise<AgentSettingsRow> => {
    const { data: row, error } = await db()
      .from("agent_settings")
      .upsert({
        owner: data.owner,
        paused: data.paused,
        whatsapp_enabled: data.whatsapp_enabled,
        weekly_allowance_usd: data.weekly_allowance_usd,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const listAutopayRulesFn = createServerFn({ method: "GET" })
  .inputValidator((d: { owner: string }) => d)
  .handler(async ({ data }): Promise<AutopayRuleRow[]> => {
    const { data: rows, error } = await db()
      .from("autopay_rules")
      .select("*")
      .eq("owner", data.owner)
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return rows ?? [];
  });

export const addAutopayRuleFn = createServerFn({ method: "POST" })
  .inputValidator(
    (d: {
      owner: string;
      label: string;
      schedule: string;
      country: string;
      biller: string;
      recipient: string;
      local_amount: number;
    }) => d,
  )
  .handler(async ({ data }): Promise<AutopayRuleRow> => {
    const { data: row, error } = await db()
      .from("autopay_rules")
      .insert(data)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const deleteAutopayRuleFn = createServerFn({ method: "POST" })
  .inputValidator((d: { id: string }) => d)
  .handler(async ({ data }): Promise<void> => {
    const { error } = await db().from("autopay_rules").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
  });

export type CreditData = {
  score: number | null;
  borrowLimit: number;
  paidBills: number;
  position: CreditPositionRow | null;
  poolPrincipal: number;
  poolBorrowed: number;
};

export const getCreditFn = createServerFn({ method: "GET" })
  .inputValidator((d: { owner: string }) => d)
  .handler(async ({ data }): Promise<CreditData> => {
    const scoreInfo = await scoreForOwner(data.owner);

    const { data: position, error: posError } = await db()
      .from("credit_positions")
      .select("*")
      .eq("owner", data.owner)
      .maybeSingle();
    if (posError) throw new Error(posError.message);

    const { data: allPositions, error: poolError } = await db()
      .from("credit_positions")
      .select("principal_usd");
    if (poolError) throw new Error(poolError.message);

    const poolBorrowed = (allPositions ?? []).reduce(
      (sum, p) => sum + Number(p.principal_usd),
      0,
    );

    return {
      score: scoreInfo.score,
      borrowLimit: scoreInfo.borrowLimit,
      paidBills: scoreInfo.paidBills,
      position,
      poolBorrowed,
      poolPrincipal: Number(requireEnv("POOL_TARGET_USD")),
    };
  });

export const borrowFn = createServerFn({ method: "POST" })
  .inputValidator((d: { owner: string; amount: number }) => d)
  .handler(async ({ data }): Promise<CreditPositionRow> => {
    const { borrowLimit: limit } = await scoreForOwner(data.owner);
    const { data: existing } = await db()
      .from("credit_positions")
      .select("principal_usd")
      .eq("owner", data.owner)
      .maybeSingle();
    const current = Number(existing?.principal_usd ?? 0);

    if (data.amount <= 0 || current + data.amount > limit) {
      throw new Error(`Borrow amount exceeds your ${limit} USDC limit.`);
    }

    const { data: row, error } = await db()
      .from("credit_positions")
      .upsert({
        owner: data.owner,
        principal_usd: current + data.amount,
        apr: 0.12,
        opened_at: existing ? undefined : new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });

export const repayFn = createServerFn({ method: "POST" })
  .inputValidator((d: { owner: string; amount: number }) => d)
  .handler(async ({ data }): Promise<CreditPositionRow> => {
    const { data: existing, error: readError } = await db()
      .from("credit_positions")
      .select("principal_usd")
      .eq("owner", data.owner)
      .maybeSingle();
    if (readError) throw new Error(readError.message);
    const current = Number(existing?.principal_usd ?? 0);
    if (data.amount <= 0 || data.amount > current) {
      throw new Error("Repay amount exceeds your outstanding balance.");
    }

    const { data: row, error } = await db()
      .from("credit_positions")
      .update({
        principal_usd: current - data.amount,
        updated_at: new Date().toISOString(),
      })
      .eq("owner", data.owner)
      .select()
      .single();
    if (error) throw new Error(error.message);
    return row;
  });
