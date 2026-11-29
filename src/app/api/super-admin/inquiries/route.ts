import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireSuperAdmin, ApiError, handleApiError } from "@/lib/tenant-guard";

export async function GET(req: NextRequest) {
  try {
    await requireSuperAdmin();
    const status = req.nextUrl.searchParams.get("status")?.trim() ?? "ALL";
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

    const [inquiries, newCount] = await Promise.all([
      prisma.contactInquiry.findMany({
        where: {
          ...(status !== "ALL" ? { status } : {}),
          ...(q
            ? {
                OR: [
                  { name: { contains: q, mode: "insensitive" } },
                  { email: { contains: q, mode: "insensitive" } },
                  { phone: { contains: q } },
                  { businessName: { contains: q, mode: "insensitive" } },
                  { message: { contains: q, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        orderBy: { createdAt: "desc" },
        take: 100,
      }),
      prisma.contactInquiry.count({ where: { status: "NEW" } }),
    ]);

    return NextResponse.json({ inquiries, newCount });
  } catch (err) {
    return handleApiError(err);
  }
}

const patchInquirySchema = z.object({
  id: z.string().min(1),
  status: z.enum(["NEW", "IN_PROGRESS", "RESOLVED", "ARCHIVED"]).optional(),
  adminNote: z.string().max(2000).nullable().optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    await requireSuperAdmin();
    const parsed = patchInquirySchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, "Geçersiz iletişim kaydı güncellemesi.");
    }

    const updated = await prisma.contactInquiry.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.adminNote !== undefined
          ? { adminNote: parsed.data.adminNote?.trim() || null }
          : {}),
      },
    });

    return NextResponse.json({ ok: true, inquiry: updated });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    await requireSuperAdmin();
    const id = req.nextUrl.searchParams.get("id");
    if (!id) {
      throw new ApiError(400, "Silinecek mesaj ID'si eksik.");
    }

    await prisma.contactInquiry.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
