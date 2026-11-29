"use client";

import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { WalletButton } from "@pollar/react";
import { useFlowIdentity } from "@/hooks/use-flow-identity";
import { useTranslation } from "react-i18next";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { Card, PageTitle } from "@/components/flow/ui";
import { listBillsFn } from "@/lib/bill-fns";
import { explorerAddressUrl, explorerTxUrl } from "@/lib/env";

export const Route = createFileRoute("/app/receipts")({ component: Receipts });

function Receipts() {
  const { t } = useTranslation();
  const { identity: owner } = useFlowIdentity();

  const { data, isLoading, error } = useQuery({
    queryKey: ["receipts", owner],
    queryFn: () => listBillsFn({ data: { owner } }),
    enabled: !!owner,
    retry: false,
  });

  return (
    <div>
      <PageTitle title={t("receipts.title")} sub={t("receipts.sub")} />
      {error && <Card className="mb-4 bg-peach text-sm text-red-700">{(error as Error).message}</Card>}
      {!owner ? (
        <Card className="text-sm text-muted-foreground"><WalletButton /></Card>
      ) : isLoading ? (
        <Card className="text-sm text-muted-foreground">Loading receipts…</Card>
      ) : !data?.length ? (
        <Card className="text-sm text-muted-foreground">{t("receipts.empty")}</Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.map((a, i) => (
            <Card key={a.id} className={i % 3 === 0 ? "bg-mint" : i % 3 === 1 ? "bg-peach" : ""}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-2xl">{a.country}</p>
                  <p className="mt-2 truncate font-semibold">{a.who}</p>
                  <p className="text-sm text-muted-foreground">{a.local} · ${a.amount.toFixed(2)} · {a.when}</p>
                </div>
                {a.signature && (
                  <a href={explorerTxUrl(a.signature)} target="_blank" rel="noreferrer" aria-label="View payment on Solana Explorer" className="shrink-0 rounded-full bg-card p-2"><ExternalLink className="h-4 w-4" /></a>
                )}
              </div>
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 text-xs font-semibold">
                <BadgeCheck className="h-3.5 w-3.5" /> {a.status}
              </p>
              {a.pda ? (
                <a href={explorerAddressUrl(a.pda)} target="_blank" rel="noreferrer" className="mt-2 block font-mono text-xs text-muted-foreground underline">
                  PDA {a.pda.slice(0, 8)}…{a.pda.slice(-6)}
                </a>
              ) : (
                <p className="mt-2 font-mono text-xs text-muted-foreground">tx {a.id}</p>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
