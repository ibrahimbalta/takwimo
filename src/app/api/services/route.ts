import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth, requireRole, ApiError, handleApiError } from "@/lib/tenant-guard";
import { recordAuditLog } from "@/lib/audit";

export async function GET() {
  try {
    const session = await requireAuth();
    const [services, tenant] = await Promise.all([
      prisma.service.findMany({
        where: { tenantId: session.tenantId },
        orderBy: [{ isActive: "desc" }, { createdAt: "asc" }],
      }),
      prisma.tenant.findUnique({
        where: { id: session.tenantId },
        select: {
          slug: true,
          publicBookingEnabled: true,
          website: true,
          whatsappCatalogEnabled: true,
          whatsappCatalogUrl: true,
          whatsappMenuImageUrl: true,
          whatsappMenuImageData: true,
          whatsappCatalogNote: true,
        },
      }),
    ]);

    const serializedServices = services.map(({ imageData, ...rest }) => ({
      ...rest,
      hasUploadedImage: Boolean(imageData),
      imagePreviewUrl:
        rest.imageUrl || (imageData ? `/api/public/service-image/${rest.id}` : null),
    }));

    return NextResponse.json({
      services: serializedServices,
      tenantSlug: tenant?.slug ?? "",
      publicBookingEnabled: tenant?.publicBookingEnabled ?? true,
      whatsappCatalog: {
        enabled: tenant?.whatsappCatalogEnabled ?? false,
        catalogUrl: tenant?.whatsappCatalogUrl ?? "",
        tenantWebsite: tenant?.website ?? "",
        menuImageUrl: tenant?.whatsappMenuImageUrl ?? "",
        hasUploadedMenuImage: Boolean(tenant?.whatsappMenuImageData),
        catalogNote: tenant?.whatsappCatalogNote ?? "",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}

const createServiceSchema = z.object({
  name: z.string().min(2, "Hizmet adı en az 2 karakter olmalıdır."),
  description: z.string().max(400).optional(),
  durationMinutes: z.number().int().min(10).max(480).default(30),
  isFixedPrice: z.boolean().default(false),
  priceTry: z.number().int().min(0).max(1_000_000).default(0),
  depositTry: z.number().int().min(0).max(1_000_000).default(0),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#059669"),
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
});

export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const parsed = createServiceSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz hizmet verisi.");
    }

    const cleanInfoUrl = parsed.data.infoUrl?.trim() || null;
    const cleanImageUrl = parsed.data.imageUrl?.trim() || null;
    if (cleanInfoUrl && !isValidHttpUrl(cleanInfoUrl)) {
      throw new ApiError(400, "Hizmet bilgi linki http:// veya https:// ile başlamalıdır.");
    }
    if (cleanImageUrl && !isValidHttpUrl(cleanImageUrl)) {
      throw new ApiError(400, "Hizmet görsel linki http:// veya https:// ile başlamalıdır.");
    }

    const service = await prisma.service.create({
      data: {
        tenantId: session.tenantId,
        name: parsed.data.name.trim(),
        description: parsed.data.description?.trim() || null,
        durationMinutes: parsed.data.isFixedPrice ? 30 : parsed.data.durationMinutes,
        isFixedPrice: parsed.data.isFixedPrice,
        priceTry: parsed.data.priceTry,
        depositTry: parsed.data.depositTry,
        colorHex: parsed.data.colorHex,
        infoUrl: cleanInfoUrl,
        imageUrl: cleanImageUrl,
        imageData: parsed.data.imageData || null,
      },
    });

    await recordAuditLog({
      tenantId: session.tenantId,
      actorUserId: session.userId,
      action: "SERVICE_CREATED",
      entityType: "SERVICE",
      entityId: service.id,
      metadata: {
        name: service.name,
        durationMinutes: service.durationMinutes,
        isFixedPrice: service.isFixedPrice,
        priceTry: service.priceTry,
      },
    });

    return NextResponse.json({ service }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}

const updateCatalogSchema = z.object({
  whatsappCatalogEnabled: z.boolean().optional(),
  whatsappCatalogUrl: z.string().max(500).nullable().optional(),
  whatsappMenuImageUrl: z.string().max(1000).nullable().optional(),
  whatsappMenuImageData: z
    .string()
    .max(2_200_000, "Görsel boyutu en fazla 1.5 MB olmalıdır.")
    .refine(
      (v) => !v || /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i.test(v),
      "Yalnızca PNG, JPG veya WEBP görseli yüklenebilir."
    )
    .nullable()
    .optional(),
  whatsappCatalogNote: z.string().max(1000).nullable().optional(),
});

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const parsed = updateCatalogSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz WhatsApp katalog verisi.");
    }

    const cleanCatalogUrl = parsed.data.whatsappCatalogUrl?.trim() || null;
    const cleanImageUrl = parsed.data.whatsappMenuImageUrl?.trim() || null;

    if (cleanCatalogUrl && !isValidHttpUrl(cleanCatalogUrl)) {
      throw new ApiError(400, "Web sitesi linki http:// veya https:// ile başlamalıdır.");
    }
    if (cleanImageUrl && !isValidHttpUrl(cleanImageUrl)) {
      throw new ApiError(400, "Görsel linki http:// veya https:// ile başlamalıdır.");
    }

    const updateData: {
      whatsappCatalogEnabled?: boolean;
      whatsappCatalogUrl?: string | null;
      whatsappMenuImageUrl?: string | null;
      whatsappMenuImageData?: string | null;
      whatsappCatalogNote?: string | null;
    } = {};

    if (parsed.data.whatsappCatalogEnabled !== undefined) {
      updateData.whatsappCatalogEnabled = parsed.data.whatsappCatalogEnabled;
    }
    if (parsed.data.whatsappCatalogUrl !== undefined) {
      updateData.whatsappCatalogUrl = cleanCatalogUrl;
    }
    if (parsed.data.whatsappMenuImageUrl !== undefined) {
      updateData.whatsappMenuImageUrl = cleanImageUrl;
    }
    if (parsed.data.whatsappMenuImageData !== undefined) {
      updateData.whatsappMenuImageData = parsed.data.whatsappMenuImageData || null;
    }
    if (parsed.data.whatsappCatalogNote !== undefined) {
      updateData.whatsappCatalogNote = parsed.data.whatsappCatalogNote?.trim() || null;
    }

    const updated = await prisma.tenant.update({
      where: { id: session.tenantId },
      data: updateData,
      select: {
        slug: true,
        website: true,
        whatsappCatalogEnabled: true,
        whatsappCatalogUrl: true,
        whatsappMenuImageUrl: true,
        whatsappMenuImageData: true,
        whatsappCatalogNote: true,
      },
    });

    await recordAuditLog({
      tenantId: session.tenantId,
      actorUserId: session.userId,
      action: "WHATSAPP_CATALOG_UPDATED",
      entityType: "TENANT",
      entityId: session.tenantId,
      metadata: {
        whatsappCatalogEnabled: updated.whatsappCatalogEnabled,
        hasCatalogUrl: Boolean(updated.whatsappCatalogUrl),
        hasMenuImage: Boolean(updated.whatsappMenuImageUrl || updated.whatsappMenuImageData),
      },
    });

    return NextResponse.json({
      whatsappCatalog: {
        enabled: updated.whatsappCatalogEnabled,
        catalogUrl: updated.whatsappCatalogUrl ?? "",
        tenantWebsite: updated.website ?? "",
        menuImageUrl: updated.whatsappMenuImageUrl ?? "",
        hasUploadedMenuImage: Boolean(updated.whatsappMenuImageData),
        catalogNote: updated.whatsappCatalogNote ?? "",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
