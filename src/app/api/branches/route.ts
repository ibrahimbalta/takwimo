import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole, ApiError, handleApiError } from "@/lib/tenant-guard";
import { assertPlanTier } from "@/lib/plan-limits";

export async function GET() {
  try {
    const session = await requireAuth();
    const branches = await prisma.branch.findMany({
      where: { tenantId: session.tenantId },
      include: {
        _count: { select: { memberships: true, appointments: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ branches });
  } catch (err) {
    return handleApiError(err);
  }
}

const createBranchSchema = z.object({
  name: z.string().trim().min(2, "Şube adı en az 2 karakter olmalıdır.").max(100),
  address: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(40).optional(),
  timezone: z.string().trim().max(60).default("Europe/Istanbul"),
  workStartHour: z.string().regex(/^\d{2}:\d{2}$/).default("09:00"),
  workEndHour: z.string().regex(/^\d{2}:\d{2}$/).default("18:00"),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const existingCount = await prisma.branch.count({ where: { tenantId: session.tenantId } });
    if (existingCount >= 1) {
      await assertPlanTier(session.tenantId, ["BUSINESS", "ENTERPRISE"], "Çoklu Şube Yönetimi");
    }

    const parsed = createBranchSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz şube verisi.");
    }

    const branch = await prisma.branch.create({
      data: {
        tenantId: session.tenantId,
        name: parsed.data.name,
        address: parsed.data.address || null,
        phone: parsed.data.phone || null,
        timezone: parsed.data.timezone,
        workStartHour: parsed.data.workStartHour,
        workEndHour: parsed.data.workEndHour,
      },
    });
    return NextResponse.json({ branch }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchBranchSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(2).max(100).optional(),
  address: z.string().trim().max(300).nullable().optional(),
  phone: z.string().trim().max(40).nullable().optional(),
  timezone: z.string().trim().max(60).optional(),
  workStartHour: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  workEndHour: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  isActive: z.boolean().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const parsed = patchBranchSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, "Geçersiz şube güncellemesi.");
    }

    const existing = await prisma.branch.findFirst({
      where: { id: parsed.data.id, tenantId: session.tenantId },
    });
    if (!existing) throw new ApiError(404, "Şube bulunamadı.");

    const { id, ...rest } = parsed.data;
    const branch = await prisma.branch.update({
      where: { id },
      data: rest,
    });
    return NextResponse.json({ branch });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const id = req.nextUrl.searchParams.get("id");
    if (!id) throw new ApiError(400, "Şube ID eksik.");

    const existing = await prisma.branch.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) throw new ApiError(404, "Şube bulunamadı.");

    await prisma.branch.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
