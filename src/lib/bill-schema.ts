import { z } from "zod";

/**
 * Country codes Flow can quote. Coverage is only claimed when a destination
 * is active in `supported_countries` AND the biller provider accepts it.
 * Currency/symbol are static metadata; FX rates come from the live FX API.
 */
export const COUNTRY_CODES = [
  "NG", "KE", "PH", "GH", "ZA", "IN", "MX",
  "AR", "CL", "CO", "PE", "UY", "BO", "PY", "VE", "EC",
  "ID", "VN", "TH", "MY", "SG", "PK", "BD", "NP", "LK", "KR", "JP", "CN",
] as const;

export type CountryCode = (typeof COUNTRY_CODES)[number];

export const billSchema = z.object({
  country: z
    .string()
    .length(2)
    .transform((v) => v.toUpperCase())
    .refine((v): v is CountryCode => (COUNTRY_CODES as readonly string[]).includes(v), {
      message: "Country is not supported",
    })
    .describe("ISO 2-letter country code of the bill destination"),
  biller: z
    .enum(["airtime", "data", "electricity", "tv"])
    .describe("Type of bill being paid"),
  recipient: z.string().min(3).describe("Phone number, meter number or account number"),
  amount: z.number().positive().describe("Amount in the destination country's local currency"),
  note: z.string().optional(),
});

export type Bill = z.infer<typeof billSchema>;

export const CURRENCIES: Record<CountryCode, { currency: string; symbol: string; name: string }> = {
  NG: { currency: "NGN", symbol: "₦", name: "Nigeria" },
  KE: { currency: "KES", symbol: "KSh", name: "Kenya" },
  PH: { currency: "PHP", symbol: "₱", name: "Philippines" },
  GH: { currency: "GHS", symbol: "GH₵", name: "Ghana" },
  ZA: { currency: "ZAR", symbol: "R", name: "South Africa" },
  IN: { currency: "INR", symbol: "₹", name: "India" },
  MX: { currency: "MXN", symbol: "MX$", name: "Mexico" },
  AR: { currency: "ARS", symbol: "AR$", name: "Argentina" },
  CL: { currency: "CLP", symbol: "CL$", name: "Chile" },
  CO: { currency: "COP", symbol: "COL$", name: "Colombia" },
  PE: { currency: "PEN", symbol: "S/", name: "Peru" },
  UY: { currency: "UYU", symbol: "$U", name: "Uruguay" },
  BO: { currency: "BOB", symbol: "Bs.", name: "Bolivia" },
  PY: { currency: "PYG", symbol: "₲", name: "Paraguay" },
  VE: { currency: "VES", symbol: "Bs.", name: "Venezuela" },
  EC: { currency: "USD", symbol: "$", name: "Ecuador" },
  ID: { currency: "IDR", symbol: "Rp", name: "Indonesia" },
  VN: { currency: "VND", symbol: "₫", name: "Vietnam" },
  TH: { currency: "THB", symbol: "฿", name: "Thailand" },
  MY: { currency: "MYR", symbol: "RM", name: "Malaysia" },
  SG: { currency: "SGD", symbol: "S$", name: "Singapore" },
  PK: { currency: "PKR", symbol: "₨", name: "Pakistan" },
  BD: { currency: "BDT", symbol: "৳", name: "Bangladesh" },
  NP: { currency: "NPR", symbol: "रू", name: "Nepal" },
  LK: { currency: "LKR", symbol: "Rs", name: "Sri Lanka" },
  KR: { currency: "KRW", symbol: "₩", name: "South Korea" },
  JP: { currency: "JPY", symbol: "¥", name: "Japan" },
  CN: { currency: "CNY", symbol: "¥", name: "China" },
};

export type Quote = {
  localAmount: number;
  currency: string;
  usdAmount: number;
  feeUsd: number;
  totalUsd: number;
  rate: number;
  rateSource: string;
  rateAsOf: string;
  etaSeconds: number;
};

/** `perUsd` is always fetched live — never a hardcoded guess. */
export function quoteBill(bill: Bill, perUsd: number, rateSource: string, rateAsOf: string): Quote {
  const usdAmount = bill.amount / perUsd;
  const feePct = bill.biller === "airtime" || bill.biller === "data" ? 0.015 : 0.02;
  const feeUsd = usdAmount * feePct;
  return {
    localAmount: bill.amount,
    currency: CURRENCIES[bill.country].currency,
    usdAmount,
    feeUsd,
    totalUsd: usdAmount + feeUsd,
    rate: perUsd,
    rateSource,
    rateAsOf,
    etaSeconds: 2,
  };
}
