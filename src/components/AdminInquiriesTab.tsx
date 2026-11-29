"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  Inbox,
  Search,
  Mail,
  Phone,
  Building2,
  Trash2,
  Save,
  ExternalLink,
  CheckCircle2,
  Clock,
  Archive,
} from "lucide-react";
import { formatDateTR, formatTimeTR } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ConfirmDialog";

export interface ContactInquiryRow {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  businessName: string | null;
  subject: string | null;
  message: string;
  status: "NEW" | "IN_PROGRESS" | "RESOLVED" | "ARCHIVED";
  adminNote: string | null;
  createdAt: string;
}

const STATUS_META: Record<
  ContactInquiryRow["status"],
  { label: string; badgeClass: string }
> = {
  NEW: {
    label: "Yeni",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  IN_PROGRESS: {
    label: "İşlemde",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  RESOLVED: {
    label: "Çözüldü",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  ARCHIVED: {
    label: "Arşiv",
    badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

function toWaUrl(phone: string): string | null {
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 10) return null;
  if (digits.startsWith("0") && digits.length === 11) return `https://wa.me/9${digits}`;
  if (digits.length === 10 && digits.startsWith("5")) return `https://wa.me/90${digits}`;
  return `https://wa.me/${digits}`;
}

export function AdminInquiriesTab({
  onCountChange,
}: {
  onCountChange?: (newCount: number) => void;
}) {
  const [inquiries, setInquiries] = useState<ContactInquiryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<ContactInquiryRow | null>(null);
  const [editStatus, setEditStatus] = useState<ContactInquiryRow["status"]>("NEW");
  const [editNote, setEditNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ContactInquiryRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter !== "ALL") qs.set("status", statusFilter);
      if (search.trim()) qs.set("q", search.trim());
      const res = await fetch(`/api/super-admin/inquiries?${qs.toString()}`);
      if (res.ok) {
        const json = await res.json();
        const rows = (json.inquiries ?? []) as ContactInquiryRow[];
        setInquiries(rows);
        onCountChange?.(Number(json.newCount ?? 0));
        setSelected((prev) => {
          if (!prev) return rows[0] ?? null;
          return rows.find((r) => r.id === prev.id) ?? rows[0] ?? null;
        });
      }
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, onCountChange]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (selected) {
      setEditStatus(selected.status);
      setEditNote(selected.adminNote ?? "");
    }
  }, [selected]);

  async function handleSave() {
    if (!selected) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/super-admin/inquiries", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selected.id,
          status: editStatus,
          adminNote: editNote,
        }),
      });
      if (res.ok) {
        setFeedback("Mesaj durumu ve yönetici notu kaydedildi.");
        await load();
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      const res = await fetch(
        `/api/super-admin/inquiries?id=${encodeURIComponent(pendingDelete.id)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        setPendingDelete(null);
        setSelected(null);
        await load();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "ALL", label: "Tümü" },
            { id: "NEW", label: "Yeni" },
            { id: "IN_PROGRESS", label: "İşlemde" },
            { id: "RESOLVED", label: "Çözüldü" },
            { id: "ARCHIVED", label: "Arşiv" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                statusFilter === f.id
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Ad, e-posta, mesaj ara..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs"
          />
        </div>
      </div>

      {/* Split Inbox View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 overflow-hidden divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
          {loading ? (
            <div className="p-8 text-center text-xs text-slate-400">Mesajlar yükleniyor...</div>
          ) : inquiries.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Inbox className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-xs font-medium text-slate-500">
                Bu filtrede iletişim mesajı bulunmuyor.
              </p>
            </div>
          ) : (
            inquiries.map((item) => {
              const meta = STATUS_META[item.status] ?? STATUS_META.NEW;
              const isSelected = selected?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelected(item);
                    setFeedback(null);
                  }}
                  className={`w-full text-left p-4 transition-colors ${
                    isSelected ? "bg-emerald-50/60" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900 truncate">{item.name}</p>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-semibold border shrink-0 ${meta.badgeClass}`}
                    >
                      {meta.label}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-emerald-700 mt-0.5 truncate">
                    {item.subject ?? "Genel İletişim"}
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-1">{item.message}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    {item.businessName ? `${item.businessName} · ` : ""}
                    {formatDateTR(item.createdAt)} {formatTimeTR(item.createdAt)}
                  </p>
                </button>
              );
            })
          )}
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6">
          {!selected ? (
            <div className="py-16 text-center text-xs text-slate-400">
              Detayını görmek için soldan bir iletişim mesajı seçin.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-bold text-slate-950">{selected.name}</h3>
                  <p className="text-xs font-semibold text-emerald-700 mt-0.5">
                    {selected.subject ?? "Genel İletişim"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {formatDateTR(selected.createdAt)} {formatTimeTR(selected.createdAt)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingDelete(selected)}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  title="Mesajı Sil"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                <a
                  href={`mailto:${selected.email}`}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-300 flex items-center gap-2 min-w-0"
                >
                  <Mail className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span className="truncate font-medium text-slate-800">{selected.email}</span>
                </a>
                {selected.phone ? (
                  <a
                    href={toWaUrl(selected.phone) ?? `tel:${selected.phone}`}
                    target="_blank"
                    rel="noreferrer"
                    className="p-3 rounded-xl bg-slate-50 border border-slate-200 hover:border-emerald-300 flex items-center justify-between gap-2 min-w-0"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                      <span className="truncate font-medium text-slate-800">{selected.phone}</span>
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </a>
                ) : (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-400 flex items-center gap-2">
                    <Phone className="w-4 h-4 shrink-0" />
                    <span>Telefon yok</span>
                  </div>
                )}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center gap-2 min-w-0">
                  <Building2 className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="truncate font-medium text-slate-800">
                    {selected.businessName ?? "İşletme belirtilmedi"}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {selected.message}
              </div>

              {feedback && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800">
                  {feedback}
                </div>
              )}

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "NEW", label: "Yeni", icon: Clock },
                      { id: "IN_PROGRESS", label: "İşlemde", icon: Clock },
                      { id: "RESOLVED", label: "Çözüldü", icon: CheckCircle2 },
                      { id: "ARCHIVED", label: "Arşiv", icon: Archive },
                    ] as const
                  ).map((st) => {
                    const Icon = st.icon;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setEditStatus(st.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                          editStatus === st.id
                            ? "bg-emerald-700 text-white border-emerald-700"
                            : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{st.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Yönetici Notu (Dahili)
                  </label>
                  <textarea
                    rows={3}
                    value={editNote}
                    onChange={(e) => setEditNote(e.target.value)}
                    placeholder="Örn: Müşteriyle WhatsApp üzerinden görüşüldü, Pro paket kuruldu..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                  />
                </div>

                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? "Kaydediliyor..." : "Durumu ve Notu Kaydet"}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="İletişim Mesajını Sil"
        description={`"${pendingDelete?.name ?? ""}" tarafından gönderilen mesaj kalıcı olarak silinecektir.`}
        confirmLabel="Evet, Sil"
        variant="danger"
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
