import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const DATA_URL_RE = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i;

/**
 * Publicly serves the tenant's uploaded WhatsApp menu / catalog image
 * so Meta WhatsApp Cloud API can fetch it via HTTPS URL.
 */
export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const tenant = await prisma.tenant.findUnique({
    where: { slug },
    select: {
      isSuspended: true,
      whatsappMenuImageData: true,
    },
  });

  if (!tenant || tenant.isSuspended || !tenant.whatsappMenuImageData) {
    return NextResponse.json({ error: "Görsel bulunamadı." }, { status: 404 });
  }

  const match = DATA_URL_RE.exec(tenant.whatsappMenuImageData);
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
