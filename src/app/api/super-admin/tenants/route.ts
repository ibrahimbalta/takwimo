import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, ApiError, handleApiError } from "@/lib/tenant-guard";
import { PLAN_PRICES_TRY, type PlanTierId } from "@/lib/plans";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const admin = await requireSuperAdmin();

    const [tenants, recentAuditLogs, totalMessages, newInquiriesCount] = await Promise.all([
      prisma.tenant.findMany({
        include: {
          _count: {
            select: {
              memberships: true,
              contacts: true,
              appointments: true,
              conversations: true,
              googleCalendarConnections: true,
            },
          },
          memberships: {
            include: { user: { select: { name: true, email: true } } },
            orderBy: { createdAt: "asc" },
          },
          whatsappAccounts: {
            select: { mode: true, status: true, displayPhone: true },
            take: 1,
          },
          paymentTransactions: {
            orderBy: { createdAt: "desc" },
            take: 5,
            select: {
              id: true,
              planTier: true,
              amountTry: true,
              provider: true,
              status: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
      }),
      prisma.auditLog.findMany({
        include: {
          tenant: { select: { name: true } },
          actor: { select: { name: true, email: true } },
        },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      prisma.message.count(),
      prisma.contactInquiry.count({ where: { status: "NEW" } }),
    ]);

    const activeTenants = tenants.filter((t) => !t.isSuspended);
    const nowMs = Date.now();
    const expiringSoonTenants = tenants.filter((t) => {
      if (!t.subscriptionEndsAt) return false;
      const days = Math.ceil((t.subscriptionEndsAt.getTime() - nowMs) / 86_400_000);
      return days <= 7;
    });
    const estimatedMrrTry = activeTenants.reduce(
      (sum, t) => sum + (PLAN_PRICES_TRY[t.planTier as PlanTierId] ?? 0),
      0
    );

    return NextResponse.json({
      admin: { name: admin.name, email: admin.email },
      summary: {
        totalTenants: tenants.length,
        activeTenants: activeTenants.length,
        suspendedTenants: tenants.length - activeTenants.length,
        expiringSoonCount: expiringSoonTenants.length,
        totalUsers: tenants.reduce((sum, t) => sum + t._count.memberships, 0),
        totalAppointments: tenants.reduce((sum, t) => sum + t._count.appointments, 0),
        totalMessages,
        newInquiriesCount,
        estimatedMrrTry,
      },
      tenants,
      recentAuditLogs,
    });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchTenantSchema = z.object({
  tenantId: z.string().min(1),
  planTier: z.enum(["STARTER", "PRO", "BUSINESS", "ENTERPRISE"]).optional(),
  isSuspended: z.boolean().optional(),
  subscriptionStartsAt: z.string().nullable().optional(),
  subscriptionEndsAt: z.string().nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const parsed = patchTenantSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, "Geçersiz işletme güncelleme verisi.");
    }

    const updated = await prisma.tenant.update({
      where: { id: parsed.data.tenantId },
      data: {
        ...(parsed.data.planTier ? { planTier: parsed.data.planTier } : {}),
        ...(parsed.data.isSuspended !== undefined ? { isSuspended: parsed.data.isSuspended } : {}),
        ...(parsed.data.subscriptionStartsAt !== undefined
          ? {
              subscriptionStartsAt: parsed.data.subscriptionStartsAt
                ? new Date(parsed.data.subscriptionStartsAt)
                : null,
            }
          : {}),
        ...(parsed.data.subscriptionEndsAt !== undefined
          ? {
              subscriptionEndsAt: parsed.data.subscriptionEndsAt
                ? new Date(parsed.data.subscriptionEndsAt)
                : null,
            }
          : {}),
      },
    });

    await recordAuditLog({
      tenantId: updated.id,
      actorUserId: admin.userId,
      action:
        parsed.data.isSuspended !== undefined
          ? parsed.data.isSuspended
            ? "SUPER_ADMIN_TENANT_SUSPENDED"
            : "SUPER_ADMIN_TENANT_ACTIVATED"
          : "SUPER_ADMIN_TENANT_UPDATED",
      entityType: "TENANT",
      entityId: updated.id,
      metadata: {
        planTier: parsed.data.planTier,
        isSuspended: parsed.data.isSuspended,
        subscriptionStartsAt: parsed.data.subscriptionStartsAt,
        subscriptionEndsAt: parsed.data.subscriptionEndsAt,
      },
    });

    return NextResponse.json({ tenant: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

const adminPostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_tenant"),
    businessName: z.string().trim().min(2).max(120),
    ownerName: z.string().trim().min(2).max(120),
    ownerEmail: z.string().trim().email(),
    ownerPassword: z.string().min(8),
    planTier: z.enum(["STARTER", "PRO", "BUSINESS", "ENTERPRISE"]).default("STARTER"),
    days: z.number().int().min(1).max(3650).optional(),
  }),
  z.object({
    action: z.literal("record_payment"),
    tenantId: z.string().min(1),
    planTier: z.enum(["STARTER", "PRO", "BUSINESS", "ENTERPRISE"]),
    days: z.number().int().min(1).max(3650).default(30),
    amountTry: z.number().int().min(0).max(500000),
  }),
]);

export async function POST(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const parsed = adminPostSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz işlem verisi.");
    }

    if (parsed.data.action === "create_tenant") {
      const createData = parsed.data;
      const email = createData.ownerEmail.toLowerCase();
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        throw new ApiError(409, "Bu e-posta adresiyle zaten bir kullanıcı kayıtlı.");
      }

      const passwordHash = await bcrypt.hash(createData.ownerPassword, 10);
      const slugBase =
        createData.businessName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || "isletme";
      const slug = `${slugBase}-${Math.random().toString(36).slice(2, 6)}`;
      const now = new Date();
      const endsAt =
        createData.planTier === "STARTER"
          ? null
          : new Date(now.getTime() + (createData.days ?? 30) * 86_400_000);

      const tenant = await prisma.$transaction(async (tx) => {
        const createdTenant = await tx.tenant.create({
          data: {
            name: createData.businessName,
            slug,
            planTier: createData.planTier,
            subscriptionStartsAt: now,
            subscriptionEndsAt: endsAt,
          },
        });
        const user = await tx.user.create({
          data: {
            email,
            name: createData.ownerName,
            passwordHash,
          },
        });
        await tx.membership.create({
          data: {
            tenantId: createdTenant.id,
            userId: user.id,
            role: "OWNER",
            colorHex: "#7C3AED",
          },
        });
        await tx.whatsappAccount.create({
          data: {
            tenantId: createdTenant.id,
            displayPhone: "Henüz Bağlı Değil (Demo Modu)",
            mode: "DEMO",
            status: "DISCONNECTED",
          },
        });
        return createdTenant;
      });

      await recordAuditLog({
        tenantId: tenant.id,
        actorUserId: admin.userId,
        action: "SUPER_ADMIN_TENANT_CREATED",
        entityType: "TENANT",
        entityId: tenant.id,
      });

      return NextResponse.json({ ok: true, tenant }, { status: 201 });
    }

    const target = await prisma.tenant.findUnique({ where: { id: parsed.data.tenantId } });
    if (!target) {
      throw new ApiError(404, "İşletme bulunamadı.");
    }

    const now = new Date();
    const baseTime =
      target.subscriptionEndsAt && target.subscriptionEndsAt.getTime() > now.getTime()
        ? target.subscriptionEndsAt.getTime()
        : now.getTime();
    const nextEnd =
      parsed.data.planTier === "STARTER"
        ? null
        : new Date(baseTime + parsed.data.days * 86_400_000);

    const [updatedTenant, transaction] = await prisma.$transaction([
      prisma.tenant.update({
        where: { id: target.id },
        data: {
          planTier: parsed.data.planTier,
          isSuspended: false,
          subscriptionStartsAt: target.subscriptionStartsAt ?? now,
          subscriptionEndsAt: nextEnd,
        },
      }),
      prisma.paymentTransaction.create({
        data: {
          tenantId: target.id,
          planTier: parsed.data.planTier,
          amountTry: parsed.data.amountTry,
          currency: "TRY",
          provider: "MANUAL",
          providerRef: `ADM-${Date.now()}`,
          status: "PAID",
          periodStart: now,
          periodEnd: nextEnd,
        },
      }),
    ]);

    await recordAuditLog({
      tenantId: target.id,
      actorUserId: admin.userId,
      action: "SUPER_ADMIN_MANUAL_PAYMENT_RECORDED",
      entityType: "TENANT",
      entityId: target.id,
      metadata: {
        planTier: parsed.data.planTier,
        days: parsed.data.days,
        amountTry: parsed.data.amountTry,
      },
    });

    return NextResponse.json({ ok: true, tenant: updatedTenant, transaction });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const tenantId = req.nextUrl.searchParams.get("tenantId");
    if (!tenantId) {
      throw new ApiError(400, "Silinecek işletme ID'si eksik.");
    }
    if (tenantId === admin.tenantId) {
      throw new ApiError(400, "Kendi aktif yönetici işletmenizi silemezsiniz.");
    }

    await prisma.tenant.delete({ where: { id: tenantId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
