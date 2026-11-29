"use client";

import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WalletButton } from "@pollar/react";
import { useFlowIdentity } from "@/hooks/use-flow-identity";
import { useTranslation } from "react-i18next";
import { Card, PageTitle } from "@/components/flow/ui";
import {
  addAutopayRuleFn,
  deleteAutopayRuleFn,
  getAgentSettingsFn,
  listAutopayRulesFn,
  saveAgentSettingsFn,
  syncCountriesFn,
} from "@/lib/bill-fns";

export const Route = createFileRoute("/app/settings")({ component: Settings });

function Toggle({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} onClick={() => set(!on)}
      className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${on ? "bg-primary" : "bg-muted"}`}>
      <span className={`block h-5 w-5 rounded-full bg-card transition ${on ? "translate-x-5" : ""}`} />
    </button>
  );
}

function Settings() {
  const { t } = useTranslation();
  const { identity: owner } = useFlowIdentity();
  const queryClient = useQueryClient();
  const [error, setError] = useState("");
  const [paused, setPaused] = useState(false);
  const [wa, setWa] = useState(false);
  const [limit, setLimit] = useState(50);
  const [label, setLabel] = useState("");
  const [schedule, setSchedule] = useState("1st of every month");
  const [recipient, setRecipient] = useState("");
  const [localAmount, setLocalAmount] = useState(2000);

  const { data: settings } = useQuery({
    queryKey: ["agent-settings", owner],
    queryFn: () => getAgentSettingsFn({ data: { owner } }),
    enabled: !!owner,
  });
  const { data: rules } = useQuery({
    queryKey: ["autopay", owner],
    queryFn: () => listAutopayRulesFn({ data: { owner } }),
    enabled: !!owner,
  });

  useEffect(() => {
    if (settings) {
      setPaused(settings.paused);
      setWa(settings.whatsapp_enabled);
      setLimit(Number(settings.weekly_allowance_usd));
    }
  }, [settings]);

  const save = useMutation({
    mutationFn: () => saveAgentSettingsFn({
      data: { owner, paused, whatsapp_enabled: wa, weekly_allowance_usd: limit },
    }),
    onSuccess: () => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["agent-settings", owner] });
    },
    onError: (e) => setError(e.message),
  });

  const addRule = useMutation({
    mutationFn: () => addAutopayRuleFn({
      data: {
        owner,
        label,
        schedule,
        country: "NG",
        biller: "airtime",
        recipient,
        local_amount: localAmount,
      },
    }),
    onSuccess: () => {
      setLabel(""); setRecipient(""); setError("");
      queryClient.invalidateQueries({ queryKey: ["autopay", owner] });
    },
    onError: (e) => setError(e.message),
  });

  const removeRule = useMutation({
    mutationFn: (id: string) => deleteAutopayRuleFn({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["autopay", owner] }),
    onError: (e) => setError(e.message),
  });

  const sync = useMutation({
    mutationFn: () => syncCountriesFn({ data: {} }),
    onSuccess: (result) => {
      setError("");
      queryClient.invalidateQueries({ queryKey: ["supported-countries"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard", owner] });
      alert(`${result.synced} destinations synced from your biller catalogue.`);
    },
    onError: (e) => setError(e.message),
  });

  if (!owner) return <Card className="text-sm text-muted-foreground"><WalletButton /></Card>;

  return (
    <div>
      <PageTitle title={t("settings.title")} sub={t("settings.sub")} />
      {error && <Card className="mb-4 bg-peach text-sm text-red-700">{error}</Card>}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card className={paused ? "bg-peach" : "bg-lavender"}>
          <div className="flex items-center justify-between gap-4">
            <div><p className="font-semibold">{paused ? t("settings.paused") : t("settings.active")}</p><p className="text-sm text-muted-foreground">{t("settings.kill")}</p></div>
            <Toggle on={!paused} set={(v) => { setPaused(!v); save.mutate(); }} label="Agent active" />
          </div>
        </Card>
        <Card>
          <div className="flex items-center justify-between gap-4">
            <div><p className="font-semibold">{t("settings.whatsapp")}</p><p className="text-sm text-muted-foreground">{t("settings.whatsappSub")}</p></div>
            <Toggle on={wa} set={(v) => { setWa(v); save.mutate(); }} label="WhatsApp channel" />
          </div>
        </Card>
        <Card>
          <p className="font-semibold">{t("settings.allowance")}</p>
          <p className="mt-4 font-display text-4xl font-bold">${limit}</p>
          <input type="range" min={0} max={300} step={10} value={limit}
            onChange={(e) => setLimit(Number(e.target.value))}
            onMouseUp={() => save.mutate()}
            className="mt-4 w-full accent-primary" aria-label="Weekly allowance" />
        </Card>
        <Card>
          <p className="font-semibold">{t("settings.sync")}</p>
          <p className="mt-2 text-sm text-muted-foreground">{t("settings.syncSub")}</p>
          <button onClick={() => sync.mutate()} disabled={sync.isPending} className="mt-4 rounded-2xl bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">
            {sync.isPending ? t("settings.syncing") : t("settings.syncNow")}
          </button>
        </Card>
        <Card>
          <p className="font-semibold">{t("settings.autopay")}</p>
          <ul className="mt-4 space-y-2">
            {!rules?.length && <li className="text-sm text-muted-foreground">{t("settings.noRules")}</li>}
            {rules?.map((rule) => (
              <li key={rule.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted px-4 py-3 text-sm">
                <span><span className="font-medium">{rule.label}</span><span className="ml-2 text-muted-foreground">{rule.schedule}</span></span>
                <button onClick={() => removeRule.mutate(rule.id)} className="text-xs text-red-600 underline">{t("common.delete")}</button>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Mum's airtime" className="input" />
            <input value={recipient} onChange={(e) => setRecipient(e.target.value)} placeholder="Phone number" className="input" />
            <input value={localAmount} type="number" onChange={(e) => setLocalAmount(Number(e.target.value))} placeholder="Amount" className="input" />
            <button onClick={() => addRule.mutate()} disabled={!label || !recipient || addRule.isPending} className="rounded-2xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-50">{t("settings.addRule")}</button>
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Rules are stored in your account; on-chain enforcement arrives with the V3 allowance program.</p>
        </Card>
      </div>
    </div>
  );
}
