import { prisma } from "@/lib/prisma";

export type PlanTierId = "STARTER" | "PRO" | "BUSINESS" | "ENTERPRISE";

export interface PlanDefinition {
  id: PlanTierId;
  name: string;
  nameEn: string;
  priceTry: number;
  priceUsd: number;
  priceLabel: string;
  priceUsdLabel: string;
  periodLabel: string;
  periodLabelEn: string;
  badge?: string;
  badgeEn?: string;
  description: string;
  descriptionEn: string;
  ctaLabel: string;
  ctaLabelEn: string;
  limits: {
    maxContacts: number;
    maxMonthlyAppointments: number;
    maxSeats: number;
    maxMonthlyMessages: number | null; // null = unlimited (billed by Meta)
  };
  features: string[];
  featuresEn: string[];
}

export const PLANS: PlanDefinition[] = [
  {
    id: "STARTER",
    name: "Başlangıç",
    nameEn: "Starter",
    priceTry: 0,
    priceUsd: 0,
    priceLabel: "₺0",
    priceUsdLabel: "$0",
    periodLabel: "Ücretsiz başlangıç",
    periodLabelEn: "Free starter",
    description: "TAKWİMO'yu değerlendirmek ve küçük ölçekte başlamak için.",
    descriptionEn: "To evaluate TAKWİMO and get started at small scale.",
    ctaLabel: "Ücretsiz Başla",
    ctaLabelEn: "Start Free",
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
    featuresEn: [
      "Up to 25 customers",
      "30 appointments / month",
      "1 team member (owner)",
      "Demo / Sandbox WhatsApp mode (no live line)",
      "Online booking page + Google Calendar sync",
      "Email support",
    ],
  },
  {
    id: "PRO",
    name: "Pro",
    nameEn: "Pro",
    priceTry: 500,
    priceUsd: 15,
    priceLabel: "₺500",
    priceUsdLabel: "$15",
    periodLabel: "/ ay",
    periodLabelEn: "/ mo",
    badge: "En Popüler",
    badgeEn: "Most Popular",
    description: "Büyüyen klinikler ve aktif randevulu ekipler için.",
    descriptionEn: "For growing clinics and active appointment-based teams.",
    ctaLabel: "Pro'ya Geç",
    ctaLabelEn: "Upgrade to Pro",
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
    featuresEn: [
      "Up to 300 customers",
      "400 appointments / month",
      "5 team members",
      "Your own WhatsApp Business number (Embedded Signup)",
      "Custom branded message templates",
      "Unlimited messaging (Meta API fees billed to your Meta account)",
      "Appointment automation (before / during / after)",
      "Priority email support",
    ],
  },
  {
    id: "BUSINESS",
    name: "Business",
    nameEn: "Business",
    priceTry: 1000,
    priceUsd: 29,
    priceLabel: "₺1.000",
    priceUsdLabel: "$29",
    periodLabel: "/ ay",
    periodLabelEn: "/ mo",
    description: "Yoğun randevu trafiği ve çoklu uzman ekipleri için.",
    descriptionEn: "For high-volume appointment traffic and multi-specialist teams.",
    ctaLabel: "Business'a Geç",
    ctaLabelEn: "Upgrade to Business",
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
    featuresEn: [
      "Up to 1,500 customers",
      "1,500 appointments / month",
      "10 team members",
      "Your own WhatsApp Business number & custom templates",
      "Unlimited messaging (Meta API billed directly) + Google Calendar sync",
      "Appointment automation (before / during / after)",
      "GDPR / KVKK consent forms, audit logs & anonymization",
      "Priority WhatsApp & email support",
    ],
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    nameEn: "Enterprise",
    priceTry: 2000,
    priceUsd: 59,
    priceLabel: "₺2.000",
    priceUsdLabel: "$59",
    periodLabel: "/ ay",
    periodLabelEn: "/ mo",
    description: "Büyük ölçekli klinikler ve çoklu ekip yapıları için.",
    descriptionEn: "For large clinics and multi-team organizations.",
    ctaLabel: "Enterprise'a Geç",
    ctaLabelEn: "Upgrade to Enterprise",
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
    featuresEn: [
      "Up to 5,000 customers",
      "5,000 appointments / month",
      "25 team members",
      "All Business features included",
      "Automated data retention policies (GDPR / KVKK)",
      "Multi-team & advanced role management",
      "Dedicated priority support line",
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
