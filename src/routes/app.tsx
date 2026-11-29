"use client";

import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { WalletButton } from "@pollar/react";
import { useTranslation } from "react-i18next";
import { LanguageSwitcher } from "@/components/flow/language-switcher";
import { LayoutGrid, Receipt, Send, Landmark, Settings2, User } from "lucide-react";
import { FlowMark } from "@/components/flow/logos";

export const Route = createFileRoute("/app")({
  head: () => ({ meta: [{ title: "Flow — Dashboard" }, { name: "description", content: "Your Flow wallet, bills and receipts." }] }),
  component: AppLayout,
});

const nav = [
  { to: "/app", key: "nav.home", icon: LayoutGrid },
  { to: "/app/pay", key: "nav.pay", icon: Send },
  { to: "/app/receipts", key: "nav.receipts", icon: Receipt },
  { to: "/app/credit", key: "nav.credit", icon: Landmark },
  { to: "/app/settings", key: "nav.agent", icon: Settings2 },
  { to: "/app/profile", key: "nav.profile", icon: User },
] as const;

function AppLayout() {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <div className="mx-auto flex max-w-7xl gap-6 p-4 md:p-6">
        <aside className="sticky top-6 hidden h-[calc(100vh-3rem)] w-60 shrink-0 flex-col rounded-3xl bg-primary p-5 text-primary-foreground md:flex">
          <Link to="/" className="flex items-center gap-2 px-2 text-xl font-bold"><FlowMark className="h-7 w-7 text-lime" /> Flow</Link>
          <nav className="mt-10 flex flex-col gap-1">
            {nav.map(({ to, key, icon: I }) => (
              <Link key={to} to={to} activeOptions={{ exact: true }} className="flex items-center gap-3 rounded-2xl px-3 py-3 text-sm text-primary-foreground/70 hover:bg-primary-foreground/10" activeProps={{ className: "!bg-lime !text-primary font-semibold" }}>
                <I className="h-4 w-4" /> {t(key)}
              </Link>
            ))}
          </nav>
          <div className="mt-4"><LanguageSwitcher compact /></div>
          <div className="mt-auto">
            <WalletButton />
          </div>
        </aside>
        <main className="min-w-0 flex-1 pb-24 md:pb-0"><Outlet /></main>
      </div>
      <nav className="fixed inset-x-3 bottom-3 z-20 flex justify-around rounded-3xl bg-primary p-2 md:hidden">
        {nav.map(({ to, key, icon: I }) => (
          <Link key={to} to={to} activeOptions={{ exact: true }} aria-label={t(key)} className="rounded-2xl p-3 text-primary-foreground/70" activeProps={{ className: "!bg-lime !text-primary" }}><I className="h-5 w-5" /></Link>
        ))}
      </nav>
    </div>
  );
}
