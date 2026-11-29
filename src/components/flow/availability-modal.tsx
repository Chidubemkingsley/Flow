"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Check, Globe2, X } from "lucide-react";
import { COUNTRIES, SEED_COUNTRY_COUNT, type CorridorStatus } from "@/lib/corridors";

const LABELS: Record<CorridorStatus, string> = {
  live: "Live fiat rail",
  "testnet-only": "Testnet only",
  "no-pollar-fiat-rail": "Wallet + USDC only",
};

const REGIONS = ["South America", "Asia", "Africa", "North America"] as const;

export function AvailabilityModal() {
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>
        <button className="inline-flex items-center gap-2 border border-paper/30 px-5 py-3 text-xs uppercase tracking-widest text-paper/80 hover:border-volt hover:text-volt">
          <Globe2 className="h-4 w-4" /> Check your country
        </button>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/80 backdrop-blur-sm" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[85vh] w-[min(92vw,760px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto border border-paper/20 bg-ink p-6 text-paper shadow-2xl md:p-8">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-widest text-volt">available destinations</p>
              <Dialog.Title className="mt-2 font-display text-3xl font-bold">
                {SEED_COUNTRY_COUNT} countries can use Flow
              </Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-paper/60">
                If your country is listed below, you can sign in with Google, get a Solana wallet with no seed phrase, and pay bills with USDC. What differs is how you move local money in and out.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button aria-label="Close" className="rounded-full border border-paper/20 p-2"><X className="h-4 w-4" /></button>
            </Dialog.Close>
          </div>

          <div className="mt-6 grid gap-3 text-xs">
            {(["live", "testnet-only", "no-pollar-fiat-rail"] as CorridorStatus[]).map((s) => (
              <div key={s} className="flex items-start gap-3 border border-paper/15 p-3">
                <span className={`mt-0.5 h-2 w-2 shrink-0 rounded-full ${s === "live" ? "bg-lime" : s === "testnet-only" ? "bg-amber-400" : "bg-paper/40"}`} />
                <div><p className="font-semibold uppercase tracking-widest">{LABELS[s]}</p>
                  <p className="mt-1 text-paper/50">
                    {s === "live" && "Pollar has a real fiat on/off-ramp corridor today."}
                    {s === "testnet-only" && "The corridor exists only on Stellar testnet — no real money moves."}
                    {s === "no-pollar-fiat-rail" && "Pollar gives you the wallet and free USDC transfers; local cash-in/out needs a third-party provider."}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {REGIONS.map((region) => (
            <div key={region} className="mt-6">
              <p className="mb-3 text-xs uppercase tracking-widest text-paper/50">{region}</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {COUNTRIES.filter((c) => c.region === region).map((c) => (
                  <div key={c.code} className="flex items-start gap-3 border border-paper/10 p-3 text-sm">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-volt" />
                    <div className="min-w-0">
                      <p className="font-semibold">{c.name} <span className="font-mono text-xs text-paper/50">{c.code} · {c.currency}</span></p>
                      <p className="mt-1 text-xs text-paper/55">{c.note}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          <p className="mt-6 text-xs leading-relaxed text-paper/45">
            Every listed country gets the same Pollar wallet, sponsored fees and USDC payments. Fiat rails depend on the provider corridors enabled in the Pollar dashboard, and on your biller provider's catalogue. We do not claim cash-out where none exists.
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
