import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireRole, ApiError, handleApiError } from "@/lib/tenant-guard";
import { sendWhatsappMessage } from "@/lib/integrations/whatsapp";
import { recordAuditLog } from "@/lib/audit";
import { checkRateLimitAsync } from "@/lib/rate-limit";

const campaignSchema = z.object({
  segment: z.enum(["INACTIVE_30", "INACTIVE_60", "INACTIVE_90", "ALL"]).default("INACTIVE_30"),
  messageBody: z.string().trim().min(10, "Kampanya mesajı en az 10 karakter olmalıdır.").max(1000),
  templateName: z.string().trim().optional(),
});

/**
 * Sends a targeted re-engagement WhatsApp message to customers in the selected segment.
 * Caps at 50 recipients per batch to protect Meta quality rating & rate limits.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const rl = await checkRateLimitAsync(`campaign:${session.tenantId}`, 3, 60_000);
    if (!rl.allowed) {
      throw new ApiError(429, "Dakikada en fazla 3 kampanya başlatabilirsiniz.", "RATE_LIMITED");
    }

    const parsed = campaignSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, parsed.error.issues[0]?.message ?? "Geçersiz kampanya verisi.");
    }

    const now = Date.now();
    const daysMap: Record<string, number> = {
      INACTIVE_30: 30,
      INACTIVE_60: 60,
      INACTIVE_90: 90,
    };
    const cutoffDays = daysMap[parsed.data.segment];

    const contacts = await prisma.contact.findMany({
      where: {
        tenantId: session.tenantId,
        anonymizedAt: null,
        NOT: { tags: { contains: "__ARCHIVED__", mode: "insensitive" } },
        ...(cutoffDays
          ? {
              appointments: {
                none: {
                  startAt: { gte: new Date(now - cutoffDays * 86_400_000) },
                  status: { not: "CANCELLED" },
                },
              },
            }
          : {}),
      },
      select: { id: true, name: true, phoneE164: true },
      take: 50,
    });

    if (contacts.length === 0) {
      throw new ApiError(404, "Bu segmentte mesaj gönderilecek müşteri bulunamadı.");
    }

    let sent = 0;
    let failed = 0;

    for (const c of contacts) {
      const personalized = parsed.data.messageBody.replace(/\{ad\}|\{name\}/gi, c.name);
      const res = await sendWhatsappMessage({
        tenantId: session.tenantId,
        toPhoneE164: c.phoneE164,
        type: parsed.data.templateName ? "TEMPLATE" : "TEXT",
        templateName: parsed.data.templateName,
        body: personalized,
      });
      if (res.ok) sent++;
      else failed++;
    }

    await recordAuditLog({
      tenantId: session.tenantId,
      actorUserId: session.userId,
      action: "CRM_REENGAGEMENT_CAMPAIGN_SENT",
      entityType: "CONTACT",
      metadata: { segment: parsed.data.segment, targeted: contacts.length, sent, failed },
    });

    return NextResponse.json({
      ok: true,
      targeted: contacts.length,
      sent,
      failed,
      message: `${sent} müşteriye kampanya mesajı gönderildi${failed > 0 ? ` (${failed} başarısız)` : ""}.`,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
