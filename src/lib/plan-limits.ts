import { prisma } from "@/lib/prisma";
import { getPlanById, type PlanDefinition, type PlanTierId } from "@/lib/plans";
import { ApiError } from "@/lib/tenant-guard";

async function getTenantPlan(tenantId: string): Promise<PlanDefinition> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { planTier: true },
  });
  return getPlanById(tenant?.planTier);
}

/**
 * Enforces the tenant's contact limit for newly created contacts.
 */
export async function assertContactLimit(tenantId: string, incomingNewCount = 1): Promise<void> {
  if (incomingNewCount <= 0) return;
  const [plan, currentCount] = await Promise.all([
    getTenantPlan(tenantId),
    prisma.contact.count({ where: { tenantId, anonymizedAt: null } }),
  ]);

  if (currentCount + incomingNewCount > plan.limits.maxContacts) {
    throw new ApiError(
      402,
      `${plan.name} paketinizin müşteri sınırına (${plan.limits.maxContacts}) ulaştınız. Daha fazla müşteri eklemek için Abonelik & Plan sayfasından paketinizi yükseltin.`,
      "CONTACT_LIMIT_REACHED"
    );
  }
}

/**
 * Enforces the tenant's monthly appointment creation quota.
 */
export async function assertAppointmentLimit(
  tenantId: string,
  customMessage?: string
): Promise<void> {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const [plan, monthlyCount] = await Promise.all([
    getTenantPlan(tenantId),
    prisma.appointment.count({
      where: { tenantId, createdAt: { gte: monthStart } },
    }),
  ]);

  if (monthlyCount >= plan.limits.maxMonthlyAppointments) {
    throw new ApiError(
      402,
      customMessage ??
        `${plan.name} paketinizin aylık randevu sınırına (${plan.limits.maxMonthlyAppointments}) ulaştınız. Devam etmek için paketinizi yükseltin.`,
      "APPOINTMENT_LIMIT_REACHED"
    );
  }
}

/**
 * Enforces the tenant's active team member seat limit.
 */
export async function assertSeatLimit(tenantId: string): Promise<void> {
  const [plan, activeSeats] = await Promise.all([
    getTenantPlan(tenantId),
    prisma.membership.count({ where: { tenantId, isActive: true } }),
  ]);

  if (activeSeats >= plan.limits.maxSeats) {
    throw new ApiError(
      402,
      `${plan.name} paketinizin ekip üyesi sınırına (${plan.limits.maxSeats}) ulaştınız. Daha fazla üye eklemek için Abonelik & Plan sayfasından paketinizi yükseltin.`,
      "SEAT_LIMIT_REACHED"
    );
  }
}

/**
 * Prevents STARTER (free) plan tenants from connecting a live WhatsApp Business number.
 */
export async function assertLiveWhatsappAllowed(tenantId: string): Promise<void> {
  const plan = await getTenantPlan(tenantId);
  if (plan.id === "STARTER") {
    throw new ApiError(
      403,
      "Başlangıç (₺0) paketinde gerçek WhatsApp Business hattı bağlanamaz. Kendi numaranızı bağlamak için Pro veya üstü bir pakete geçin.",
      "PLAN_FEATURE_LOCKED"
    );
  }
}

/**
 * Enforces that the tenant's current plan tier is in the allowed list for a gated feature.
 */
export async function assertPlanTier(
  tenantId: string,
  allowedTiers: PlanTierId[],
  featureLabel: string
): Promise<void> {
  const plan = await getTenantPlan(tenantId);
  if (!allowedTiers.includes(plan.id)) {
    throw new ApiError(
      403,
      `${featureLabel} özelliği ${plan.name} paketinde kullanılamaz. Kullanmak için Business veya Enterprise paketine geçin.`,
      "PLAN_FEATURE_LOCKED"
    );
  }
}
