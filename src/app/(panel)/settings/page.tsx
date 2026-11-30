"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ShieldCheck,
  Save,
  UserX,
  FileText,
  Building2,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Download,
  DatabaseBackup,
  FileSpreadsheet,
} from "lucide-react";
import { formatDateTR, formatTimeTR } from "@/lib/utils";
import { HelpBubble } from "@/components/HelpBubble";
import { CustomScroll } from "@/components/CustomScroll";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { BranchManager } from "@/components/BranchManager";
import { COMMON_TIMEZONES } from "@/lib/timezone";

interface SettingsData {
  tenant: {
    name: string;
    slug: string;
    sector: string | null;
    staffTitle: string;
    phone: string | null;
    address: string | null;
    website: string | null;
    description: string | null;
    timezone: string;
    workStartHour: string;
    workEndHour: string;
    dataRetentionDays: number;
  };
  contacts: Array<{ id: string; name: string; phoneE164: string }>;
  auditLogs: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAt: string;
    actor: { name: string } | null;
  }>;
}

const SECTOR_OPTIONS = [
  "Klinik & Sağlık",
  "Diş Polikliniği",
  "Güzellik & Estetik",
  "Kuaför & Berber",
  "Danışmanlık & Psikoloji",
  "Veteriner Kliniği",
  "Spor & Pilates Stüdyosu",
  "Teknoloji & Ajans",
  "Teknik Servis & Ev Hizmetleri",
  "Diğer Hizmet İşletmesi",
];

function normalizeSlugInput(value: string): string {
  return value
    .toLowerCase()
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ı/g, "i")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function SettingsPage() {
  const [data, setData] = useState<SettingsData | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sector, setSector] = useState("");
  const [staffTitle, setStaffTitle] = useState("Ekip Üyesi");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [workStartHour, setWorkStartHour] = useState("09:00");
  const [workEndHour, setWorkEndHour] = useState("18:00");
  const [timezone, setTimezone] = useState("Europe/Istanbul");
  const [retentionDays, setRetentionDays] = useState(365);
  const [saving, setSaving] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const feedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showFeedback = useCallback((type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
    feedbackTimerRef.current = setTimeout(() => {
      setFeedback(null);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (feedbackTimerRef.current) clearTimeout(feedbackTimerRef.current);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, []);

  const load = useCallback(async () => {
    const res = await fetch("/api/settings");
    if (res.ok) {
      const d = (await res.json()) as SettingsData;
      setData(d);
      setName(d.tenant.name);
      setSlug(d.tenant.slug ?? "");
      setSector(d.tenant.sector ?? "");
      setStaffTitle(d.tenant.staffTitle || "Ekip Üyesi");
      setPhone(d.tenant.phone ?? "");
      setAddress(d.tenant.address ?? "");
      setWebsite(d.tenant.website ?? "");
      setDescription(d.tenant.description ?? "");
      setWorkStartHour(d.tenant.workStartHour);
      setWorkEndHour(d.tenant.workEndHour);
      if (d.tenant.timezone) setTimezone(d.tenant.timezone);
      setRetentionDays(d.tenant.dataRetentionDays);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      load();
    }, 0);
    return () => clearTimeout(timer);
  }, [load]);

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setJustSaved(false);
    setSaving(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          slug: normalizeSlugInput(slug) || undefined,
          sector: sector.trim() || null,
          staffTitle: staffTitle.trim() || "Ekip Üyesi",
          phone: phone.trim() || null,
          address: address.trim() || null,
          website: website.trim() || null,
          description: description.trim() || null,
          workStartHour,
          workEndHour,
          timezone,
          dataRetentionDays: Number(retentionDays),
        }),
      });
      if (res.ok) {
        setJustSaved(true);
        if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
        savedTimerRef.current = setTimeout(() => setJustSaved(false), 3000);
        showFeedback("success", "İşletme bilgileri ve KVKK ayarları başarıyla kaydedildi.");
        await load();
      } else {
        const json = await res.json().catch(() => null);
        showFeedback("error", json?.error ?? "Ayarlar kaydedilemedi. Lütfen tekrar deneyin.");
      }
    } catch {
      showFeedback("error", "Bağlantı hatası nedeniyle ayarlar kaydedilemedi.");
    } finally {
      setSaving(false);
    }
  }

  const [pendingAnonymize, setPendingAnonymize] = useState<{ id: string; name: string } | null>(null);
  const [anonymizing, setAnonymizing] = useState(false);
  const [downloadingBackup, setDownloadingBackup] = useState<"json" | "csv" | null>(null);

  async function downloadBackup(format: "json" | "csv") {
    setDownloadingBackup(format);
    setFeedback(null);
    try {
      const res = await fetch(`/api/settings/backup?format=${format}`);
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        showFeedback("error", json?.error ?? "Yedek dosyası indirilemedi.");
        return;
      }
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") ?? "";
      const fileMatch = /filename="([^"]+)"/.exec(disposition);
      const filename =
        fileMatch?.[1] ?? `takwimo-yedek-${new Date().toISOString().slice(0, 10)}.${format}`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showFeedback(
        "success",
        format === "json"
          ? "Tam veri yedeği (JSON) indirildi."
          : "Müşteri ve randevu listesi (Excel/CSV) indirildi."
      );
      await load();
    } catch {
      showFeedback("error", "Bağlantı hatası nedeniyle yedek indirilemedi.");
    } finally {
      setDownloadingBackup(null);
    }
  }

  const lastBackupLog = data?.auditLogs.find((l) => l.action === "TENANT_BACKUP_EXPORTED") ?? null;

  async function anonymizeContact(contactId: string) {
    setAnonymizing(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/settings/kvkk-anonymize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contactId }),
      });
      if (res.ok) {
        showFeedback("success", "Müşteri kişisel verileri KVKK kapsamında anonimleştirildi.");
        await load();
      } else {
        const json = await res.json().catch(() => null);
        showFeedback("error", json?.error ?? "Anonimleştirme işlemi tamamlanamadı.");
      }
    } finally {
      setAnonymizing(false);
      setPendingAnonymize(null);
    }
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      <div>
        <h1 className="text-lg sm:text-2xl font-bold text-slate-900">
          <span className="sm:hidden">Ayarlar &amp; KVKK</span>
          <span className="hidden sm:inline">İşletme Bilgileri &amp; KVKK Ayarları</span>
        </h1>
        <p className="hidden sm:block text-sm text-slate-500 mt-0.5">
          İşletme profiliniz, sektörünüz, ekip üyesi unvanı, çalışma saatleri ve KVKK veri güvenliği.
        </p>
      </div>

      {feedback && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 max-w-sm flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold transition-all ${
            feedback.type === "success"
              ? "bg-emerald-900 border-emerald-700 text-white"
              : "bg-rose-900 border-rose-700 text-white"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
          )}
          <span>{feedback.message}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <form
          onSubmit={saveSettings}
          className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 sm:p-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Building2 className="w-5 h-5 text-emerald-600" />
            <h2 className="font-semibold text-slate-900">İşletme Profili & Çalışma Saatleri</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Online Randevu Linki (Slug)
            </label>
            <div className="flex items-center rounded-xl border border-slate-200 overflow-hidden bg-slate-50 focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500">
              <span className="px-3 py-2 text-xs font-mono text-slate-500 border-r border-slate-200 select-none">
                /r/
              </span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={60}
                value={slug}
                onChange={(e) => setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
                onBlur={() => setSlug((prev) => normalizeSlugInput(prev))}
                placeholder="isletme-adiniz"
                className="w-full px-3 py-2 text-sm font-mono bg-white focus:outline-none"
              />
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              WhatsApp ve online randevu mesajlarında müşterilere bu link gönderilir. Sadece küçük harf, rakam ve tire (-) kullanın.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">İşletme Adı</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Sektör</label>
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
              >
                <option value="">Sektör seçin...</option>
                {SECTOR_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ekip Üyesi Unvanı
              </label>
              <input
                type="text"
                value={staffTitle}
                onChange={(e) => setStaffTitle(e.target.value)}
                placeholder="Örn: Ekip Üyesi, Uzman, Danışman, Doktor"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
              <p className="text-[11px] text-slate-400 mt-0.5">
                Sol menüde ekip üyelerinin adının altında görünür.
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                İşletme Telefonu
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+90 5XX XXX XX XX"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              İşletme Adresi
            </label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Mahalle, Cadde, No, İlçe / İl"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Web Sitesi veya Instagram Adresi
            </label>
            <input
              type="text"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://isletmeniz.com veya @instagram"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              İşletme Hakkında (Kısa Açıklama)
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Müşterilerinize işletmenizi kısaca tanıtın..."
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mesai Başlangıç
              </label>
              <input
                type="time"
                value={workStartHour}
                onChange={(e) => setWorkStartHour(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mesai Bitiş</label>
              <input
                type="time"
                value={workEndHour}
                onChange={(e) => setWorkEndHour(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Saat Dilimi (Timezone)
            </label>
            <select
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium"
            >
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              KVKK Veri Saklama Süresi (Gün)
            </label>
            <input
              type="number"
              min={30}
              max={3650}
              value={retentionDays}
              onChange={(e) => setRetentionDays(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className={`inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-white text-sm font-semibold transition-colors disabled:opacity-60 ${
                justSaved
                  ? "bg-emerald-600 hover:bg-emerald-700"
                  : "bg-emerald-700 hover:bg-emerald-800"
              }`}
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : justSaved ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              {saving
                ? "Kaydediliyor..."
                : justSaved
                  ? "Kaydedildi"
                  : "İşletme Bilgilerini Kaydet"}
            </button>

            {justSaved && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-lg">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Değişiklikler kaydedildi
              </span>
            )}
            {feedback?.type === "error" && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-lg">
                <AlertCircle className="w-3.5 h-3.5" />
                {feedback.message}
              </span>
            )}
          </div>
        </form>

        {/* Right Column: KVKK + Branches + Daily Backup */}
        <div className="space-y-4 sm:space-y-6">
          {/* KVKK Anonymization */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 h-fit">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="font-semibold text-slate-900">KVKK Unutulma Hakkı (Anonimleştirme)</h2>
              </div>
              <HelpBubble
                title="Müşteri Bilgilerini Gizleme"
                text="Bir müşteriniz 'telefon numaramı ve adımı sistemden silin' derse, isminin yanındaki Anonimleştir butonuna basın. Adı ve numarası kalıcı olarak gizlenir."
              />
            </div>
            <p className="text-xs text-slate-500">
              Müşteri talebi halinde ad, telefon ve mesaj içerikleri geri döndürülemez biçimde anonimleştirilir.
            </p>
            <CustomScroll variant="light" className="max-h-72">
              <div className="divide-y divide-slate-100 pr-2">
                {data?.contacts.map((c) => (
                  <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-slate-800">{c.name}</p>
                      <p className="text-slate-500">{c.phoneE164}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPendingAnonymize({ id: c.id, name: c.name })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-medium"
                    >
                      <UserX className="w-3.5 h-3.5" />
                      Anonimleştir
                    </button>
                  </div>
                ))}
              </div>
            </CustomScroll>
          </div>

          {/* Multi-Branch Management */}
          <BranchManager />

          {/* Daily Data Backup */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-3.5">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <DatabaseBackup className="w-4 h-4 text-emerald-700" />
                  <span>Günlük Veri Yedekleme</span>
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Müşteri, randevu, hizmet, şube ve paket verilerinizi dilediğiniz an bilgisayarınıza yedekleyin.
                </p>
              </div>
            </div>

            {lastBackupLog && (
              <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 flex items-center justify-between">
                <span>Son yedek alma:</span>
                <span className="font-semibold text-slate-800">
                  {formatDateTR(lastBackupLog.createdAt)} {formatTimeTR(lastBackupLog.createdAt)}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={downloadingBackup !== null}
                onClick={() => downloadBackup("json")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {downloadingBackup === "json" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                {downloadingBackup === "json" ? "Hazırlanıyor..." : "Tam Yedek İndir (JSON)"}
              </button>

              <button
                type="button"
                disabled={downloadingBackup !== null}
                onClick={() => downloadBackup("csv")}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 text-xs font-semibold transition-colors disabled:opacity-60"
              >
                {downloadingBackup === "csv" ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
                )}
                {downloadingBackup === "csv" ? "Hazırlanıyor..." : "Müşteri & Randevu (Excel)"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center gap-2">
          <FileText className="w-4 h-4 text-slate-500" />
          <h2 className="font-semibold text-slate-900">Son Denetim Kayıtları (Audit Log)</h2>
        </div>
        <div className="divide-y divide-slate-100">
          {data?.auditLogs.map((log) => (
            <div key={log.id} className="px-6 py-3 flex items-center justify-between text-xs">
              <div>
                <span className="font-semibold text-slate-800">{log.action}</span>
                <span className="text-slate-500"> • {log.entityType}</span>
                {log.actor && <span className="text-slate-500"> • {log.actor.name}</span>}
              </div>
              <span className="text-slate-400">
                {formatDateTR(log.createdAt)} {formatTimeTR(log.createdAt)}
              </span>
            </div>
          ))}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingAnonymize)}
        title="Müşteri Verilerini Kalıcı Olarak Anonimleştir"
        description={`${pendingAnonymize?.name ?? "Bu müşteri"} adlı kişinin adı, telefon numarası ve tüm mesaj içerikleri KVKK kapsamında geri döndürülemez şekilde anonimleştirilecek. Devam etmek istiyor musunuz?`}
        confirmLabel="Evet, Kalıcı Anonimleştir"
        variant="danger"
        loading={anonymizing}
        onCancel={() => setPendingAnonymize(null)}
        onConfirm={() => {
          if (pendingAnonymize) return anonymizeContact(pendingAnonymize.id);
        }}
      />
    </div>
  );
}
