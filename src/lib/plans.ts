import { prisma } from "@/lib/prisma";

export type PlanTierId = "STARTER" | "PRO" | "BUSINESS" | "ENTERPRISE";

export interface PlanDefinition {
  id: PlanTierId;
  name: string;
  priceTry: number;
  priceLabel: string;
  periodLabel: string;
  badge?: string;
  description: string;
  ctaLabel: string;
  limits: {
    maxContacts: number;
    maxMonthlyAppointments: number;
    maxSeats: number;
    maxMonthlyMessages: number | null; // null = unlimited (billed by Meta)
  };
  features: string[];
}

export const PLANS: PlanDefinition[] = [
  {
    id: "STARTER",
    name: "Başlangıç",
    priceTry: 0,
    priceLabel: "₺0",
    periodLabel: "Ücretsiz başlangıç",
    description: "TAKWİMO'yu değerlendirmek ve küçük ölçekte başlamak için.",
    ctaLabel: "Ücretsiz Başla",
    limits: {
      maxContacts: 25,
      maxMonthlyAppointments: 30,
      maxSeats: 1,
      maxMonthlyMessages: 0,
    },
    features: [
      "25 müşteriye kadar",
      "Ayda 30 randevu",
      "1 ekip üyesi (işletme sahibi)",
      "Demo / Test WhatsApp modu (gerçek hat bağlanmaz)",
      "Online randevu sayfası + Google Calendar bağlantısı",
      "E-posta desteği",
    ],
  },
  {
    id: "PRO",
    name: "Pro",
    priceTry: 500,
    priceLabel: "₺500",
    periodLabel: "/ ay",
    badge: "En Popüler",
    description: "Büyüyen klinikler ve aktif randevulu ekipler için.",
    ctaLabel: "Pro'ya Geç",
    limits: {
      maxContacts: 300,
      maxMonthlyAppointments: 400,
      maxSeats: 5,
      maxMonthlyMessages: null,
    },
    features: [
      "300 müşteriye kadar",
      "Ayda 400 randevu",
      "5 ekip üyesi",
      "Kendi WhatsApp Business numaranız (Embedded Signup)",
      "Kendi mesaj şablonlarınız — işletmenize özel markalı",
      "Sınırsız mesaj gönderimi (Meta API ücreti işletmeye aittir)",
      "Randevu otomasyonu (öncesi / sırası / sonrası)",
      "Öncelikli e-posta desteği",
    ],
  },
  {
    id: "BUSINESS",
    name: "Business",
    priceTry: 1000,
    priceLabel: "₺1.000",
    periodLabel: "/ ay",
    description: "Yoğun randevu trafiği ve çoklu uzman ekipleri için.",
    ctaLabel: "Business'a Geç",
    limits: {
      maxContacts: 1500,
      maxMonthlyAppointments: 1500,
      maxSeats: 10,
      maxMonthlyMessages: null,
    },
    features: [
      "1.500 müşteriye kadar",
      "Ayda 1.500 randevu",
      "10 ekip üyesi",
      "Kendi WhatsApp Business numaranız & özel şablonlar",
      "Sınırsız mesaj (Meta API ücreti işletmeye aittir) + Google Calendar sync",
      "Randevu otomasyonu (öncesi / sırası / sonrası)",
      "KVKK onam formu, denetim günlüğü & veri anonimleştirme",
      "Öncelikli WhatsApp & e-posta desteği",
    ],
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    priceTry: 2000,
    priceLabel: "₺2.000",
    periodLabel: "/ ay",
    description: "Büyük ölçekli klinikler ve çoklu ekip yapıları için.",
    ctaLabel: "Enterprise'a Geç",
    limits: {
      maxContacts: 5000,
      maxMonthlyAppointments: 5000,
      maxSeats: 25,
      maxMonthlyMessages: null,
    },
    features: [
      "5.000 müşteriye kadar",
      "Ayda 5.000 randevu",
      "25 ekip üyesi",
      "Tüm Business özellikleri dahil",
      "Otomatik veri saklama politikaları (KVKK)",
      "Çoklu ekip & gelişmiş rol yönetimi",
      "Öncelikli destek hattı",
    ],
  },
];

export const PLAN_PRICES_TRY: Record<PlanTierId, number> = {
  STARTER: 0,
  PRO: 500,
  BUSINESS: 1000,
  ENTERPRISE: 2000,
};

export function getPlanById(planTier: string | null | undefined): PlanDefinition {
  const normalized = (planTier ?? "STARTER").toUpperCase();
  return PLANS.find((p) => p.id === normalized) ?? PLANS[0];
}

export function isValidPlanTier(tier: string): tier is PlanTierId {
  return tier === "STARTER" || tier === "PRO" || tier === "BUSINESS" || tier === "ENTERPRISE";
}

export async function getTenantUsageAndQuota(tenantId: string, planTier: string) {
  const plan = getPlanById(planTier);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [contactsCount, monthlyAppointmentsCount, seatsCount, monthlyOutboundMessagesCount] =
    await Promise.all([
      prisma.contact.count({ where: { tenantId, anonymizedAt: null } }),
      prisma.appointment.count({
        where: { tenantId, createdAt: { gte: monthStart } },
      }),
      prisma.membership.count({ where: { tenantId, isActive: true } }),
      prisma.message.count({
        where: { tenantId, direction: "OUTBOUND", createdAt: { gte: monthStart } },
      }),
    ]);

  return {
    plan,
    usage: {
      contacts: contactsCount,
      monthlyAppointments: monthlyAppointmentsCount,
      seats: seatsCount,
      monthlyMessages: monthlyOutboundMessagesCount,
    },
    limits: plan.limits,
  };
}
