"use client";

import { useEffect } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { WalletButton } from "@pollar/react";
import { useFlowIdentity } from "@/hooks/use-flow-identity";
import { useTranslation } from "react-i18next";
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Sparkles, UserRound } from "lucide-react";
import { Card, ScoreGauge } from "@/components/flow/ui";
import { getDashboardFn } from "@/lib/bill-fns";
import { explorerTxUrl } from "@/lib/env";
import { walletReady, walletStatus, shortAddress } from "@/lib/pollar-wallet";

export const Route = createFileRoute("/app/")({ component: Dashboard });

function Dashboard() {
  const { t } = useTranslation();
  const { wallet, walletBalance, refreshWalletBalance, openRampModal, identity: owner, isAuthenticated } = useFlowIdentity();

  useEffect(() => {
    if (owner) refreshWalletBalance();
  }, [owner, refreshWalletBalance]);

  const { data, isLoading, error } = useQuery({
    queryKey: ["dashboard", owner],
    queryFn: () => getDashboardFn({ data: { owner } }),
    enabled: !!owner,
    retry: false,
  });

  const usdc = walletBalance.step === "loaded"
    ? walletBalance.data.balances.find((b) => b.code === "USDC" || b.code === "testUSDC")
    : undefined;

  const balanceText = (() => {
    if (walletBalance.step === "loading") return "Loading…";
    if (walletBalance.step === "error") return walletBalance.message;
    if (walletBalance.step !== "loaded") return "—";
    if (!walletBalance.data.exists) return "No wallet yet";
    if (!usdc) return "$0.00";
    if (usdc.balance === null) return "—";
    const raw = usdc.balance as string;
    const decimals = usdc.decimals ?? 0;
    // Stellar answers decimal strings; Solana/EVM answer integer base units.
    const value = raw.includes(".") ? Number(raw) : Number(raw) / 10 ** decimals;
    return `$${value.toFixed(2)}`;
  })();

  const balanceNote = (() => {
    if (walletBalance.step !== "loaded") return "";
    if (!walletBalance.data.exists) return "Enable Solana and wallet creation in the Pollar dashboard.";
    if (!usdc) return "No USDC asset enabled on this wallet yet.";
    if (usdc.balance === null) return "Solana balance could not be read.";
    return `${usdc.chain ?? "Solana"} · ${usdc.code}`;
  })();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div><p className="text-sm text-muted-foreground">Your wallet</p><h1 className="font-display text-3xl font-bold">Dashboard</h1></div>
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-lime text-primary">
          <UserRound className="h-5 w-5" />
        </div>
      </div>

      {error && <Card className="bg-peach text-sm text-red-700">{(error as Error).message}</Card>}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="bg-primary text-primary-foreground lg:col-span-2">
          <p className="text-sm text-primary-foreground/60">{t("dash.balance")}</p>
          <p className="mt-2 font-display text-5xl font-bold">{balanceText}</p>
          {balanceNote && <p className="mt-1 text-xs text-primary-foreground/60">{balanceNote}</p>}
          {!wallet ? (
            <div className="mt-6"><WalletButton /></div>
          ) : (
            <>
              <p className="mt-3 text-xs text-primary-foreground/60">{walletStatus(wallet)}</p>
              {wallet.address && <p className="font-mono text-xs text-primary-foreground/50">Solana {shortAddress(wallet.address)}</p>}
              <div className="mt-6 flex flex-wrap gap-3">
                <button onClick={() => openRampModal()} disabled={!walletReady(wallet)} className="inline-flex items-center gap-2 rounded-full bg-lime px-5 py-3 text-sm font-semibold text-primary disabled:opacity-50">
                  <ArrowDownLeft className="h-4 w-4" /> {t("dash.deposit")}
                </button>
                <button onClick={() => openRampModal()} disabled={!walletReady(wallet)} className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/10 px-5 py-3 text-sm font-semibold disabled:opacity-50">
                  <ArrowUpRight className="h-4 w-4" /> {t("dash.withdraw")}
                </button>
                <button disabled className="inline-flex items-center gap-2 rounded-full border border-primary-foreground/30 px-5 py-3 text-sm font-semibold opacity-60">
                  Virtual card · coming soon
                </button>
              </div>
              {!walletReady(wallet) && (
                <p className="mt-3 text-xs text-primary-foreground/60">Deposit and withdraw unlock when the wallet finishes provisioning.</p>
              )}
            </>
          )}
        </Card>

        <Card className="flex flex-col items-center text-center">
          <p className="self-start text-sm font-semibold">{t("dash.score")}</p>
          {!owner ? (
            <div className="mt-4"><WalletButton /></div>
          ) : isLoading ? (
            <p className="mt-4 text-sm text-muted-foreground">{t("common.loading")}</p>
          ) : data?.score == null ? (
            <>
              <p className="mt-6 font-display text-2xl font-bold">No score yet</p>
              <p className="mt-2 text-xs text-muted-foreground">Pay bills to build a reliability score.</p>
            </>
          ) : (
            <>
              <ScoreGauge score={data.score} />
              <p className="text-xs text-muted-foreground">{data.paidBills} {t("dash.bills")}</p>
              <Link to="/app/credit" className="mt-3 text-sm font-semibold underline underline-offset-4">
                Borrow up to ${data.borrowLimit}
              </Link>
            </>
          )}
        </Card>
      </div>

      <Link to="/app/pay" className="block">
        <Card className="flex items-center gap-4 bg-lavender transition hover:-translate-y-0.5">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-card"><Sparkles className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1"><p className="font-semibold">{t("nav.pay")}</p><p className="truncate text-sm text-muted-foreground">Try "pay ₦2,000 airtime for mum"</p></div>
          <ArrowUpRight className="h-5 w-5 shrink-0" />
        </Card>
      </Link>

      <Card>
        <div className="mb-4 flex items-center justify-between"><p className="font-semibold">{t("dash.recent")}</p><Link to="/app/receipts" className="text-sm text-muted-foreground">{t("dash.seeAll")}</Link></div>
        {!owner ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : isLoading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : !data?.recent.length ? (
          <p className="text-sm text-muted-foreground">{t("dash.empty")}</p>
        ) : (
          <ul className="divide-y divide-border">
            {data.recent.map((a) => (
              <li key={a.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 py-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-muted text-lg">{a.country}</span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{a.who}</p>
                  {a.signature ? (
                    <a href={explorerTxUrl(a.signature)} target="_blank" rel="noreferrer" className="flex items-center gap-1 font-mono text-xs text-muted-foreground">{a.id} <ExternalLink className="h-3 w-3" /></a>
                  ) : (
                    <p className="font-mono text-xs text-muted-foreground">{a.id}</p>
                  )}
                </div>
                <div className="text-right"><p className="text-sm font-semibold">−${a.amount.toFixed(2)}</p><p className="text-xs text-muted-foreground">{a.when}</p></div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
