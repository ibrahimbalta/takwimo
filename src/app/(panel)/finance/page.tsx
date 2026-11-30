"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  TrendingUp,
  Wallet,
  Award,
  Package,
  Plus,
  Minus,
  CheckCircle2,
  CreditCard,
} from "lucide-react";
import { formatDateTR } from "@/lib/utils";
import { getClientLocale, type Locale } from "@/lib/i18n";

interface FinanceData {
  range: string;
  summary: {
    completedRevenueTry: number;
    expectedRevenueTry: number;
    totalDepositsTry: number;
    packageSalesTry: number;
    totalCommissionTry: number;
    netAfterCommissionTry: number;
    completedCount: number;
    totalCount: number;
  };
  staffBreakdown: Array<{
    membershipId: string;
    name: string;
    email: string;
    role: string;
    commissionPct: number;
    completedCount: number;
    revenueTry: number;
    commissionTry: number;
  }>;
  recentTransactions: Array<{
    id: string;
    title: string;
    status: string;
    priceTry: number;
    depositPaidTry: number;
    depositStatus: string;
    startAt: string;
    contact: { name: string };
  }>;
  branches?: Array<{ id: string; name: string }>;
}

interface PackageRow {
  id: string;
  name: string;
  totalSessions: number;
  usedSessions: number;
  priceTry: number;
  status: string;
  createdAt: string;
  contact: { id: string; name: string; phoneE164: string };
  service: { id: string; name: string } | null;
}

interface SimpleContact {
  id: string;
  name: string;
  phoneE164: string;
}

export default function FinanceAndPackagesPage() {
  const [locale, setLocale] = useState<Locale>("tr");
  const isEn = locale === "en";
  const [range, setRange] = useState<"today" | "7d" | "month" | "all">("month");
  const [branchFilter, setBranchFilter] = useState("ALL");

  useEffect(() => {
    const timer = setTimeout(() => setLocale(getClientLocale()), 0);
    function onLocale(e: Event) {
      const next = (e as CustomEvent<Locale>).detail;
      if (next === "tr" || next === "en") setLocale(next);
    }
    window.addEventListener("takvimo-locale-change", onLocale);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("takvimo-locale-change", onLocale);
    };
  }, []);
  const [finance, setFinance] = useState<FinanceData | null>(null);
  const [packages, setPackages] = useState<PackageRow[]>([]);
  const [contacts, setContacts] = useState<SimpleContact[]>([]);
  const [loading, setLoading] = useState(true);

  const [pkgOpen, setPkgOpen] = useState(false);
  const [pkgContactId, setPkgContactId] = useState("");
  const [pkgName, setPkgName] = useState("");
  const [pkgSessions, setPkgSessions] = useState(10);
  const [pkgPrice, setPkgPrice] = useState(5000);
  const [savingPkg, setSavingPkg] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [finRes, pkgRes, custRes] = await Promise.all([
        fetch(`/api/reports/finance?range=${range}&branchId=${branchFilter}`),
        fetch("/api/packages"),
        fetch("/api/customers?pageSize=50"),
      ]);
      if (finRes.ok) setFinance(await finRes.json());
      if (pkgRes.ok) {
        const pJson = await pkgRes.json();
        setPackages(pJson.packages ?? []);
      }
      if (custRes.ok) {
        const cJson = await custRes.json();
        const rows = (cJson.contacts ?? []) as SimpleContact[];
        setContacts(rows);
        if (rows[0] && !pkgContactId) setPkgContactId(rows[0].id);
      }
    } finally {
      setLoading(false);
    }
  }, [range, branchFilter, pkgContactId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function handleCreatePackage(e: React.FormEvent) {
    e.preventDefault();
    if (!pkgContactId) return;
    setSavingPkg(true);
    try {
      const res = await fetch("/api/packages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contactId: pkgContactId,
          name: pkgName.trim(),
          totalSessions: Number(pkgSessions) || 1,
          priceTry: Number(pkgPrice) || 0,
        }),
      });
      if (res.ok) {
        setPkgOpen(false);
        setPkgName("");
        await load();
      }
    } finally {
      setSavingPkg(false);
    }
  }

  async function handleSessionAction(id: string, action: "use_session" | "undo_session") {
    const res = await fetch("/api/packages", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action }),
    });
    if (res.ok) await load();
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
            {isEn
              ? "Cashflow, Revenue, Commissions & Session Packages"
              : "Kasa, Ciro, Prim & Seans Paketleri"}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {isEn
              ? "Completed appointment revenue, deposits, staff commissions, and customer session packages."
              : "Tamamlanan randevu gelirleri, kaporalar, personel primleri ve müşteri seans paketleri."}
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap self-start">
          {finance?.branches && finance.branches.length > 0 && (
            <select
              aria-label="Şube filtresi"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              <option value="ALL">{isEn ? "All Branches" : "Tüm Şubeler"}</option>
              {finance.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
          <div className="flex items-center gap-1.5 bg-white p-1 rounded-xl border border-slate-200">
            {[
              { id: "today", label: isEn ? "Today" : "Bugün" },
              { id: "7d", label: isEn ? "7 Days" : "7 Gün" },
              { id: "month", label: isEn ? "This Month" : "Bu Ay" },
              { id: "all", label: isEn ? "All" : "Tümü" },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id as typeof range)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  range === r.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading && !finance ? (
        <div className="p-10 text-center text-sm text-slate-500">Finansal veriler yükleniyor...</div>
      ) : (
        finance && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Tamamlanan Ciro</span>
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                </div>
                <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-2">
                  ₺{finance.summary.completedRevenueTry.toLocaleString("tr-TR")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  {finance.summary.completedCount} tamamlanan randevu
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Paket Satışları</span>
                  <Package className="w-4 h-4 text-indigo-600" />
                </div>
                <p className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-2">
                  ₺{finance.summary.packageSalesTry.toLocaleString("tr-TR")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Kapora: ₺{finance.summary.totalDepositsTry.toLocaleString("tr-TR")}
                </p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Personel Primleri</span>
                  <Award className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-xl sm:text-2xl font-extrabold text-amber-600 mt-2">
                  ₺{finance.summary.totalCommissionTry.toLocaleString("tr-TR")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Ekip & Çalışanlar oranlarına göre</p>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>Net İşletme Kalanı</span>
                  <Wallet className="w-4 h-4 text-emerald-700" />
                </div>
                <p className="text-xl sm:text-2xl font-extrabold text-slate-950 mt-2">
                  ₺{finance.summary.netAfterCommissionTry.toLocaleString("tr-TR")}
                </p>
                <p className="text-[11px] text-slate-400 mt-1">Primler düşüldükten sonra</p>
              </div>
            </div>

            {/* Staff Commission Breakdown */}
            <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Personel Ciro & Prim Dağılımı</h2>
                <span className="text-[11px] text-slate-500">
                  Prim oranlarını Ekip & Çalışanlar sayfasından ayarlayabilirsiniz
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[10.5px]">
                      <th className="py-3 px-5">Personel</th>
                      <th className="py-3 px-4">Tamamlanan</th>
                      <th className="py-3 px-4">Üretilen Ciro</th>
                      <th className="py-3 px-4">Prim (%)</th>
                      <th className="py-3 px-5 text-right">Hakediş Prim</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {finance.staffBreakdown.map((s) => (
                      <tr key={s.membershipId}>
                        <td className="py-3.5 px-5">
                          <p className="font-bold text-slate-900">{s.name}</p>
                          <p className="text-slate-400">{s.email}</p>
                        </td>
                        <td className="py-3.5 px-4 font-semibold">{s.completedCount} randevu</td>
                        <td className="py-3.5 px-4 font-semibold">
                          ₺{s.revenueTry.toLocaleString("tr-TR")}
                        </td>
                        <td className="py-3.5 px-4">%{s.commissionPct}</td>
                        <td className="py-3.5 px-5 text-right font-bold text-emerald-700">
                          ₺{s.commissionTry.toLocaleString("tr-TR")}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}

      {/* Session Packages Section */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-emerald-700" />
              <span>Müşteri Seans & Paket Takibi</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Örneğin 10 seanslık bakım paketi tanımlayın, her gelişte tek tıkla seans düşün.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setPkgOpen((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Yeni Seans Paketi Sat</span>
          </button>
        </div>

        {pkgOpen && (
          <form
            onSubmit={handleCreatePackage}
            className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
          >
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Müşteri</label>
              <select
                value={pkgContactId}
                onChange={(e) => setPkgContactId(e.target.value)}
                required
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              >
                {contacts.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Paket Adı</label>
              <input
                type="text"
                required
                value={pkgName}
                onChange={(e) => setPkgName(e.target.value)}
                placeholder="Örn: 10 Seans Lazer"
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seans Sayısı</label>
              <input
                type="number"
                min={1}
                max={200}
                value={pkgSessions}
                onChange={(e) => setPkgSessions(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Toplam Tutar (₺)</label>
              <input
                type="number"
                min={0}
                value={pkgPrice}
                onChange={(e) => setPkgPrice(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 bg-white text-xs"
              />
            </div>
            <button
              type="submit"
              disabled={savingPkg}
              className="py-2 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800"
            >
              {savingPkg ? "Kaydediliyor..." : "Paketi Oluştur"}
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {packages.length === 0 ? (
            <p className="text-xs text-slate-400 col-span-full py-6 text-center">
              Henüz tanımlı müşteri seans paketi yok.
            </p>
          ) : (
            packages.map((p) => {
              const remaining = Math.max(0, p.totalSessions - p.usedSessions);
              const pct = Math.round((p.usedSessions / Math.max(1, p.totalSessions)) * 100);
              return (
                <div
                  key={p.id}
                  className="p-4 rounded-2xl border border-slate-200 bg-[#FAFAF9] space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-950">{p.name}</p>
                      <p className="text-[11px] text-slate-500">{p.contact.name}</p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        p.status === "COMPLETED"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {p.status === "COMPLETED" ? "Tamamlandı" : `${remaining} Kaldı`}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-600 font-semibold">
                      <span>
                        Kullanılan: {p.usedSessions} / {p.totalSessions}
                      </span>
                      <span>₺{p.priceTry.toLocaleString("tr-TR")}</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <span className="text-[10px] text-slate-400">{formatDateTR(p.createdAt)}</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={p.usedSessions === 0}
                        onClick={() => handleSessionAction(p.id, "undo_session")}
                        className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                        title="1 Seans Geri Al"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        disabled={remaining === 0}
                        onClick={() => handleSessionAction(p.id, "use_session")}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        <span>1 Seans Düş</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
