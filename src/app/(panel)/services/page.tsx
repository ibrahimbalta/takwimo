"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Briefcase,
  Plus,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Sparkles,
  Tag,
  Globe,
  Image as ImageIcon,
  MessageSquare,
  Upload,
  X,
  Pencil,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ConfirmDialog";

interface ServiceItem {
  id: string;
  name: string;
  description: string | null;
  durationMinutes: number;
  isFixedPrice: boolean;
  priceTry: number;
  depositTry: number;
  colorHex: string;
  infoUrl: string | null;
  imageUrl: string | null;
  hasUploadedImage?: boolean;
  imagePreviewUrl?: string | null;
  isActive: boolean;
}

interface WhatsappCatalogState {
  enabled: boolean;
  catalogUrl: string;
  tenantWebsite: string;
  menuImageUrl: string;
  hasUploadedMenuImage: boolean;
  catalogNote: string;
}

const MAX_IMAGE_BYTES = 1_500_000;

export default function ServicesPage() {
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [tenantSlug, setTenantSlug] = useState("");
  const [copied, setCopied] = useState(false);

  // Create / Edit Service Form state
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isFixedPrice, setIsFixedPrice] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [priceTry, setPriceTry] = useState(0);
  const [depositTry, setDepositTry] = useState(0);
  const [serviceInfoUrl, setServiceInfoUrl] = useState("");
  const [serviceImageUrl, setServiceImageUrl] = useState("");
  const [serviceImageData, setServiceImageData] = useState<string | null | undefined>(undefined);
  const [serviceExistingPreview, setServiceExistingPreview] = useState<string | null>(null);
  const serviceFileInputRef = useRef<HTMLInputElement | null>(null);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // General WhatsApp Catalog / Menu Sharing state (only for general menu/catalog queries)
  const [catalogEnabled, setCatalogEnabled] = useState(false);
  const [catalogUrl, setCatalogUrl] = useState("");
  const [tenantWebsite, setTenantWebsite] = useState("");
  const [menuImageUrl, setMenuImageUrl] = useState("");
  const [hasUploadedMenuImage, setHasUploadedMenuImage] = useState(false);
  const [uploadedImageData, setUploadedImageData] = useState<string | null | undefined>(undefined);
  const [catalogNote, setCatalogNote] = useState("");
  const [savingCatalog, setSavingCatalog] = useState(false);
  const [imageBust, setImageBust] = useState(0);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  function applyCatalogPayload(cat?: WhatsappCatalogState) {
    if (!cat) return;
    setCatalogEnabled(Boolean(cat.enabled));
    setCatalogUrl(cat.catalogUrl ?? "");
    setTenantWebsite(cat.tenantWebsite ?? "");
    setMenuImageUrl(cat.menuImageUrl ?? "");
    setHasUploadedMenuImage(Boolean(cat.hasUploadedMenuImage));
    setUploadedImageData(undefined);
    setCatalogNote(cat.catalogNote ?? "");
  }

  function resetServiceForm() {
    setEditingServiceId(null);
    setName("");
    setDescription("");
    setIsFixedPrice(false);
    setDurationMinutes(30);
    setPriceTry(0);
    setDepositTry(0);
    setServiceInfoUrl("");
    setServiceImageUrl("");
    setServiceImageData(undefined);
    setServiceExistingPreview(null);
  }

  function startEditingService(s: ServiceItem) {
    setErrorMsg(null);
    setFeedback(null);
    setEditingServiceId(s.id);
    setName(s.name);
    setDescription(s.description ?? "");
    setIsFixedPrice(Boolean(s.isFixedPrice));
    setDurationMinutes(s.durationMinutes || 30);
    setPriceTry(s.priceTry);
    setDepositTry(s.depositTry);
    setServiceInfoUrl(s.infoUrl ?? "");
    setServiceImageUrl(s.imageUrl ?? "");
    setServiceImageData(undefined);
    setServiceExistingPreview(s.imagePreviewUrl ?? null);
  }

  async function reload() {
    const res = await fetch("/api/services");
    if (res.ok) {
      const json = await res.json();
      setServices(json.services ?? []);
      setTenantSlug(json.tenantSlug ?? "");
      applyCatalogPayload(json.whatsappCatalog);
    }
  }

  useEffect(() => {
    let active = true;
    fetch("/api/services")
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!active || !json) return;
        setServices(json.services ?? []);
        setTenantSlug(json.tenantSlug ?? "");
        applyCatalogPayload(json.whatsappCatalog);
      });
    return () => {
      active = false;
    };
  }, []);

  function readValidatedImage(
    file: File | undefined,
    onSuccess: (dataUrl: string) => void
  ) {
    setErrorMsg(null);
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrorMsg("Lütfen PNG, JPG veya WEBP formatında bir görsel seçin.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setErrorMsg("Görsel boyutu en fazla 1.5 MB olabilir.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onSuccess(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const payload: Record<string, unknown> = {
        name,
        description: description.trim() || (editingServiceId ? null : undefined),
        isFixedPrice,
        durationMinutes: isFixedPrice ? 30 : Number(durationMinutes),
        priceTry: Number(priceTry),
        depositTry: Number(depositTry),
        infoUrl: serviceInfoUrl.trim() || null,
        imageUrl: serviceImageUrl.trim() || null,
      };
      if (serviceImageData !== undefined) {
        payload.imageData = serviceImageData;
      }

      const url = editingServiceId ? `/api/services/${editingServiceId}` : "/api/services";
      const method = editingServiceId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        const wasEditing = Boolean(editingServiceId);
        resetServiceForm();
        setImageBust((prev) => prev + 1);
        setFeedback(
          wasEditing
            ? "Hizmet bilgileri ve WhatsApp medya ayarları güncellendi."
            : "Hizmet kataloğa eklendi ve online randevu sayfanızda yayınlandı."
        );
        await reload();
      } else {
        const err = await res.json().catch(() => null);
        setErrorMsg(err?.error ?? "Hizmet kaydedilemedi.");
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveCatalog(e: React.FormEvent) {
    e.preventDefault();
    setSavingCatalog(true);
    setFeedback(null);
    setErrorMsg(null);
    try {
      const payload: Record<string, unknown> = {
        whatsappCatalogEnabled: catalogEnabled,
        whatsappCatalogUrl: catalogUrl.trim() || null,
        whatsappMenuImageUrl: menuImageUrl.trim() || null,
        whatsappCatalogNote: catalogNote.trim() || null,
      };
      if (uploadedImageData !== undefined) {
        payload.whatsappMenuImageData = uploadedImageData;
      }

      const res = await fetch("/api/services", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        applyCatalogPayload(json.whatsappCatalog);
        setImageBust((prev) => prev + 1);
        setFeedback("Genel WhatsApp menü/katalog ayarları kaydedildi.");
      } else {
        const err = await res.json().catch(() => null);
        setErrorMsg(err?.error ?? "Ayarlar kaydedilemedi.");
      }
    } finally {
      setSavingCatalog(false);
    }
  }

  const [pendingDelete, setPendingDelete] = useState<ServiceItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function executeDelete(id: string) {
    setDeleting(true);
    try {
      await fetch(`/api/services/${id}`, { method: "DELETE" });
      if (editingServiceId === id) {
        resetServiceForm();
      }
      await reload();
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  const bookingUrl =
    typeof window !== "undefined" && tenantSlug
      ? `${window.location.origin}/r/${tenantSlug}`
      : tenantSlug
      ? `/r/${tenantSlug}`
      : "";

  const servicePreviewSrc =
    serviceImageData && serviceImageData !== null
      ? serviceImageData
      : serviceImageUrl.trim()
      ? serviceImageUrl.trim()
      : serviceImageData === null
      ? null
      : serviceExistingPreview
      ? `${serviceExistingPreview}${serviceExistingPreview.includes("?") ? "&" : "?"}v=${imageBust}`
      : null;

  const previewImageSrc =
    uploadedImageData && uploadedImageData !== null
      ? uploadedImageData
      : menuImageUrl.trim()
      ? menuImageUrl.trim()
      : hasUploadedMenuImage && tenantSlug
      ? `/api/public/menu-image/${tenantSlug}?v=${imageBust}`
      : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hizmet Kataloğu & Online Randevu Linki</h1>
        <p className="hidden sm:block text-sm text-slate-500 mt-0.5">
          Süreli veya sabit fiyatlı hizmetlerinizi tanımlayın; her hizmete özel web sitesi linki ve
          görsel ekleyerek WhatsApp&apos;tan sorulan hizmete özel yanıt verilmesini sağlayın.
        </p>
      </div>

      {/* Shareable Online Booking Link Card */}
      {bookingUrl && (
        <div className="bg-[#0B2E26] text-white rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-sm">
          <div className="space-y-1 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-emerald-300">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              7/24 Online Randevu Linkiniz
            </span>
            <p className="text-xs sm:text-sm font-mono text-emerald-50/90 truncate">{bookingUrl}</p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                navigator.clipboard.writeText(bookingUrl).catch(() => {});
                setCopied(true);
                setTimeout(() => setCopied(false), 1800);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#06B26B] hover:bg-emerald-500 text-xs font-bold whitespace-nowrap transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Kopyalandı" : "Linki Kopyala"}
            </button>
            <a
              href={bookingUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold whitespace-nowrap transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Önizle
            </a>
          </div>
        </div>
      )}

      {feedback && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold">
          {feedback}
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create / Edit Service Form */}
        <form
          onSubmit={handleSaveService}
          className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 h-fit"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {editingServiceId ? (
                <Pencil className="w-4 h-4 text-emerald-600" />
              ) : (
                <Plus className="w-4 h-4 text-emerald-600" />
              )}
              <h2 className="text-sm font-bold text-slate-900">
                {editingServiceId ? "Hizmeti Düzenle" : "Yeni Hizmet Ekle"}
              </h2>
            </div>
            {editingServiceId && (
              <button
                type="button"
                onClick={resetServiceForm}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800"
              >
                Vazgeç
              </button>
            )}
          </div>

          {/* Pricing / Duration Type Toggle */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Hizmet Türü</label>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setIsFixedPrice(false)}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                  !isFixedPrice
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Clock className="w-3.5 h-3.5 text-emerald-600" />
                Süreli Hizmet
              </button>
              <button
                type="button"
                onClick={() => setIsFixedPrice(true)}
                className={`inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-all ${
                  isFixedPrice
                    ? "bg-white text-slate-900 shadow-sm"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                <Tag className="w-3.5 h-3.5 text-emerald-600" />
                Sabit Fiyatlı
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hizmet Adı</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                isFixedPrice
                  ? "Örn: Bilgisayar Formatı / Ekran Değişimi"
                  : "Örn: Diş Taşı Temizliği / Cilt Bakımı"
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Açıklama <span className="text-slate-400 font-normal">(Opsiyonel)</span>
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Örn: Sürücü kurulumu ve yedekleme dahil"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
            />
          </div>

          <div className={`grid gap-2.5 ${isFixedPrice ? "grid-cols-2" : "grid-cols-3"}`}>
            {!isFixedPrice && (
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Süre (dk)
                </label>
                <select
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(Number(e.target.value))}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs bg-white"
                >
                  {[15, 30, 45, 60, 90, 120].map((d) => (
                    <option key={d} value={d}>
                      {d} dk
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                {isFixedPrice ? "Sabit Fiyat (₺)" : "Fiyat (₺)"}
              </label>
              <input
                type="number"
                min={0}
                value={priceTry}
                onChange={(e) => setPriceTry(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Kapora (₺)
              </label>
              <input
                type="number"
                min={0}
                value={depositTry}
                onChange={(e) => setDepositTry(Number(e.target.value))}
                className="w-full px-2.5 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          {/* Per-service WhatsApp Info URL & Image */}
          <div className="pt-2 border-t border-slate-100 space-y-3">
            <p className="text-[11px] font-semibold text-slate-500">
              Bu Hizmete Özel WhatsApp Yanıtı (Opsiyonel)
            </p>
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                Hizmet Bilgi / Web Sitesi Linki
              </label>
              <input
                type="url"
                value={serviceInfoUrl}
                onChange={(e) => setServiceInfoUrl(e.target.value)}
                placeholder="https://isletmeniz.com/notebook-tamiri"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                Hizmet Görseli / Menü
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={serviceImageUrl}
                  onChange={(e) => {
                    setServiceImageUrl(e.target.value);
                    if (e.target.value.trim()) {
                      setServiceImageData(null);
                    }
                  }}
                  placeholder="https://.../gorsel.jpg veya yükle"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  ref={serviceFileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    readValidatedImage(e.target.files?.[0], (dataUrl) => {
                      setServiceImageData(dataUrl);
                      setServiceImageUrl("");
                    })
                  }
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => serviceFileInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Yükle
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Müşteri WhatsApp&apos;tan sadece bu hizmeti sorduğunda bu link ve görsel gönderilir.
              </p>

              {servicePreviewSrc && (
                <div className="relative inline-flex items-center gap-2.5 mt-2 p-2 rounded-xl border border-slate-200 bg-slate-50">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={servicePreviewSrc}
                    alt="Hizmet görseli"
                    className="w-12 h-12 rounded-lg object-cover border border-slate-200 bg-white"
                  />
                  <span className="text-[11px] font-semibold text-slate-700 pr-5">
                    Görsel hazır
                  </span>
                  <button
                    type="button"
                    aria-label="Hizmet görselini kaldır"
                    onClick={() => {
                      setServiceImageUrl("");
                      setServiceImageData(null);
                      setServiceExistingPreview(null);
                    }}
                    className="absolute top-1 right-1 p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
          >
            {saving
              ? "Kaydediliyor..."
              : editingServiceId
              ? "Değişiklikleri Kaydet"
              : "Hizmeti Kaydet"}
          </button>
        </form>

        {/* Service List */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 h-fit">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">
              Kayıtlı Hizmetler ({services.length})
            </h2>
          </div>

          {services.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Henüz hizmet eklenmedi. Soldan süreli veya sabit fiyatlı ilk hizmetinizi ekleyin.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {services.map((s) => (
                <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {s.imagePreviewUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={`${s.imagePreviewUrl}${s.imagePreviewUrl.includes("?") ? "&" : "?"}v=${imageBust}`}
                        alt={s.name}
                        className="w-10 h-10 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{s.name}</p>
                      {s.description && (
                        <p className="text-xs text-slate-500 mt-0.5 truncate">{s.description}</p>
                      )}
                      <p className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-1">
                        {s.isFixedPrice ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                            <Tag className="w-3 h-3" />
                            Sabit Fiyat
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5 text-emerald-600" />
                            {s.durationMinutes} dk
                          </span>
                        )}
                        <span>·</span>
                        <span className="font-semibold text-slate-700">
                          {s.priceTry > 0
                            ? `₺${s.priceTry.toLocaleString("tr-TR")}`
                            : "Ücretsiz / Belirtilmedi"}
                        </span>
                        {s.depositTry > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 text-[10px] font-bold">
                            ₺{s.depositTry} Kapora
                          </span>
                        )}
                        {s.infoUrl && (
                          <a
                            href={s.infoUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 hover:bg-slate-200 text-[10px] font-semibold"
                          >
                            <Globe className="w-3 h-3 text-emerald-600" />
                            Web Linki
                          </a>
                        )}
                        {s.imagePreviewUrl && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            <ImageIcon className="w-3 h-3 text-emerald-600" />
                            Görsel
                          </span>
                        )}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      aria-label={`${s.name} hizmetini düzenle`}
                      onClick={() => startEditingService(s)}
                      className="p-2 rounded-lg text-slate-400 hover:text-emerald-700 hover:bg-emerald-50"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`${s.name} hizmetini sil`}
                      onClick={() => setPendingDelete(s)}
                      className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Optional General WhatsApp Menu / Catalog Sharing (only sent when customer asks generally for menu/catalog) */}
      <form
        onSubmit={handleSaveCatalog}
        className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-700 shrink-0">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                WhatsApp Genel Menü / Katalog Paylaşımı (İsteğe Bağlı)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Müşteri belirli bir hizmet yerine genel menü, katalog veya tüm ürün/hizmetleri
                sorduğunda gönderilir (her mesajda gönderilmez).
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer shrink-0 select-none">
            <input
              type="checkbox"
              checked={catalogEnabled}
              onChange={(e) => setCatalogEnabled(e.target.checked)}
              className="sr-only peer"
            />
            <div className="w-10 h-5 bg-slate-200 peer-checked:bg-emerald-600 rounded-full relative transition-colors after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:w-4 after:h-4 after:bg-white after:rounded-full after:transition-transform peer-checked:after:translate-x-5" />
            <span className="text-xs font-bold text-slate-700">
              {catalogEnabled ? "Aktif" : "Pasif"}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <Globe className="w-3.5 h-3.5 text-emerald-600" />
                Genel Katalog / Web Sitesi Linki
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={catalogUrl}
                  onChange={(e) => setCatalogUrl(e.target.value)}
                  placeholder={tenantWebsite || "https://isletmeniz.com/hizmetler"}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                {tenantWebsite && !catalogUrl && (
                  <button
                    type="button"
                    onClick={() => setCatalogUrl(tenantWebsite)}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap"
                  >
                    Siteyi Kullan
                  </button>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Boş bırakılırsa İşletme Ayarları&apos;ndaki web siteniz (varsa) kullanılır.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Genel Bilgilendirme Notu <span className="text-slate-400 font-normal">(Opsiyonel)</span>
              </label>
              <textarea
                rows={3}
                value={catalogNote}
                onChange={(e) => setCatalogNote(e.target.value)}
                placeholder="Örn: Tüm bilgisayar bakım işlemlerimiz 6 ay garantilidir. Güncel menü ve kampanyalarımız için görseli inceleyebilirsiniz."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
              />
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-1">
                <ImageIcon className="w-3.5 h-3.5 text-emerald-600" />
                Genel Menü / Fiyat Listesi Görseli
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="url"
                  value={menuImageUrl}
                  onChange={(e) => {
                    setMenuImageUrl(e.target.value);
                    if (e.target.value.trim()) {
                      setUploadedImageData(null);
                      setHasUploadedMenuImage(false);
                    }
                  }}
                  placeholder="https://.../menu.jpg veya sağdan görsel yükleyin"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) =>
                    readValidatedImage(e.target.files?.[0], (dataUrl) => {
                      setUploadedImageData(dataUrl);
                      setMenuImageUrl("");
                      setHasUploadedMenuImage(true);
                    })
                  }
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 whitespace-nowrap"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Görsel Yükle
                </button>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                PNG, JPG veya WEBP (en fazla 1.5 MB) yükleyebilir ya da doğrudan görsel linki
                girebilirsiniz.
              </p>
            </div>

            {previewImageSrc && (
              <div className="relative inline-flex items-center gap-3 p-2.5 rounded-xl border border-slate-200 bg-slate-50">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={previewImageSrc}
                  alt="Menü / Katalog Önizleme"
                  className="w-16 h-16 rounded-lg object-cover border border-slate-200 bg-white"
                />
                <div className="text-xs text-slate-600 pr-6">
                  <p className="font-semibold text-slate-800">Genel Menü Görseli Hazır</p>
                  <p className="text-[11px] text-slate-500">
                    Sadece genel menü/katalog sorulduğunda gönderilir.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Görseli kaldır"
                  onClick={() => {
                    setMenuImageUrl("");
                    setUploadedImageData(null);
                    setHasUploadedMenuImage(false);
                  }}
                  className="absolute top-1.5 right-1.5 p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={savingCatalog}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold disabled:opacity-60"
          >
            {savingCatalog ? "Kaydediliyor..." : "Genel Menü Ayarlarını Kaydet"}
          </button>
        </div>
      </form>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Hizmeti Sil"
        description={`"${pendingDelete?.name ?? "Bu hizmet"}" hizmet kataloğunuzdan ve online randevu sayfanızdan kalıcı olarak silinecektir.`}
        confirmLabel="Evet, Hizmeti Sil"
        variant="danger"
        loading={deleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => {
          if (pendingDelete) return executeDelete(pendingDelete.id);
        }}
      />
    </div>
  );
}
