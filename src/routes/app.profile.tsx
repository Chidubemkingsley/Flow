"use client";

import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { WalletButton } from "@pollar/react";
import { useTranslation } from "react-i18next";
import { useFlowIdentity } from "@/hooks/use-flow-identity";
import { Card, PageTitle } from "@/components/flow/ui";
import { getProfileFn, saveProfileFn } from "@/lib/bill-fns";

export const Route = createFileRoute("/app/profile")({ component: Profile });

function Profile() {
  const { t } = useTranslation();
  const { identity: owner } = useFlowIdentity();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "", country: "", city: "",
    preferred_currency: "", notify_whatsapp: false, notify_email: true,
  });
  const [saved, setSaved] = useState(false);

  const { data } = useQuery({
    queryKey: ["profile", owner],
    queryFn: () => getProfileFn({ data: { owner } }),
    enabled: !!owner,
  });

  useEffect(() => {
    if (data) {
      setForm({
        full_name: data.full_name ?? "",
        email: data.email ?? "",
        phone: data.phone ?? "",
        country: data.country ?? "",
        city: data.city ?? "",
        preferred_currency: data.preferred_currency ?? "",
        notify_whatsapp: data.notify_whatsapp,
        notify_email: data.notify_email,
      });
    }
  }, [data]);

  const save = useMutation({
    mutationFn: () => saveProfileFn({ data: { owner, ...form } }),
    onSuccess: () => {
      setSaved(true);
      queryClient.invalidateQueries({ queryKey: ["profile", owner] });
    },
  });

  if (!owner) return <Card className="text-sm text-muted-foreground"><WalletButton /></Card>;

  function field(key: keyof typeof form, value: string | boolean) {
    setForm((f) => ({ ...f, [key]: value }));
    setSaved(false);
  }

  return (
    <div>
      <PageTitle title={t("profile.title")} sub={t("profile.sub")} />
      <Card className="max-w-2xl">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1.5 block text-muted-foreground">{t("profile.name")}</span>
            <input className="input" value={form.full_name} onChange={(e) => field("full_name", e.target.value)} placeholder="Your name" />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-muted-foreground">{t("profile.email")}</span>
            <input className="input" type="email" value={form.email} onChange={(e) => field("email", e.target.value)} placeholder="you@example.com" />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-muted-foreground">{t("profile.phone")}</span>
            <input className="input" value={form.phone} onChange={(e) => field("phone", e.target.value)} placeholder="+234 ..." />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-muted-foreground">{t("profile.country")}</span>
            <input className="input" value={form.country} onChange={(e) => field("country", e.target.value)} placeholder="Nigeria" />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block text-muted-foreground">{t("profile.city")}</span>
            <input className="input" value={form.city} onChange={(e) => field("city", e.target.value)} placeholder="Lagos" />
          </label>
          <label className="block text-sm sm:col-span-2">
            <span className="mb-1.5 block text-muted-foreground">{t("profile.currency")}</span>
            <input className="input" value={form.preferred_currency} onChange={(e) => field("preferred_currency", e.target.value)} placeholder="NGN" />
          </label>
          <label className="flex items-center gap-3 text-sm sm:col-span-2">
            <input type="checkbox" checked={form.notify_email} onChange={(e) => field("notify_email", e.target.checked)} />
            {t("profile.notifyEmail")}
          </label>
          <label className="flex items-center gap-3 text-sm sm:col-span-2">
            <input type="checkbox" checked={form.notify_whatsapp} onChange={(e) => field("notify_whatsapp", e.target.checked)} />
            {t("profile.notifyWa")}
          </label>
        </div>
        <div className="mt-6 flex items-center gap-4">
          <button onClick={() => save.mutate()} disabled={save.isPending || !form.full_name.trim()} className="rounded-2xl bg-primary px-6 py-3 font-semibold text-primary-foreground disabled:opacity-50">
            {save.isPending ? t("common.saving") : t("profile.save")}
          </button>
          {saved && <span className="text-sm text-green-700">{t("common.saved")}</span>}
          {save.error && <span className="text-sm text-red-600">{(save.error as Error).message}</span>}
        </div>
      </Card>
    </div>
  );
}
