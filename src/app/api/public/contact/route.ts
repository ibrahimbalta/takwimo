import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { checkRateLimitAsync } from "@/lib/rate-limit";

const inquirySchema = z.object({
  name: z.string().trim().min(2, "Ad Soyad en az 2 karakter olmalıdır.").max(120),
  email: z.string().trim().email("Geçerli bir e-posta adresi girin.").max(160),
  phone: z.string().trim().max(30).optional(),
  businessName: z.string().trim().max(120).optional(),
  subject: z.string().trim().max(150).optional(),
  message: z.string().trim().min(10, "Mesajınız en az 10 karakter olmalıdır.").max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const rawForwarded = req.headers.get("x-forwarded-for");
    const ip = rawForwarded ? rawForwarded.split(",")[0].trim() : "local";
    const rl = await checkRateLimitAsync(`contact:${ip}`, 5, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Çok fazla iletişim formu gönderimi. Lütfen 1 dakika bekleyin." },
        { status: 429 }
      );
    }

    const parsed = inquirySchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Lütfen tüm alanları kontrol edin." },
        { status: 400 }
      );
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: parsed.data.name,
        email: parsed.data.email.toLowerCase(),
        phone: parsed.data.phone || null,
        businessName: parsed.data.businessName || null,
        subject: parsed.data.subject || "Genel İletişim",
        message: parsed.data.message,
        status: "NEW",
        ipAddress: ip,
      },
      select: { id: true, createdAt: true },
    });

    return NextResponse.json(
      {
        ok: true,
        inquiryId: inquiry.id,
        message: "Mesajınız başarıyla alındı. En kısa sürede sizinle iletişime geçeceğiz.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Mesaj gönderilirken bir hata oluştu. Lütfen tekrar deneyin." },
      { status: 500 }
    );
  }
}
