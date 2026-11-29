"use client";

import React, { useState } from "react";
import { Send, X } from "lucide-react";

export function CampaignModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess: (msg: string) => void;
}) {
  const [segment, setSegment] = useState<"INACTIVE_30" | "INACTIVE_60" | "INACTIVE_90" | "ALL">(
    "INACTIVE_30"
  );
  const [messageBody, setMessageBody] = useState(
    "Merhaba {ad}, sizi özledik! Bu hafta randevunuzu yenilemek isterseniz hemen yanıtlayabilirsiniz."
  );
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const res = await fetch("/api/customers/campaign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ segment, messageBody }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(json.error ?? "Kampanya gönderilemedi.");
        return;
      }
      onSuccess(json.message ?? "Kampanya gönderildi.");
      onClose();
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={() => !sending && onClose()}
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <form
        onSubmit={handleSend}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-950">Toplu Geri Kazanım Kampanyası</h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
            {error}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">Hedef Müşteri Segmenti</label>
            <select
              value={segment}
              onChange={(e) => setSegment(e.target.value as typeof segment)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-semibold"
            >
              <option value="INACTIVE_30">30+ Gündür Gelmeyenler</option>
              <option value="INACTIVE_60">60+ Gündür Gelmeyenler</option>
              <option value="INACTIVE_90">90+ Gündür Gelmeyenler</option>
              <option value="ALL">Tüm Aktif Müşteriler (İlk 50)</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              WhatsApp Mesaj Metni ({"{ad}"} müşteri adıyla değişir)
            </label>
            <textarea
              rows={4}
              required
              minLength={10}
              maxLength={1000}
              value={messageBody}
              onChange={(e) => setMessageBody(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{sending ? "Gönderiliyor..." : "Kampanyayı Başlat"}</span>
        </button>
      </form>
    </div>
  );
}
