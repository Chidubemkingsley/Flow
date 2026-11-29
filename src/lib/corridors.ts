/**
 * Fiat-rail reality check, from docs.pollar.xyz operator guide:
 *
 * Live ramp providers:
 *   Abroad Finance -> BRL (Pix) and COP (BreB)
 *   Etherfuse      -> MXN (SPEI, provider KYC)
 *   Stereum        -> BOB (bank QR on-ramp, bank account off-ramp; Polygon)
 *   Anclap         -> SEP-24 hosted deposit/withdrawal (countries set in the dashboard)
 *   Bridge         -> upcoming
 *   PagFinance     -> upcoming
 *
 * The sandbox anchor supports ARS, PEN and COP on Stellar TESTNET ONLY —
 * no real money moves. Flow must never present those as live cash-out.
 *
 * Cards are Live-only and require provider KYC; they are funded with USDC
 * from the user's Stellar or Solana wallet.
 */
export type CorridorStatus = "live" | "testnet-only" | "no-pollar-fiat-rail";

export type CountryInfo = {
  code: string;
  name: string;
  currency: string;
  symbol: string;
  region: "South America" | "Asia" | "Africa" | "North America";
  status: CorridorStatus;
  note: string;
};

export const COUNTRIES: CountryInfo[] = [
  // Live Pollar fiat corridors
  { code: "CO", name: "Colombia", currency: "COP", symbol: "COL$", region: "South America", status: "live", note: "Off-ramp to COP via Abroad (BreB)." },
  { code: "BO", name: "Bolivia", currency: "BOB", symbol: "Bs.", region: "South America", status: "live", note: "Bank QR on-ramp and bank off-ramp via Stereum (Polygon)." },
  { code: "MX", name: "Mexico", currency: "MXN", symbol: "MX$", region: "North America", status: "live", note: "MXN via SPEI through Etherfuse, with provider KYC." },
  // Testnet-only corridors
  { code: "AR", name: "Argentina", currency: "ARS", symbol: "AR$", region: "South America", status: "testnet-only", note: "ARS anchor is sandbox/testnet only — no real money." },
  { code: "PE", name: "Peru", currency: "PEN", symbol: "S/", region: "South America", status: "testnet-only", note: "PEN anchor is sandbox/testnet only — no real money." },
  // No documented Pollar fiat rail — wallet and USDC still work
  { code: "CL", name: "Chile", currency: "CLP", symbol: "CL$", region: "South America", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "UY", name: "Uruguay", currency: "UYU", symbol: "$U", region: "South America", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "PY", name: "Paraguay", currency: "PYG", symbol: "₲", region: "South America", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "VE", name: "Venezuela", currency: "VES", symbol: "Bs.", region: "South America", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "EC", name: "Ecuador", currency: "USD", symbol: "$", region: "South America", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "ID", name: "Indonesia", currency: "IDR", symbol: "Rp", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "VN", name: "Vietnam", currency: "VND", symbol: "₫", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "TH", name: "Thailand", currency: "THB", symbol: "฿", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "MY", name: "Malaysia", currency: "MYR", symbol: "RM", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "SG", name: "Singapore", currency: "SGD", symbol: "S$", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "PK", name: "Pakistan", currency: "PKR", symbol: "₨", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "BD", name: "Bangladesh", currency: "BDT", symbol: "৳", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "NP", name: "Nepal", currency: "NPR", symbol: "रू", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "LK", name: "Sri Lanka", currency: "LKR", symbol: "Rs", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "KR", name: "South Korea", currency: "KRW", symbol: "₩", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "JP", name: "Japan", currency: "JPY", symbol: "¥", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "CN", name: "China", currency: "CNY", symbol: "¥", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "PH", name: "Philippines", currency: "PHP", symbol: "₱", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "IN", name: "India", currency: "INR", symbol: "₹", region: "Asia", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "NG", name: "Nigeria", currency: "NGN", symbol: "₦", region: "Africa", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "KE", name: "Kenya", currency: "KES", symbol: "KSh", region: "Africa", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "GH", name: "Ghana", currency: "GHS", symbol: "GH₵", region: "Africa", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
  { code: "ZA", name: "South Africa", currency: "ZAR", symbol: "R", region: "Africa", status: "no-pollar-fiat-rail", note: "Pollar wallet and USDC transfers work; local fiat needs a third-party rail." },
];

export const SEED_COUNTRY_COUNT = COUNTRIES.length;
