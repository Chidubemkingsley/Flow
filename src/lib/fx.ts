/**
 * Live FX rates from the free open.er-api.com endpoint (no API key, daily
 * update). Runs only inside server functions. A short in-memory cache keeps
 * quote calls cheap without ever using a hardcoded rate.
 */
export type FxSnapshot = {
  rates: Record<string, number>;
  asOf: string;
  source: string;
};

let cached: FxSnapshot | null = null;
const TTL_MS = 6 * 60 * 60 * 1000;

export async function getFxRates(): Promise<FxSnapshot> {
  if (cached && Date.now() - new Date(cached.asOf).getTime() < TTL_MS) return cached;

  const response = await fetch("https://open.er-api.com/v6/latest/USD", {
    headers: { accept: "application/json" },
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok) throw new Error(`FX provider returned ${response.status}`);

  const body: any = await response.json();
  if (body?.result !== "success" || !body?.rates?.USD) {
    throw new Error("FX provider returned an invalid payload");
  }

  cached = {
    rates: body.rates,
    asOf: body.time_last_update_utc ?? new Date().toISOString(),
    source: "open.er-api.com",
  };
  return cached;
}

export async function rateFor(currency: string): Promise<{ rate: number; snapshot: FxSnapshot }> {
  const snapshot = await getFxRates();
  const rate = snapshot.rates[currency];
  if (!rate || !Number.isFinite(rate)) {
    throw new Error(`No live FX rate available for ${currency}`);
  }
  return { rate, snapshot };
}
