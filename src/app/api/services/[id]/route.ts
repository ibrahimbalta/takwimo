import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, ApiError, handleApiError } from "@/lib/tenant-guard";

const updateServiceSchema = z.object({
  name: z.string().min(2, "Hizmet adı en az 2 karakter olmalıdır.").optional(),
  description: z.string().max(400).nullable().optional(),
  durationMinutes: z.number().int().min(10).max(480).optional(),
  isFixedPrice: z.boolean().optional(),
  priceTry: z.number().int().min(0).max(1_000_000).optional(),
  depositTry: z.number().int().min(0).max(1_000_000).optional(),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  infoUrl: z.string().max(500).nullable().optional(),
  imageUrl: z.string().max(1000).nullable().optional(),
  imageData: z
    .string()
    .max(2_200_000, "Görsel boyutu en fazla 1.5 MB olmalıdır.")
    .refine(
      (v) => !v || /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(v),
      "Yalnızca PNG, JPG veya WEBP görseli yüklenebilir."
    )
    .nullable()
    .optional(),
  isActive: z.boolean().optional(),
});

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const { id } = await context.params;
    const existing = await prisma.service.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) throw new ApiError(404, "Hizmet bulunamadı.");

    const parsed = updateServiceSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz hizmet güncellemesi.");
    }

    const cleanInfoUrl =
      parsed.data.infoUrl !== undefined ? parsed.data.infoUrl?.trim() || null : undefined;
    const cleanImageUrl =
      parsed.data.imageUrl !== undefined ? parsed.data.imageUrl?.trim() || null : undefined;

    if (cleanInfoUrl && !isValidHttpUrl(cleanInfoUrl)) {
      throw new ApiError(400, "Hizmet bilgi linki http:// veya https:// ile başlamalıdır.");
    }
    if (cleanImageUrl && !isValidHttpUrl(cleanImageUrl)) {
      throw new ApiError(400, "Hizmet görsel linki http:// veya https:// ile başlamalıdır.");
    }

    const updateData = {
      ...parsed.data,
      ...(parsed.data.name !== undefined ? { name: parsed.data.name.trim() } : {}),
      ...(parsed.data.description !== undefined
        ? { description: parsed.data.description?.trim() || null }
        : {}),
      ...(cleanInfoUrl !== undefined ? { infoUrl: cleanInfoUrl } : {}),
      ...(cleanImageUrl !== undefined ? { imageUrl: cleanImageUrl } : {}),
      ...(parsed.data.imageData !== undefined
        ? { imageData: parsed.data.imageData || null }
        : {}),
    };

    const updated = await prisma.service.update({
      where: { id: existing.id },
      data: updateData,
    });
    const { imageData: savedImgData, ...rest } = updated;
    return NextResponse.json({
      service: {
        ...rest,
        hasUploadedImage: Boolean(savedImgData),
        imagePreviewUrl:
          rest.imageUrl || (savedImgData ? `/api/public/service-image/${rest.id}` : null),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const { id } = await context.params;
    const existing = await prisma.service.findFirst({
      where: { id, tenantId: session.tenantId },
    });
    if (!existing) throw new ApiError(404, "Hizmet bulunamadı.");

    await prisma.service.delete({ where: { id: existing.id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
