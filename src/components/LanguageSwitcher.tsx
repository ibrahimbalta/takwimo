"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Globe } from "lucide-react";
import { getClientLocale, setClientLocale, type Locale } from "@/lib/i18n";

export function LanguageSwitcher({ initialLocale = "tr" }: { initialLocale?: Locale }) {
  const router = useRouter();
  const [locale, setLocale] = useState<Locale>(() => {
    if (typeof document !== "undefined") return getClientLocale();
    return initialLocale;
  });

  function switchTo(next: Locale) {
    if (next === locale) return;
    setLocale(next);
    setClientLocale(next);
    router.refresh();
  }

  return (
    <div
      role="group"
      aria-label="Language / Dil"
      className="inline-flex items-center gap-0.5 p-0.5 rounded-xl bg-slate-100 border border-slate-200/80 text-[11px] font-bold"
    >
      <Globe className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-0.5 hidden sm:block" />
      <button
        type="button"
        onClick={() => switchTo("tr")}
        className={`px-2 py-1 rounded-lg transition-colors ${
          locale === "tr" ? "bg-white text-emerald-800 shadow-xs" : "text-slate-500 hover:text-slate-900"
        }`}
      >
        TR
      </button>
      <button
        type="button"
        onClick={() => switchTo("en")}
        className={`px-2 py-1 rounded-lg transition-colors ${
          locale === "en" ? "bg-white text-emerald-800 shadow-xs" : "text-slate-500 hover:text-slate-900"
        }`}
      >
        EN
      </button>
    </div>
  );
}
