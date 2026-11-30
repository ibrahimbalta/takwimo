"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Building2, Plus, Trash2 } from "lucide-react";
import { COMMON_TIMEZONES } from "@/lib/timezone";

interface BranchRow {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  timezone: string;
  workStartHour: string;
  workEndHour: string;
  _count?: { memberships: number; appointments: number };
}

export function BranchManager() {
  const [branches, setBranches] = useState<BranchRow[]>([]);
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [timezone, setTimezone] = useState("Europe/Istanbul");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/branches");
    if (res.ok) {
      const json = await res.json();
      setBranches(json.branches ?? []);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/branches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          address: address.trim() || undefined,
          phone: phone.trim() || undefined,
          timezone,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Şube eklenemedi.");
        return;
      }
      setName("");
      setAddress("");
      setPhone("");
      await load();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/branches?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (res.ok) await load();
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Building2 className="w-4 h-4 text-emerald-700" />
          <span>Çoklu Şube Yönetimi</span>
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          İlk şubeniz tüm paketlerde ücretsizdir; 2+ şube Business ve Enterprise paketlerinde açılır.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Şube Adı (Örn: Nişantaşı)"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Adres (İsteğe bağlı)"
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
        />
        <select
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
        >
          {COMMON_TIMEZONES.map((tz) => (
            <option key={tz.value} value={tz.value}>
              {tz.label}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{saving ? "Ekleniyor..." : "Şube Ekle"}</span>
        </button>
      </form>

      {branches.length > 0 && (
        <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
          {branches.map((b) => (
            <div key={b.id} className="p-3 flex items-center justify-between gap-2 text-xs bg-slate-50/50">
              <div>
                <p className="font-bold text-slate-900">{b.name}</p>
                <p className="text-slate-500">
                  {b.address ? `${b.address} · ` : ""}
                  {b.timezone} · {b.workStartHour}–{b.workEndHour}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(b.id)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                title="Şubeyi Sil"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
