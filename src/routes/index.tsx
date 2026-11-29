"use client";

import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { WalletButton } from "@pollar/react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/flow/language-switcher";
import { Bot, Globe, ShieldCheck, Sparkles, Wallet, Zap } from "lucide-react";
import { SolanaLogo, PollarLogo, FlowMark } from "@/components/flow/logos";
import { getSupportedCountriesFn } from "@/lib/bill-fns";
import { SEED_COUNTRY_COUNT } from "@/lib/corridors";
import { AvailabilityModal } from "@/components/flow/availability-modal";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Flow — Pay any bill, in any country, with USDC" },
      { name: "description", content: "Flow turns a plain request into a paid bill with on-chain proof. Wallets by Pollar, parsing by Groq, settlement on Solana." },
    ],
  }),
  component: Landing,
});

function CountryCount() {
  const { data } = useQuery({
    queryKey: ["supported-countries"],
    queryFn: () => getSupportedCountriesFn(),
    retry: false,
  });
  const count = data?.length ?? SEED_COUNTRY_COUNT;
  return <span>{count} destinations configured · click "Check your country" for fiat-rail status</span>;
}

function Landing() {
  const { t } = useTranslation();

  return (
    <div className="landing min-h-screen overflow-hidden bg-ink font-mono text-paper">
      <div className="grid-bg pointer-events-none fixed inset-0 opacity-40" />

      <header className="relative z-10 mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <div className="flex items-center gap-2 text-lg font-bold"><FlowMark className="h-7 w-7 text-volt" /> flow<span className="text-volt">_</span></div>
        <nav className="hidden gap-8 text-xs uppercase tracking-widest text-paper/60 md:flex">
          <a href="#how">how</a><a href="#groq">ai</a><a href="#reach">coverage</a><a href="#stack">stack</a>
        </nav>
        <div className="flex items-center gap-3">
          <LanguageSwitcher compact />
          <Link to="/app" className="border border-volt px-4 py-2 text-xs uppercase tracking-widest text-volt hover:bg-volt hover:text-ink">open app</Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-20 pt-16 md:pt-24">
        <div className="float-a absolute right-4 top-10 hidden md:block"><SolanaLogo className="h-24 w-28 drop-shadow-[0_0_40px_rgba(153,69,255,0.6)]" /></div>
        <div className="float-b absolute right-48 top-64 hidden md:block"><PollarLogo className="h-20 w-20 rotate-12 drop-shadow-[0_0_40px_rgba(255,91,31,0.45)]" /></div>

        <p className="mb-6 inline-flex items-center gap-2 border border-paper/20 px-3 py-1 text-xs uppercase tracking-widest text-paper/70">
          <span className="h-2 w-2 animate-pulse rounded-full bg-volt" /> {t("landing.badge")}
        </p>
        <h1 className="max-w-3xl font-display text-5xl font-bold leading-[0.95] tracking-tight md:text-8xl">
          {t("landing.title1")}<br /><span className="text-volt">{t("landing.title2")}</span>
        </h1>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-paper/65">{t("landing.desc")}</p>

        <div className="mt-10 max-w-xl border border-paper/15 bg-paper/5 p-4 text-sm">
          <p className="text-paper/50">$ flow pay</p>
          <p className="typing mt-1">"₦2,000 MTN airtime for mum"</p>
          <p className="mt-3 text-volt">✓ parsed by Groq · paid on Solana · receipt saved</p>
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <WalletButton />
          <AvailabilityModal />
          <a href="#how" className="inline-flex items-center px-6 py-4 text-sm uppercase tracking-widest text-paper/70 underline underline-offset-4">{t("landing.how")}</a>
        </div>

        <div className="mt-6 max-w-2xl border border-volt/50 px-4 py-3 text-xs leading-relaxed text-paper/60">
          If you are in Argentina, Bolivia, Brazil, Chile, Colombia, Ecuador, Mexico, Paraguay, Peru, Uruguay, Venezuela or any of the Asian or African countries listed, you can use Flow. Open "Check your country" to see exactly how money moves where you live — we show live fiat rails and testnet-only corridors honestly.
        </div>
      </section>

      <section id="how" className="relative z-10 mx-auto grid max-w-6xl gap-px border-y border-paper/10 bg-paper/10 md:grid-cols-4">
        {[
          { i: Bot, t: "01 / ask", d: "You type it like a text. Groq turns it into a bill: country, biller, recipient, amount." },
          { i: Wallet, t: "02 / pay", d: "Your Pollar wallet sends USDC on Solana with sponsored fees. You hold no SOL." },
          { i: Zap, t: "03 / settle", d: "The biller delivers airtime, data or electricity to the recipient." },
          { i: ShieldCheck, t: "04 / prove", d: "A receipt is anchored on-chain and your reliability score grows with every bill." },
        ].map(({ i: I, t, d }) => (
          <div key={t} className="bg-ink p-8">
            <I className="h-6 w-6 text-volt" />
            <h3 className="mt-6 text-sm uppercase tracking-widest">{t}</h3>
            <p className="mt-3 text-sm leading-relaxed text-paper/55">{d}</p>
          </div>
        ))}
      </section>

      <section id="groq" className="relative z-10 mx-auto max-w-6xl px-6 py-20">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-widest text-volt">where the AI comes in</p>
            <h2 className="mt-4 font-display text-4xl font-bold md:text-5xl">Groq is the parser,<br />not the bank.</h2>
            <p className="mt-6 text-sm leading-relaxed text-paper/60">
              When you type "pay ₦2,000 airtime for mum", a server function sends that sentence to Groq using the Vercel AI SDK. Groq returns a structured object with the country, bill type, recipient and amount. That object drives the quote and the payment. The API key never reaches the browser.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-paper/60">
              Groq does not hold money, choose recipients or sign transactions. Pollar owns the wallet and the USDC transfer; Solana settles it; the biller delivers the top-up. If Groq is not configured, parsing returns an error instead of guessing.
            </p>
          </div>
          <CardLike title="what is live" items={[
            "Google login and Solana wallet through Pollar",
            "USDC payments with sponsored gas",
            "Groq parsing into a structured bill",
            "Biller settlement and persisted records",
            "On-chain receipts and a reliability score",
            "Profiles, autopay rules and credit ledger",
          ]} />
        </div>
      </section>

      <section id="reach" className="relative z-10 mx-auto max-w-6xl px-6 pb-20">
        <div className="border border-paper/15 p-8">
          <p className="text-xs uppercase tracking-widest text-volt">coverage — stated honestly</p>
          <h2 className="mt-4 font-display text-3xl font-bold">{t("landing.reachTitle")}</h2>
          <p className="mt-4 text-sm leading-relaxed text-paper/60">
            The destination list is read from the <span className="font-mono text-paper">supported_countries</span> table. It starts with 28 seeded destinations — Spanish-speaking South America, Asia, Africa and Latin America — and FX rates are fetched live rather than hardcoded. The app does not invent a country count.
          </p>
          <p className="mt-4 inline-flex items-center gap-2 border border-volt px-4 py-3 text-sm text-volt"><Globe className="h-4 w-4" /> <CountryCount /></p>
          <p className="mt-4 text-xs leading-relaxed text-paper/45">
            {t("landing.caveat")} Global providers such as Ding advertise 150+ countries and 500+ operators, and Flow can sync that catalogue once one is connected. Until then, any "100+ countries" claim would be noise.
          </p>
        </div>
      </section>

      <section id="stack" className="relative z-10 mx-auto max-w-6xl px-6 pb-20 text-center">
        <p className="text-xs uppercase tracking-widest text-paper/50">built with</p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-8 text-sm text-paper/60">
          <span className="flex items-center gap-2"><SolanaLogo className="h-8 w-10" /> Solana</span>
          <span className="flex items-center gap-2"><PollarLogo className="h-8 w-8" /> Pollar</span>
          <span className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-volt" /> Groq</span>
          <span>Anchor</span><span>Supabase</span>
        </div>
      </section>

      <footer className="relative z-10 border-t border-paper/10 px-6 py-6 text-center text-xs text-paper/40">flow_ · pay any bill from anywhere</footer>
    </div>
  );
}

function CardLike({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="border border-paper/15 p-8">
      <p className="text-xs uppercase tracking-widest text-volt">{title}</p>
      <ul className="mt-5 space-y-3">
        {items.map((item) => <li key={item} className="flex gap-3 text-sm text-paper/65"><span className="text-volt">✓</span>{item}</li>)}
      </ul>
    </div>
  );
}
