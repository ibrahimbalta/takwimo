export type Locale = "tr" | "en";

export const LOCALE_COOKIE_NAME = "takvimo_locale";

export function normalizeLocale(val?: string | null): Locale {
  return val === "en" ? "en" : "tr";
}

export function getClientLocale(): Locale {
  if (typeof document === "undefined") return "tr";
  const match = document.cookie.match(new RegExp(`(?:^|; )${LOCALE_COOKIE_NAME}=([^;]*)`));
  return normalizeLocale(match ? decodeURIComponent(match[1]) : null);
}

export function setClientLocale(locale: Locale): void {
  if (typeof document === "undefined") return;
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
  window.dispatchEvent(new CustomEvent("takvimo-locale-change", { detail: locale }));
}

export const DICT = {
  tr: {
    nav: {
      demo: "Canlı Demo",
      howItWorks: "Nasıl Çalışır?",
      references: "Referanslar",
      pricing: "Fiyatlandırma",
      contact: "İletişim",
      login: "Giriş Yap",
      startFree: "Ücretsiz Başla",
      goToPanel: "Panele Git",
    },
    footer: {
      tagline: "· WhatsApp Business & Google Calendar Koordinasyon Platformu",
      howItWorks: "Nasıl Çalışır?",
      references: "Referanslar",
      contact: "İletişim",
      privacy: "Gizlilik Politikası",
      terms: "Kullanım Koşulları",
      kvkk: "KVKK / GDPR",
      rights: "Tüm hakları saklıdır.",
    },
    home: {
      pricingEyebrow: "Fiyatlandırma",
      pricingTitle: "Basit, Şeffaf Fiyatlandırma",
      pricingSubtitle:
        "Ücretsiz Başlangıç paketi ile risk almadan başlayın; ekibiniz büyüdükçe tek tıkla yükseltin.",
      contactEyebrow: "İletişim Kutusu",
      contactTitle: "Sorularınız mı var? Bize yazın",
      contactSubtitle:
        "Demo talebi, paket seçimi veya WhatsApp Business kurulumu hakkında merak ettiklerinizi gönderin; mesajınız doğrudan yönetim ekibimize ulaşsın.",
      contactLink: "Detaylı İletişim Sayfasını Aç",
      ctaTitle: "Tek gelen kutusu. Tek takvim. Tek ekip.",
      ctaSubtitle:
        "Ücretsiz hesabınızı şimdi açın; WhatsApp Gelen Kutusu, Google Calendar ve 7/24 online randevu sayfanızı dakikalar içinde canlıya alın.",
      ctaButton: "Hemen Ücretsiz Başla",
      ctaPanelButton: "Panele Git",
    },
    contact: {
      eyebrow: "İletişim",
      pageTitle: "Ekibimizle doğrudan iletişime geçin",
      pageSubtitle:
        "Paket seçimi, WhatsApp Business API bağlantısı veya işletmenize özel kurulum süreçleri hakkında bize yazın; mesajınız doğrudan yönetim ekibimize ulaşsın.",
      fastReplyTitle: "Hızlı Geri Dönüş",
      fastReplyDesc: "İş günlerinde tüm taleplere aynı gün içinde dönüş sağlanır.",
      waSupportTitle: "WhatsApp & Kurulum Desteği",
      waSupportDesc: "Meta Embedded Signup ve numara taşıma sürecinde adım adım destek.",
      kvkkTitle: "KVKK & GDPR Güvencesi",
      kvkkDesc: "İletişim bilgileriniz yalnızca talebinize yanıt vermek amacıyla kullanılır.",
      directMailTitle: "Doğrudan E-posta",
      nameLabel: "Ad Soyad *",
      namePlaceholder: "Örn: Ahmet Yılmaz",
      emailLabel: "E-posta Adresi *",
      emailPlaceholder: "ornek@isletmeniz.com",
      phoneLabel: "Telefon / WhatsApp",
      phonePlaceholder: "+90 5XX XXX XX XX",
      businessLabel: "İşletme / Klinik Adı",
      businessPlaceholder: "Örn: Nova Estetik",
      subjectLabel: "Konu",
      subjects: [
        "Demo & Kurulum Talebi",
        "Paket & Fiyatlandırma Sorusu",
        "WhatsApp Business API Desteği",
        "Teknik Destek",
        "Diğer",
      ],
      messageLabel: "Mesajınız *",
      messagePlaceholder: "İşletmeniz, ekip sayınız veya merak ettikleriniz hakkında kısaca bilgi verin...",
      submit: "Mesajı Gönder",
      submitting: "Gönderiliyor...",
      successFallback: "Mesajınız iletildi! En kısa sürede dönüş yapacağız.",
      errorFallback: "Mesaj gönderilirken bir hata oluştu.",
      networkError: "Bağlantı hatası: Mesajınız gönderilemedi.",
    },
    login: {
      tabLogin: "Giriş Yap",
      tabRegister: "Ücretsiz Hesap Aç",
      businessName: "İşletme Adı",
      fullName: "Ad Soyad",
      email: "E-posta Adresi",
      password: "Şifre",
      submitLogin: "Panele Giriş Yap",
      submitRegister: "Ücretsiz İşletme Hesabı Oluştur",
      loading: "İşleniyor...",
      backHome: "Ana Sayfaya Dön",
      demoBtn: "Demo Hesabı Doldur",
      forgotPw: "Şifremi Unuttum",
    },
    booking: {
      titleSuffix: "Online Randevu",
      stepService: "1. Hizmet Seçin",
      stepMember: "2. Uzman / Personel Seçin",
      stepDateTime: "3. Tarih ve Saat Seçin",
      stepInfo: "4. İletişim Bilgileriniz",
      nameLabel: "Ad Soyad *",
      phoneLabel: "WhatsApp / Telefon (Ülke kodu ile) *",
      phoneHint: "Örn: +90 532 123 45 67 veya +1 555 123 4567",
      notesLabel: "Notunuz (İsteğe bağlı)",
      kvkkLabel: "KVKK / GDPR aydınlatma metnini okudum ve randevu bilgilendirmesini onaylıyorum.",
      submitBtn: "Randevuyu Onayla",
      submittingBtn: "Oluşturuluyor...",
      successTitle: "Randevunuz Oluşturuldu!",
      noSlots: "Bu tarihte uygun saat bulunmuyor.",
    },
  },
  en: {
    nav: {
      demo: "Live Demo",
      howItWorks: "How It Works",
      references: "Case Studies",
      pricing: "Pricing",
      contact: "Contact",
      login: "Sign In",
      startFree: "Start Free",
      goToPanel: "Go to Dashboard",
    },
    footer: {
      tagline: "· WhatsApp Business & Google Calendar Coordination Platform",
      howItWorks: "How It Works",
      references: "Case Studies",
      contact: "Contact",
      privacy: "Privacy Policy",
      terms: "Terms of Service",
      kvkk: "GDPR / Privacy",
      rights: "All rights reserved.",
    },
    home: {
      pricingEyebrow: "Pricing",
      pricingTitle: "Simple, Transparent Pricing",
      pricingSubtitle:
        "Start risk-free with the Free Starter plan; upgrade in one click as your team grows.",
      contactEyebrow: "Contact Box",
      contactTitle: "Have questions? Write to us",
      contactSubtitle:
        "Ask about a live demo, plan selection, or WhatsApp Business API onboarding — your message goes straight to our team.",
      contactLink: "Open Full Contact Page",
      ctaTitle: "One inbox. One calendar. One team.",
      ctaSubtitle:
        "Open your free account now and launch your WhatsApp Inbox, Google Calendar sync, and 24/7 online booking page in minutes.",
      ctaButton: "Start Free Now",
      ctaPanelButton: "Go to Dashboard",
    },
    contact: {
      eyebrow: "Contact",
      pageTitle: "Get in touch with our team",
      pageSubtitle:
        "Write to us about plan options, WhatsApp Business API connection, or custom onboarding for your business.",
      fastReplyTitle: "Fast Response",
      fastReplyDesc: "All inquiries receive a reply within the same business day.",
      waSupportTitle: "WhatsApp & Onboarding Support",
      waSupportDesc: "Step-by-step guidance for Meta Embedded Signup and number migration.",
      kvkkTitle: "GDPR & Privacy Protected",
      kvkkDesc: "Your contact details are used solely to respond to your inquiry.",
      directMailTitle: "Direct Email",
      nameLabel: "Full Name *",
      namePlaceholder: "e.g. Alex Morgan",
      emailLabel: "Email Address *",
      emailPlaceholder: "you@company.com",
      phoneLabel: "Phone / WhatsApp",
      phonePlaceholder: "+1 555 123 4567",
      businessLabel: "Business / Clinic Name",
      businessPlaceholder: "e.g. Nova Aesthetics",
      subjectLabel: "Subject",
      subjects: [
        "Demo & Onboarding Request",
        "Plans & Pricing Question",
        "WhatsApp Business API Support",
        "Technical Support",
        "Other",
      ],
      messageLabel: "Your Message *",
      messagePlaceholder: "Tell us briefly about your business, team size, or questions...",
      submit: "Send Message",
      submitting: "Sending...",
      successFallback: "Your message has been received! We will get back to you shortly.",
      errorFallback: "Could not send message.",
      networkError: "Connection error: Could not send your message.",
    },
    login: {
      tabLogin: "Sign In",
      tabRegister: "Create Free Account",
      businessName: "Business Name",
      fullName: "Full Name",
      email: "Email Address",
      password: "Password",
      submitLogin: "Sign In to Dashboard",
      submitRegister: "Create Free Business Account",
      loading: "Processing...",
      backHome: "Back to Home",
      demoBtn: "Fill Demo Account",
      forgotPw: "Forgot Password",
    },
    booking: {
      titleSuffix: "Online Booking",
      stepService: "1. Select a Service",
      stepMember: "2. Select a Specialist",
      stepDateTime: "3. Choose Date & Time",
      stepInfo: "4. Your Contact Details",
      nameLabel: "Full Name *",
      phoneLabel: "WhatsApp / Phone (with country code) *",
      phoneHint: "e.g. +1 555 123 4567 or +44 7700 900077",
      notesLabel: "Notes (Optional)",
      kvkkLabel: "I have read the privacy notice and consent to appointment notifications.",
      submitBtn: "Confirm Appointment",
      submittingBtn: "Booking...",
      successTitle: "Appointment Confirmed!",
      noSlots: "No available time slots on this date.",
    },
  },
} as const;
