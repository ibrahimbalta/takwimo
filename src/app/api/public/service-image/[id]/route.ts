import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DATA_URL_RE = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i;

/**
 * Publicly serves an individual service's uploaded image
 * so Meta WhatsApp Cloud API can fetch it via HTTPS URL.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const service = await prisma.service.findUnique({
    where: { id },
    select: {
      isActive: true,
      imageData: true,
      tenant: { select: { isSuspended: true } },
    },
  });

  if (!service || !service.isActive || service.tenant.isSuspended || !service.imageData) {
    return NextResponse.json({ error: "Görsel bulunamadı." }, { status: 404 });
  }

  const match = DATA_URL_RE.exec(service.imageData);
  if (!match) {
    return NextResponse.json({ error: "Geçersiz görsel formatı." }, { status: 400 });
  }

  const mimeType = match[1].toLowerCase() === "image/jpg" ? "image/jpeg" : match[1].toLowerCase();
  const buffer = Buffer.from(match[2], "base64");

  return new NextResponse(buffer, {
    status: 200,
    headers: {
      "Content-Type": mimeType,
      "Content-Length": String(buffer.length),
      "Cache-Control": "public, max-age=300",
    },
  });
}
