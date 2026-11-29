import type { Metadata } from "next";
import { Mail, MessageSquare, ShieldCheck, Clock } from "lucide-react";
import { getSession } from "@/lib/session";
import { SiteHeader, SiteFooter } from "@/components/SiteChrome";
import { LandingContactForm } from "@/components/LandingContactForm";

export const metadata: Metadata = {
  title: "İletişim | TAKWİMO",
  description:
    "TAKWİMO WhatsApp Business ve Google Calendar randevu platformu hakkında sorularınız için bizimle iletişime geçin.",
};

export default async function IletisimPage() {
  const session = await getSession();

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-slate-900 flex flex-col">
      <SiteHeader isLoggedIn={Boolean(session)} activePath="/iletisim" />

      <main className="flex-1 py-12 sm:py-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <div className="space-y-3">
              <p className="text-xs font-bold uppercase tracking-widest text-emerald-700">
                İletişim
              </p>
              <h1 className="text-3xl sm:text-4xl font-bold text-slate-950 tracking-tight">
                Ekibimizle doğrudan iletişime geçin
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Paket seçimi, WhatsApp Business API bağlantısı veya işletmenize özel kurulum
                süreçleri hakkında bize yazın; mesajınız doğrudan yönetim ekibimize ulaşsın.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3">
                <Clock className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Hızlı Geri Dönüş</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    İş günlerinde tüm taleplere aynı gün içinde dönüş sağlanır.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3">
                <MessageSquare className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-slate-900">WhatsApp & Kurulum Desteği</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Meta Embedded Signup ve numara taşıma sürecinde adım adım destek.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-slate-900">KVKK Güvencesi</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    İletişim bilgileriniz yalnızca talebinize yanıt vermek amacıyla kullanılır.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-white border border-slate-200 flex items-start gap-3">
                <Mail className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-slate-900">Doğrudan E-posta</p>
                  <p className="text-xs text-slate-600 mt-0.5">bildirim@takwimo.com</p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <LandingContactForm />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
