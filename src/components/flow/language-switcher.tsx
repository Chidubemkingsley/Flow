"use client";

import { useTranslation } from "react-i18next";
import { Languages } from "lucide-react";
import { LANGUAGE_NAMES, type Language } from "@/i18n/resources";

/**
 * High-contrast selector: solid black control with white bold text so it is
 * visible on both the dark landing page and the light app surfaces.
 *
 * The compact variant is sized for the 240px sidebar (200px inner width):
 * the word "Language" is visually hidden but kept for screen readers, and the
 * select fills the remaining space instead of overflowing the block.
 */
export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { i18n } = useTranslation();
  const current = (i18n.resolvedLanguage ?? "en") as Language;

  return (
    <label
      className={
        compact
          ? "flex w-full min-w-0 items-center gap-1.5 rounded-lg border border-white/60 bg-black px-2 py-1.5 text-white shadow-sm"
          : "inline-flex items-center gap-2 rounded-xl border-2 border-black bg-black px-4 py-3 text-white shadow-md"
      }
      style={{ colorScheme: "dark" }}
    >
      <Languages className={compact ? "h-3.5 w-3.5 shrink-0 text-white" : "h-4 w-4 shrink-0 text-white"} />
      <span className={compact ? "sr-only" : "text-sm font-bold"}>Language</span>
      <select
        value={current}
        onChange={(e) => i18n.changeLanguage(e.target.value)}
        className={
          compact
            ? "min-w-0 w-full flex-1 cursor-pointer truncate bg-black text-xs font-bold text-white outline-none"
            : "max-w-[140px] cursor-pointer bg-black text-sm font-bold text-white outline-none"
        }
        aria-label="Language"
      >
        {Object.entries(LANGUAGE_NAMES).map(([code, name]) => (
          <option key={code} value={code} className="bg-black text-white">
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}
