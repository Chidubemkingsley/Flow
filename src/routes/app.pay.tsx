"use client";

import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { usePollar } from "@pollar/react";
import { WalletButton } from "@pollar/react";
import { useTranslation } from "react-i18next";
import { Check, Loader2, Sparkles } from "lucide-react";
import { Card, PageTitle } from "@/components/flow/ui";
import { CURRENCIES, COUNTRY_CODES, type Bill, type CountryCode, type Quote } from "@/lib/bill-schema";
import { config, toBaseUnits, explorerTxUrl } from "@/lib/env";
import { walletReady, walletStatus } from "@/lib/pollar-wallet";
import {
  parseBillFn,
  quoteBillFn,
  executeBillFn,
  getSupportedCountriesFn,
  type BillRecord,
} from "@/lib/bill-fns";

export const Route = createFileRoute("/app/pay")({ component: Pay });

function Pay() {
  const { t, i18n } = useTranslation();
  const steps = [t("pay.step1"), t("pay.step2"), t("pay.step3"), t("pay.step4")];
  const { wallet, sendPayment, refreshWalletBalance } = usePollar();
  const [text, setText] = useState("pay ₦2,000 airtime for mum");
  const [bill, setBill] = useState<Bill>({
    country: "NG", biller: "airtime", recipient: "+234 803 555 0142", amount: 2000,
  });
  const [quote, setQuote] = useState<Quote | null>(null);
  const [stage, setStage] = useState(-1);
  const [receipt, setReceipt] = useState<BillRecord | null>(null);
  const [error, setError] = useState("");

  const { data: countries } = useQuery({
    queryKey: ["supported-countries"],
    queryFn: () => getSupportedCountriesFn(),
  });

  useEffect(() => {
    quoteBillFn({ data: { bill } })
      .then((q) => setQuote(q))
      .catch((e) => setError((e as Error).message));
  }, [bill]);

  async function parse() {
    setError("");
    setReceipt(null);
    setStage(-1);
    try {
      const parsed = await parseBillFn({ data: { text, language: i18n.resolvedLanguage } });
      setBill(parsed);
      setStage(1);
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function run() {
    setError("");
    if (!wallet) {
      setError("Create your Pollar wallet to pay bills.");
      return;
    }
    if (!walletReady(wallet)) {
      setError(`Wallet not ready: ${walletStatus(wallet)}. Try again in a few seconds.`);
      return;
    }
    if (!config.treasuryAddress) {
      setError("VITE_TREASURY_ADDRESS is not configured.");
      return;
    }
    if (!quote) {
      setError("Waiting for a live quote.");
      return;
    }

    setStage(2);
    try {
      const outcome: any = await sendPayment({
        chain: "SOLANA",
        destination: config.treasuryAddress,
        amount: toBaseUnits(quote.totalUsd),
        mint: config.usdcMint,
      });
      if (!outcome || outcome.status === "error") {
        throw new Error(outcome?.code ?? "The USDC transfer failed.");
      }
      const signature: string | undefined = outcome.hash;
      if (!signature) throw new Error("No Solana transaction hash was returned.");
      setStage(3);
      refreshWalletBalance();

      const result = await executeBillFn({
        data: { bill, owner: wallet.address, signature },
      });
      setReceipt(result);
      setStage(4);
    } catch (e) {
      setError((e as Error).message);
      setStage(-1);
    }
  }

  const symbol = CURRENCIES[bill.country].symbol;

  return (
    <div>
      <PageTitle title={t("pay.title")} sub={t("pay.sub")} />
      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card className="bg-lavender">
            <label className="text-sm font-semibold" htmlFor="ask">{t("pay.ask")}</label>
            <div className="mt-3 flex gap-2">
              <input id="ask" value={text} onChange={(e) => setText(e.target.value)} className="min-w-0 flex-1 rounded-2xl bg-card px-4 py-3 text-sm outline-hidden" />
              <button onClick={parse} className="inline-flex shrink-0 items-center gap-2 rounded-2xl bg-primary px-4 text-sm font-semibold text-primary-foreground"><Sparkles className="h-4 w-4" /> {t("pay.parse")}</button>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">{t("pay.parsedHint")}</p>
          </Card>
          <Card className="grid gap-4 sm:grid-cols-2">
            <Field label={t("pay.country")}>
              <select value={bill.country} onChange={(e) => setBill({ ...bill, country: e.target.value as CountryCode })} className="input">
                {(countries?.length
                  ? countries.map((c) => ({ code: c.code, name: c.name, currency: c.currency }))
                  : COUNTRY_CODES.map((code) => ({ code, name: CURRENCIES[code].name, currency: CURRENCIES[code].currency }))
                ).map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name} ({c.currency})</option>)}
              </select>
            </Field>
            <Field label={t("pay.billType")}>
              <select value={bill.biller} onChange={(e) => setBill({ ...bill, biller: e.target.value as Bill["biller"] })} className="input">
                <option value="airtime">{t("pay.airtime")}</option><option value="data">{t("pay.data")}</option><option value="electricity">{t("pay.electricity")}</option><option value="tv">{t("pay.tv")}</option>
              </select>
            </Field>
            <Field label={t("pay.recipient")}><input value={bill.recipient} onChange={(e) => setBill({ ...bill, recipient: e.target.value })} className="input" /></Field>
            <Field label={`${t("pay.amount")} (${CURRENCIES[bill.country].currency})`}>
              <input type="number" value={bill.amount} onChange={(e) => setBill({ ...bill, amount: Number(e.target.value) })} className="input" />
            </Field>
          </Card>
        </div>
        <Card className="h-fit lg:col-span-2">
          <p className="font-semibold">{t("pay.quote")}</p>
          <dl className="mt-4 space-y-3 text-sm">
            <Row k={t("pay.receive")} v={`${symbol}${bill.amount.toLocaleString()}`} />
            <Row k={t("pay.rate")} v={quote ? `1 USDC = ${symbol}${quote.rate.toLocaleString(undefined, { maximumFractionDigits: 2 })}` : t("common.loading")} />
            <Row k={`${t("pay.fee")} (${bill.biller === "electricity" || bill.biller === "tv" ? "2.0" : "1.5"}%)`} v={quote ? `$${quote.feeUsd.toFixed(2)}` : "—"} />
            <Row k="Rate source" v={quote ? `${quote.rateSource} · ${quote.rateAsOf}` : "—"} />
            <Row k={t("pay.network")} v="$0.00 · sponsored by Pollar" />
            <Row k={t("pay.arrives")} v="~2 seconds" />
          </dl>
          <div className="mt-4 flex items-end justify-between border-t border-border pt-4"><span className="text-sm text-muted-foreground">{t("pay.youPay")}</span><span className="font-display text-3xl font-bold">{quote ? `$${quote.totalUsd.toFixed(2)}` : "—"}</span></div>
          {!wallet ? (
            <div className="mt-5"><WalletButton /></div>
          ) : (
            <button onClick={run} disabled={(stage >= 2 && stage < 4) || !walletReady(wallet)} className="mt-5 w-full rounded-2xl bg-lime py-4 font-semibold text-primary disabled:opacity-60">{t("pay.confirm")}</button>
          )}
          {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
          {stage >= 0 && (
            <ol className="mt-5 space-y-3">
              {steps.map((s, i) => {
                const done = i < stage || (i === 3 && stage === 4);
                return (
                  <li key={s} className="flex items-center gap-3 text-sm">
                    <span className={`flex h-6 w-6 items-center justify-center rounded-full ${done ? "bg-lime text-primary" : "bg-muted"}`}>
                      {done ? <Check className="h-3.5 w-3.5" /> : <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                    </span>
                    <span className={done ? "" : "text-muted-foreground"}>{s}</span>
                  </li>
                );
              })}
              {receipt && (
                <p className="font-mono text-xs text-muted-foreground">
                  receipt {receipt.id} · pda {receipt.pda?.slice(0, 8)}…
                  {receipt.signature && <a href={explorerTxUrl(receipt.signature)} target="_blank" rel="noreferrer" className="ml-2 underline">explorer ↗</a>}
                </p>
              )}
            </ol>
          )}
        </Card>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm"><span className="mb-1.5 block text-muted-foreground">{label}</span>{children}</label>;
}
function Row({ k, v }: { k: string; v: string }) {
  return <div className="flex justify-between gap-4"><dt className="text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>;
}
