import { prisma } from "@/lib/prisma";

export interface CmsReferenceItem {
  id: string;
  business: string;
  sector: string;
  person: string;
  role: string;
  metric: string;
  quote: string;
}

export interface CmsFeatureItem {
  id: string;
  badge: string;
  title: string;
  description: string;
}

export interface CmsHowItWorksStep {
  id: string;
  stepNumber: string;
  badge: string;
  title: string;
  description: string;
  bullets: string[];
  imageUrl: string;
}

export interface CmsContent {
  referencesTitle: string;
  referencesSubtitle: string;
  referenceBrands: string[];
  references: CmsReferenceItem[];
  howItWorksTitle: string;
  howItWorksSubtitle: string;
  howItWorksSteps: CmsHowItWorksStep[];
  advancedFeatures: CmsFeatureItem[];
}

export const DEFAULT_CMS_CONTENT: CmsContent = {
  referencesTitle: "Randevu trafiğini TAKWİMO ile düzene sokan işletmeler",
  referencesSubtitle:
    "Kliniklerden güzellik merkezlerine, danışmanlık ofislerinden kurumsal ekiplere kadar her gün yüzlerce randevu TAKWİMO ile çakışmasız yönetiliyor.",
  referenceBrands: [
    "Klinik Nova Estetik",
    "Aura Diş Polikliniği",
    "Go2Tek",
    "Denge Fizyoterapi",
    "PatiVet Veteriner",
    "Lumina Güzellik",
  ],
  references: [
    {
      id: "ref-1",
      business: "Klinik Nova Estetik",
      sector: "Estetik & Dermatoloji · İstanbul",
      person: "Dr. Elif Yılmaz",
      role: "Kurucu Hekim",
      metric: "%68 Daha Az Gelmeme",
      quote:
        "Resepsiyonumuz artık uzmanları arayıp 'saat 3 boş mu?' diye sormuyor. WhatsApp'tan gelen mesajı 3 saniyede Google Takvime işliyoruz, 24 saat önce giden otomatik hatırlatma sayesinde boş kalan koltuğumuz neredeyse sıfırlandı.",
    },
    {
      id: "ref-2",
      business: "Aura Diş Polikliniği",
      sector: "Ağız ve Diş Sağlığı · Ankara",
      person: "Dt. Ahmet Şahin",
      role: "Klinik Yöneticisi",
      metric: "4.9★ Google Puanı",
      quote:
        "5 hekimimizin Google Takvimini tek ekranda yan yana yönetiyoruz. Randevudan 2 saat sonra otomatik giden Google Yorum mesajı ile 2 ayda 90'dan fazla yeni 5 yıldızlı yorum aldık.",
    },
    {
      id: "ref-3",
      business: "Go2Tek Danışmanlık & Teknoloji",
      sector: "Kurumsal Randevu & Hizmet · İzmir",
      person: "İbrahim Balta",
      role: "İşletme Sahibi",
      metric: "Günde 2 Saat Tasarruf",
      quote:
        "Her ekip üyesi sadece kendisine atanan müşterileri görüyor, kişisel telefonlarda dağınık sohbet kalmadı. Online randevu linkimizi Instagram biyografimize koyduğumuzdan beri gece bile onaylı randevu düşüyor.",
    },
  ],
  howItWorksTitle: "WhatsApp'tan gelen mesaj, 3 saniyede Google Takvim randevusuna dönüşür.",
  howItWorksSubtitle:
    "Karmaşık CRM menüleri olmadan; ekibinizin zaten kullandığı WhatsApp Business ve Google Calendar'ı tek kusursuz akışta birleştiriyoruz.",
  howItWorksSteps: [
    {
      id: "step-1",
      stepNumber: "01",
      badge: "Tek Numara, Tek Ekip",
      title: "Resepsiyon ve uzmanlarınız birbirine sormadan senkron çalışır.",
      description:
        "Müşterileriniz işletmenizin tek WhatsApp numarasına yazar. Yönetici konuşmayı ilgili ekip üyesine atar; Google Takvimdeki yeşil boş saatleri görerek tek tıkla randevuyu oluşturur.",
      bullets: [
        "Telefon elden ele dolaşmaz; tüm ekip kendi bilgisayarından görür.",
        "Uzmanın Google Takvimi doluysa o saat kırmızı görünür, çakışma olmaz.",
        "Ekip üyeleri yalnızca kendilerine atanan müşteri sohbetlerini görür.",
      ],
      imageUrl: "/images/clinic-reception.jpg",
    },
    {
      id: "step-2",
      stepNumber: "02",
      badge: "Otomatik Onay & Mobil Deneyim",
      title: "Müşteriniz onayını anında alır, siz telefonunuzdan yönetirsiniz.",
      description:
        "Randevu oluşturduğunuz anda müşterinizin WhatsApp'ına şık bir onay mesajı gider. Randevudan 24 saat ve 2 saat önce otomatik hatırlatma gönderilir; gelmeme ve son dakika unutmaları ortadan kalkar.",
      bullets: [
        "Onay, 24s / 2s hatırlatma, erteleme ve iptal mesajları tam otomatik.",
        "Sürükle-bırak saat değişikliği Google Calendar'a anında işlenir.",
        "Resmî Meta API, 256-bit şifreleme ve dijital KVKK onam formu dahil.",
      ],
      imageUrl: "/images/mobile-whatsapp.jpg",
    },
  ],
  advancedFeatures: [
    {
      id: "feat-1",
      badge: "Yapay Zekâ",
      title: "7/24 AI WhatsApp Resepsiyonisti",
      description:
        "Mesai dışında veya 7/24 aktif yapay zekâ asistanı, müşterilerinize gerçek Google Takvim boş saatlerini sunar ve online randevu linkinizi iletir.",
    },
    {
      id: "feat-2",
      badge: "Sesli Mesaj",
      title: "Sesli Mesajları Otomatik Yazıya Çevirme",
      description:
        "Müşterilerinizin WhatsApp'tan gönderdiği sesli notlar yapay zekâ ile saniyeler içinde Türkçe metne çevrilip sohbet ekranında görünür.",
    },
    {
      id: "feat-3",
      badge: "Online Randevu",
      title: "İşletmenize Özel 7/24 Randevu Sayfası",
      description:
        "Instagram biyografinize ve Google Haritalar'a ekleyebileceğiniz /r/isletmeniz linkiyle müşteriler hizmet, uzman ve boş saati kendi seçer.",
    },
    {
      id: "feat-4",
      badge: "Takvim",
      title: "Çoklu Uzman Sürükle-Bırak Takvim",
      description:
        "Tüm uzmanları yan yana sütunlarda görün; randevuyu fareyle sürükleyip başka saate bıraktığınızda Google Takvim ve WhatsApp otomatik güncellenir.",
    },
    {
      id: "feat-5",
      badge: "Büyüme",
      title: "Otomatik 5 Yıldız Google Yorum Motoru",
      description:
        "Randevu bittikten 2 saat sonra müşteriye WhatsApp'tan otomatik Google Haritalar yorum linki gider; pasif müşterilere tekrar ziyaret hatırlatması yapılır.",
    },
    {
      id: "feat-6",
      badge: "KVKK",
      title: "WhatsApp'tan Dijital KVKK Onam İmzalama",
      description:
        "Müşteri kartından tek tıkla gönderilen linkle müşteriniz telefonundan parmağıyla KVKK onam formunu imzalar; belge PDF olarak dosyasına kaydolur.",
    },
    {
      id: "feat-7",
      badge: "Gelir Koruması",
      title: "Akıllı Bekleme Listesi & İnteraktif Butonlar",
      description:
        "İptal olan randevuda boşalan saat bekleme listesindeki sıradaki müşteriye otomatik WhatsApp'tan teklif edilir; boş koltuk kalmaz.",
    },
    {
      id: "feat-8",
      badge: "Mini CRM",
      title: "Müşteri Kartları, Excel Aktarım & Mobil PWA",
      description:
        "Uzman notları, VIP etiketleri, Excel/CSV ile toplu müşteri aktarımı, Instagram DM desteği ve telefona kurulabilen PWA mobil deneyim tek yerde.",
    },
    {
      id: "feat-9",
      badge: "Finans & Kasa",
      title: "Kasa, Ciro & Otomatik Personel Primleri",
      description:
        "Tamamlanan randevu gelirlerini, kaporaları ve her personelin kendi komisyon oranına göre hakediş primlerini tek ekrandan takip edin.",
    },
    {
      id: "feat-10",
      badge: "Paket Takibi",
      title: "Müşteri Seans & Paket Yönetimi",
      description:
        "10 seanslık bakım veya tedavi paketleri satın; randevu tamamlandığında kalan seans sayısı müşterinin paketinden otomatik düşsün.",
    },
    {
      id: "feat-11",
      badge: "Ön Ödeme",
      title: "Randevuda Kapora & Yıllık Abonelik",
      description:
        "Online randevu sırasında Stripe ile kapora tahsil ederek gelmeme oranını sıfırlayın; aylık veya %25 indirimli yıllık aboneliklerle esnek büyüyün.",
    },
    {
      id: "feat-12",
      badge: "Ölçek & Kampanya",
      title: "Çoklu Şube, Saat Dilimi & Toplu Kampanya",
      description:
        "Birden fazla şube ve uluslararası saat dilimi tanımlayın; 30+ gün gelmeyen pasif müşterilerinize tek tıkla WhatsApp geri kazanım mesajı atın.",
    },
  ],
};

export const DEFAULT_CMS_CONTENT_EN: CmsContent = {
  referencesTitle: "Businesses running conflict-free schedules with TAKWİMO",
  referencesSubtitle:
    "From medical clinics to aesthetic studios and consulting teams, hundreds of daily appointments are coordinated seamlessly on TAKWİMO.",
  referenceBrands: [
    "Klinik Nova Estetik",
    "Aura Dental Clinic",
    "Go2Tek",
    "Denge Physio",
    "PatiVet Clinic",
    "Lumina Beauty",
  ],
  references: [
    {
      id: "ref-1",
      business: "Klinik Nova Aesthetics",
      sector: "Aesthetics & Dermatology · Istanbul",
      person: "Dr. Elif Yılmaz",
      role: "Founder & Lead Physician",
      metric: "68% Fewer No-Shows",
      quote:
        "Our front desk no longer calls specialists asking if 3 PM is free. Incoming WhatsApp chats turn into Google Calendar bookings in 3 seconds, and automated 24h reminders cut empty slots nearly to zero.",
    },
    {
      id: "ref-2",
      business: "Aura Dental Clinic",
      sector: "Dental Healthcare · Ankara",
      person: "Dt. Ahmet Şahin",
      role: "Clinic Director",
      metric: "4.9★ Google Rating",
      quote:
        "We manage 5 doctors' Google Calendars side by side in one screen. Our automated WhatsApp review request sent 2 hours after each visit brought 90+ new 5-star Google reviews in two months.",
    },
    {
      id: "ref-3",
      business: "Go2Tek Consulting & Tech",
      sector: "B2B Services & Scheduling",
      person: "İbrahim Balta",
      role: "Business Owner",
      metric: "2 Hours Saved Daily",
      quote:
        "Each specialist only sees their assigned clients with zero messy chats on personal phones. Since adding our online booking link to Instagram, confirmed bookings arrive even overnight.",
    },
  ],
  howItWorksTitle: "Every WhatsApp message turns into a Google Calendar booking in 3 seconds.",
  howItWorksSubtitle:
    "No cluttered CRM menus — we connect the WhatsApp Business and Google Calendar your team already uses into one seamless workflow.",
  howItWorksSteps: [
    {
      id: "step-1",
      stepNumber: "01",
      badge: "One Number, One Team",
      title: "Your reception and specialists stay synced without back-and-forth.",
      description:
        "Customers message your single official WhatsApp number. Managers assign chats to specialists and book green open slots directly onto Google Calendar.",
      bullets: [
        "No passing phones around; the entire team works from their own screens.",
        "Busy Google Calendar hours show in red — double-booking is impossible.",
        "Staff members only view conversations assigned to their own calendar.",
      ],
      imageUrl: "/images/clinic-reception.jpg",
    },
    {
      id: "step-2",
      stepNumber: "02",
      badge: "Auto Confirmations & Mobile",
      title: "Clients get instant confirmations; you manage from anywhere.",
      description:
        "As soon as an appointment is booked, your client receives a clean WhatsApp confirmation plus automated 24h and 2h reminders.",
      bullets: [
        "Confirmation, 24h / 2h reminders, reschedule & cancel flows are 100% automated.",
        "Drag-and-drop rescheduling updates Google Calendar and notifies the client.",
        "Official Meta Cloud API, AES-256 encryption, and GDPR/KVKK consent included.",
      ],
      imageUrl: "/images/mobile-whatsapp.jpg",
    },
  ],
  advancedFeatures: [
    {
      id: "feat-1",
      badge: "AI Receptionist",
      title: "24/7 AI WhatsApp Receptionist",
      description:
        "Replies after-hours or 24/7 with real-time Google Calendar availability and shares your online booking link automatically.",
    },
    {
      id: "feat-2",
      badge: "Voice Notes",
      title: "Automatic Voice-to-Text Transcription",
      description:
        "Incoming WhatsApp voice messages are transcribed into text within seconds so your team can read and book immediately.",
    },
    {
      id: "feat-3",
      badge: "Online Booking",
      title: "Custom 24/7 Booking Page (/r/your-brand)",
      description:
        "Share your branded booking link on Instagram bio and Google Maps so clients pick their service, specialist, and slot themselves.",
    },
    {
      id: "feat-4",
      badge: "Calendar",
      title: "Multi-Specialist Drag & Drop Calendar",
      description:
        "View every specialist side by side; dragging an appointment to a new time syncs Google Calendar and notifies the client.",
    },
    {
      id: "feat-5",
      badge: "Growth",
      title: "Automated 5-Star Google Review Engine",
      description:
        "Sends a warm WhatsApp review request 2 hours after completed visits and re-engages inactive clients automatically.",
    },
    {
      id: "feat-6",
      badge: "GDPR / KVKK",
      title: "Digital Consent E-Signatures via WhatsApp",
      description:
        "Send a one-tap consent form link to your client's phone; signatures are stored securely in their CRM profile.",
    },
    {
      id: "feat-7",
      badge: "Revenue Protection",
      title: "Smart Waitlist & Instant Slot Recovery",
      description:
        "When an appointment is cancelled, the next client on your waitlist receives an automated WhatsApp offer for that slot.",
    },
    {
      id: "feat-8",
      badge: "CRM & PWA",
      title: "Customer Profiles, CSV Import & Mobile PWA",
      description:
        "Specialist notes, VIP tags, bulk CSV import, Instagram DM support, and an installable mobile PWA experience.",
    },
    {
      id: "feat-9",
      badge: "Finance & Payroll",
      title: "Cashflow, Revenue & Staff Commissions",
      description:
        "Track completed appointment revenue, deposits, and automatic staff commission payouts based on individual rates.",
    },
    {
      id: "feat-10",
      badge: "Packages",
      title: "Session & Package Tracking",
      description:
        "Sell multi-session care packages (e.g. 10 sessions) and automatically deduct remaining sessions upon completion.",
    },
    {
      id: "feat-11",
      badge: "Pre-Payments",
      title: "Booking Deposits & Annual Billing",
      description:
        "Collect upfront deposits via Stripe during online booking to eliminate no-shows, with 25% off annual plans.",
    },
    {
      id: "feat-12",
      badge: "Scale & Campaigns",
      title: "Multi-Branch, Timezones & Campaigns",
      description:
        "Manage multiple branches across global timezones and send one-click WhatsApp re-engagement campaigns.",
    },
  ],
};

const CMS_SETTING_KEY = "CMS_PUBLIC_CONTENT_V1";

export async function getCmsContent(locale: "tr" | "en" = "tr"): Promise<CmsContent> {
  if (locale === "en") {
    return DEFAULT_CMS_CONTENT_EN;
  }
  try {
    const row = await prisma.platformSetting.findUnique({
      where: { key: CMS_SETTING_KEY },
    });
    if (row?.value) {
      const parsed = JSON.parse(row.value) as Partial<CmsContent>;
      const storedFeatures = parsed.advancedFeatures ?? [];
      const mergedFeatures =
        storedFeatures.length >= DEFAULT_CMS_CONTENT.advancedFeatures.length
          ? storedFeatures
          : [
              ...storedFeatures,
              ...DEFAULT_CMS_CONTENT.advancedFeatures.filter(
                (df) => !storedFeatures.some((sf) => sf.id === df.id)
              ),
            ];
      return {
        ...DEFAULT_CMS_CONTENT,
        ...parsed,
        references: parsed.references ?? DEFAULT_CMS_CONTENT.references,
        referenceBrands: parsed.referenceBrands ?? DEFAULT_CMS_CONTENT.referenceBrands,
        howItWorksSteps: parsed.howItWorksSteps ?? DEFAULT_CMS_CONTENT.howItWorksSteps,
        advancedFeatures: mergedFeatures,
      };
    }
  } catch {
    // Fallback to defaults cleanly
  }
  return DEFAULT_CMS_CONTENT;
}

export async function saveCmsContent(content: CmsContent): Promise<void> {
  await prisma.platformSetting.upsert({
    where: { key: CMS_SETTING_KEY },
    update: { value: JSON.stringify(content), isSecret: false },
    create: { key: CMS_SETTING_KEY, value: JSON.stringify(content), isSecret: false },
  });
}
