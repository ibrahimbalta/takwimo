import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole, ApiError, handleApiError } from "@/lib/tenant-guard";

export async function GET(req: NextRequest) {
  try {
    const session = await requireAuth();
    const contactId = req.nextUrl.searchParams.get("contactId");

    const packages = await prisma.customerPackage.findMany({
      where: {
        tenantId: session.tenantId,
        ...(contactId ? { contactId } : {}),
      },
      include: {
        contact: { select: { id: true, name: true, phoneE164: true } },
        service: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json({ packages });
  } catch (err) {
    return handleApiError(err);
  }
}

const createPackageSchema = z.object({
  contactId: z.string().min(1),
  serviceId: z.string().nullable().optional(),
  name: z.string().trim().min(2, "Paket adı zorunludur.").max(120),
  totalSessions: z.number().int().min(1).max(200),
  priceTry: z.number().int().min(0).max(1000000).default(0),
  expiresAt: z.string().nullable().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const parsed = createPackageSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz paket verisi.");
    }

    const contact = await prisma.contact.findFirst({
      where: { id: parsed.data.contactId, tenantId: session.tenantId, anonymizedAt: null },
      select: { id: true },
    });
    if (!contact) throw new ApiError(404, "Müşteri bulunamadı.");

    const pkg = await prisma.customerPackage.create({
      data: {
        tenantId: session.tenantId,
        contactId: contact.id,
        serviceId: parsed.data.serviceId || null,
        name: parsed.data.name,
        totalSessions: parsed.data.totalSessions,
        priceTry: parsed.data.priceTry,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
      },
      include: {
        contact: { select: { id: true, name: true, phoneE164: true } },
        service: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ pkg }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchPackageSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["use_session", "undo_session", "cancel"]),
});

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireAuth();
    const parsed = patchPackageSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, "Geçersiz paket işlemi.");
    }

    const existing = await prisma.customerPackage.findFirst({
      where: { id: parsed.data.id, tenantId: session.tenantId },
    });
    if (!existing) throw new ApiError(404, "Seans paketi bulunamadı.");

    let nextUsed = existing.usedSessions;
    let nextStatus = existing.status;

    if (parsed.data.action === "use_session") {
      if (existing.usedSessions >= existing.totalSessions) {
        throw new ApiError(400, "Bu paketteki tüm seanslar zaten kullanılmış.");
      }
      nextUsed = existing.usedSessions + 1;
      nextStatus = nextUsed >= existing.totalSessions ? "COMPLETED" : "ACTIVE";
    } else if (parsed.data.action === "undo_session") {
      nextUsed = Math.max(0, existing.usedSessions - 1);
      nextStatus = nextUsed >= existing.totalSessions ? "COMPLETED" : "ACTIVE";
    } else if (parsed.data.action === "cancel") {
      nextStatus = "EXPIRED";
    }

    const updated = await prisma.customerPackage.update({
      where: { id: existing.id },
      data: { usedSessions: nextUsed, status: nextStatus },
      include: {
        contact: { select: { id: true, name: true, phoneE164: true } },
        service: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json({ pkg: updated });
  } catch (err) {
    return handleApiError(err);
  }
}
