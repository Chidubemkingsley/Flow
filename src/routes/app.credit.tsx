"use client";

import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WalletButton } from "@pollar/react";
import { useFlowIdentity } from "@/hooks/use-flow-identity";
import { useTranslation } from "react-i18next";
import { Card, PageTitle, ScoreGauge } from "@/components/flow/ui";
import { borrowFn, getCreditFn, repayFn } from "@/lib/bill-fns";

export const Route = createFileRoute("/app/credit")({ component: Credit });

function Credit() {
  const { t } = useTranslation();
  const { identity: owner } = useFlowIdentity();
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState(10);
  const [error, setError] = useState("");

  const { data, isLoading, error: queryError } = useQuery({
    queryKey: ["credit", owner],
    queryFn: () => getCreditFn({ data: { owner } }),
    enabled: !!owner,
    retry: false,
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["credit", owner] });

  const borrow = useMutation({
    mutationFn: (value: number) => borrowFn({ data: { owner, amount: value } }),
    onSuccess: () => { setError(""); invalidate(); },
    onError: (e) => setError(e.message),
  });
  const repay = useMutation({
    mutationFn: (value: number) => repayFn({ data: { owner, amount: value } }),
    onSuccess: () => { setError(""); invalidate(); },
    onError: (e) => setError(e.message),
  });

  const outstanding = Number(data?.position?.principal_usd ?? 0);
  const limit = data?.borrowLimit ?? 0;
  const utilization = data?.poolPrincipal
    ? Math.min(100, (data.poolBorrowed / data.poolPrincipal) * 100)
    : 0;

  return (
    <div>
      <PageTitle title={t("credit.title")} sub={t("credit.sub")} />
      {queryError && <Card className="mb-4 bg-peach text-sm text-red-700">{(queryError as Error).message}</Card>}
      {!owner ? (
        <Card className="text-sm text-muted-foreground"><WalletButton /></Card>
      ) : isLoading ? (
        <Card className="text-sm text-muted-foreground">Loading…</Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="flex flex-col items-center">
            {data?.score == null ? (
              <p className="my-6 text-center font-display text-xl font-bold">No score yet</p>
            ) : (
              <ScoreGauge score={data.score} />
            )}
            <ul className="mt-4 w-full space-y-2 text-sm">
              {[
                [t("dash.bills"), `${data?.paidBills ?? 0}`],
                [t("credit.limit"), `$${limit}`],
                [t("credit.outstanding"), `$${outstanding.toFixed(2)}`],
                [t("credit.apr"), "12%"],
              ].map(([k, v]) => <li key={k} className="flex justify-between"><span className="text-muted-foreground">{k}</span><span className="font-medium">{v}</span></li>)}
            </ul>
            {data?.score == null && <p className="mt-3 text-xs text-muted-foreground">Pay bills to qualify for credit.</p>}
          </Card>
          <Card className="bg-mint lg:col-span-2">
            <p className="font-semibold">{t("credit.borrow")} USDC</p>
            <p className="mt-6 font-display text-5xl font-bold">${amount}</p>
            <input type="range" min={10} max={Math.max(10, limit)} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className="mt-6 w-full accent-primary" aria-label="Borrow amount" />
            <div className="mt-4 flex justify-between text-sm"><span>12% APR · 30 days</span><span className="font-semibold">Repay ${(amount * 1.01).toFixed(2)}</span></div>
            <div className="mt-6 flex gap-3">
              <button onClick={() => borrow.mutate(amount)} disabled={borrow.isPending || amount > limit} className="rounded-2xl bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-50">{t("credit.borrow")}</button>
              <button onClick={() => repay.mutate(Math.min(amount, outstanding))} disabled={repay.isPending || outstanding === 0} className="rounded-2xl border border-primary px-6 py-3 font-semibold disabled:opacity-50">{t("credit.repay")}</button>
            </div>
          </Card>
          <Card className="lg:col-span-3">
            <div className="flex justify-between text-sm"><span className="font-semibold">Pool utilisation</span><span className="text-muted-foreground">${data?.poolBorrowed.toFixed(0) ?? 0} of ${data?.poolPrincipal.toLocaleString() ?? 0} borrowed · depositors earn 8%</span></div>
            <div className="mt-3 h-3 rounded-full bg-muted"><div className="h-3 rounded-full bg-primary" style={{ width: `${utilization}%` }} /></div>
          </Card>
        </div>
      )}
    </div>
  );
}
