import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/crypto";
import { getPlatformConfig } from "@/lib/platform-config";
import { getMemberBusyIntervals } from "@/lib/integrations/google-calendar";
import { sendWhatsappMessage } from "@/lib/integrations/whatsapp";

function isOutsideWorkHours(workStartHour: string, workEndHour: string): boolean {
  // Check current Istanbul local time (UTC+3)
  const nowTr = new Date(Date.now() + 3 * 60 * 60 * 1000);
  const hhmm = `${String(nowTr.getUTCHours()).padStart(2, "0")}:${String(
    nowTr.getUTCMinutes()
  ).padStart(2, "0")}`;
  return hhmm < workStartHour || hhmm >= workEndHour;
}

/**
 * Downloads an inbound WhatsApp audio message via Meta Graph API and transcribes it to Turkish text
 * using Gemini multimodal API when GEMINI_API_KEY is configured.
 */
export async function transcribeWhatsappAudio(params: {
  tenantId: string;
  mediaId: string;
}): Promise<string | null> {
  const geminiKey = await getPlatformConfig("GEMINI_API_KEY");
  if (!geminiKey) return null;

  const wa = await prisma.whatsappAccount.findFirst({
    where: { tenantId: params.tenantId, mode: "LIVE" },
  });
  if (!wa?.encryptedAccessToken) return null;

  try {
    const waToken = decryptSecret(wa.encryptedAccessToken);
    // 1. Get media download URL from Meta
    const metaRes = await fetch(`https://graph.facebook.com/v21.0/${params.mediaId}`, {
      headers: { Authorization: `Bearer ${waToken}` },
    });
    if (!metaRes.ok) return null;
    const metaJson = (await metaRes.json()) as { url?: string; mime_type?: string };
    if (!metaJson.url) return null;

    // 2. Download audio bytes
    const audioRes = await fetch(metaJson.url, {
      headers: { Authorization: `Bearer ${waToken}` },
    });
    if (!audioRes.ok) return null;
    const buf = Buffer.from(await audioRes.arrayBuffer());
    const base64Audio = buf.toString("base64");
    const mimeType = metaJson.mime_type ?? "audio/ogg";

    // 3. Transcribe with Gemini 2.5 Flash
    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
        geminiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  text: "Bu WhatsApp sesli mesajını yalnızca konuşulan Türkçe metin olarak birebir yazıya dök. Ek açıklama ekleme.",
                },
                {
                  inlineData: { mimeType, data: base64Audio },
                },
              ],
            },
          ],
        }),
      }
    );

    if (!geminiRes.ok) return null;
    const gData = (await geminiRes.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const transcript = gData.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    return transcript || null;
  } catch (err) {
    console.error("[WHATSAPP_AUDIO_TRANSCRIBE_ERROR]", err);
    return null;
  }
}

function normalizeTrText(text: string): string {
  return text
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const STOP_WORDS = new Set([
  "icin",
  "hakkinda",
  "bilgi",
  "fiyat",
  "fiyati",
  "ucret",
  "ucreti",
  "kadar",
  "nedir",
  "nasil",
  "randevu",
  "almak",
  "istiyorum",
  "merhaba",
  "selam",
  "iyi",
  "gunler",
]);

export function findMatchingServiceForQuery<
  T extends { id: string; name: string; description?: string | null }
>(inboundText: string, services: T[]): T | null {
  const normQuery = normalizeTrText(inboundText);
  if (!normQuery) return null;
  const queryWords = new Set(normQuery.split(" ").filter((w) => w.length >= 3 && !STOP_WORDS.has(w)));

  let bestMatch: T | null = null;
  let bestScore = 0;

  for (const svc of services) {
    const normName = normalizeTrText(svc.name);
    if (!normName) continue;

    let score = 0;
    if (normQuery.includes(normName)) {
      score += 100 + normName.length;
    } else {
      const nameWords = normName.split(" ").filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
      for (const w of nameWords) {
        if (queryWords.has(w)) score += 10;
      }
      // Require at least one meaningful word match from the service name
      if (score === 0 && svc.description) {
        const descWords = normalizeTrText(svc.description)
          .split(" ")
          .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
        for (const w of descWords) {
          if (queryWords.has(w)) score += 3;
        }
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = svc;
    }
  }

  return bestScore > 0 ? bestMatch : null;
}

export function isGeneralCatalogQuery(inboundText: string): boolean {
  const norm = normalizeTrText(inboundText);
  const triggers = [
    "menu",
    "katalog",
    "fiyat listesi",
    "urunler",
    "hizmetleriniz",
    "neler var",
    "tum hizmet",
  ];
  return triggers.some((t) => norm.includes(t));
}

export function formatServiceSummaryForAi(
  services: Array<{
    id?: string;
    name: string;
    description?: string | null;
    durationMinutes: number;
    isFixedPrice?: boolean;
    priceTry: number;
    infoUrl?: string | null;
  }>
): string {
  return services
    .map((s) => {
      const idPrefix = s.id ? `[ID:${s.id}] ` : "";
      const typeLabel = s.isFixedPrice ? "Sabit Fiyat" : `${s.durationMinutes} dk`;
      const priceLabel = s.priceTry > 0 ? `, ₺${s.priceTry.toLocaleString("tr-TR")}` : "";
      const descLabel = s.description ? ` - ${s.description}` : "";
      const urlLabel = s.infoUrl ? ` | Web: ${s.infoUrl}` : "";
      return `${idPrefix}${s.name} (${typeLabel}${priceLabel}${descLabel})${urlLabel}`;
    })
    .join("; ");
}

/**
 * 7/24 AI WhatsApp Receptionist:
 * Checks tenant.aiAssistantMode (ALWAYS | AFTER_HOURS), reads real Google Calendar + Takwimo availability,
 * and replies warmly in Turkish with available slots and the business's online booking link (/r/[slug]).
 * Optionally includes product/service website info and visual menu/catalog image when enabled.
 */
export async function maybeReplyWithAiReceptionist(params: {
  tenantId: string;
  conversationId: string;
  contactPhoneE164: string;
  contactName: string;
  inboundText: string;
}): Promise<boolean> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: params.tenantId },
    include: {
      services: { where: { isActive: true }, take: 25 },
      memberships: {
        where: { isActive: true },
        include: { user: { select: { name: true } } },
        take: 25,
      },
    },
  });

  if (!tenant || tenant.aiAssistantMode === "OFF") return false;
  if (
    tenant.aiAssistantMode === "AFTER_HOURS" &&
    !isOutsideWorkHours(tenant.workStartHour, tenant.workEndHour)
  ) {
    return false;
  }

  const appUrl =
    (await getPlatformConfig("NEXT_PUBLIC_APP_URL")) ?? "https://takwimo.vercel.app";
  const baseAppUrl = appUrl.replace(/\/$/, "");
  const bookingUrl = `${baseAppUrl}/r/${tenant.slug}`;

  const catalogUrl = tenant.whatsappCatalogEnabled
    ? tenant.whatsappCatalogUrl || tenant.website || null
    : null;
  const menuImageUrl = tenant.whatsappCatalogEnabled
    ? tenant.whatsappMenuImageUrl ||
      (tenant.whatsappMenuImageData ? `${baseAppUrl}/api/public/menu-image/${tenant.slug}` : null)
    : null;

  // Pre-match service to use its real duration when checking team availability
  const preMatchedService = findMatchingServiceForQuery(params.inboundText, tenant.services);
  const slotDurationMinutes = preMatchedService?.durationMinutes ?? 30;

  // Calculate tomorrow's sample free slots across ALL active team members
  // (a slot is available if at least one active team member is free)
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  const dateStr = tomorrow.toISOString().slice(0, 10);
  const freeSlots: string[] = [];

  if (tenant.memberships.length > 0) {
    try {
      const dayStart = new Date(`${dateStr}T${tenant.workStartHour}:00+03:00`);
      const dayEnd = new Date(`${dateStr}T${tenant.workEndHour}:00+03:00`);

      const memberBusyLists = await Promise.all(
        tenant.memberships.map(async (member) => {
          try {
            return await getMemberBusyIntervals({
              tenantId: tenant.id,
              membershipId: member.id,
              dayStart,
              dayEnd,
            });
          } catch {
            return null;
          }
        })
      );

      const validBusyLists = memberBusyLists.filter(
        (list): list is NonNullable<typeof list> => list !== null
      );

      if (validBusyLists.length > 0) {
        const candidateHours = ["10:00", "11:30", "14:00", "15:30", "16:30"];
        for (const hhmm of candidateHours) {
          if (hhmm < tenant.workStartHour || hhmm >= tenant.workEndHour) continue;
          const slotStart = new Date(`${dateStr}T${hhmm}:00+03:00`);
          const slotEnd = new Date(slotStart.getTime() + slotDurationMinutes * 60_000);
          if (slotEnd > dayEnd) continue;

          const hasFreeMember = validBusyLists.some(
            (busy) => !busy.some((b) => b.start < slotEnd && b.end > slotStart)
          );
          if (hasFreeMember) freeSlots.push(hhmm);
        }
      }
    } catch {
      // Ignore calendar check failure in AI helper
    }
  }

  let replyText = "";
  let matchedServiceIdFromAi: string | null = null;
  const geminiKey = await getPlatformConfig("GEMINI_API_KEY");

  if (geminiKey) {
    try {
      const serviceSummary = formatServiceSummaryForAi(tenant.services);

      const systemPrompt = [
        `Sen "${tenant.name}" işletmesinin 7/24 nazik Türkçe WhatsApp randevu ve müşteri bilgi asistanısın.`,
        `Çalışma saatleri: ${tenant.workStartHour} - ${tenant.workEndHour}.`,
        serviceSummary ? `Hizmetler ve Fiyatlar: ${serviceSummary}.` : "",
        catalogUrl ? `Genel Ürün/Hizmet Web Sitesi: ${catalogUrl}` : "",
        tenant.whatsappCatalogEnabled && tenant.whatsappCatalogNote
          ? `Genel Bilgi Notu: ${tenant.whatsappCatalogNote}`
          : "",
        freeSlots.length > 0 ? `Yarın (${dateStr}) için uygun örnek saatler: ${freeSlots.join(", ")}.` : "",
        `Online anında randevu linki: ${bookingUrl}`,
        tenant.aiSystemPrompt ? `İşletme talimatı: ${tenant.aiSystemPrompt}` : "",
        "Kısa, samimi ve net Türkçe yanıt ver (maksimum 3-4 cümle).",
        "Müşteri belirli bir hizmet hakkında bilgi veya fiyat soruyorsa, o hizmetin fiyat/detay bilgisini ve varsa o hizmete ait Web linkini paylaş; ayrıca cevabının EN SONUNA sadece [[SERVICE_ID:<hizmet_id>]] etiketini ekle (sistem bu etiketi temizleyip sadece o hizmetin görselini gönderecektir).",
        "Müşteri belirli bir hizmet sormuyorsa (sadece selamlaşma, adres veya genel saat sorusuysa) [[SERVICE_ID:...]] etiketini KESİNLİKLE ekleme.",
      ]
        .filter(Boolean)
        .join("\n");

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiKey
        )}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: params.inboundText }] }],
          }),
        }
      );

      if (res.ok) {
        const json = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        const rawReply = json.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? "";
        const tagMatch = /\[\[SERVICE_ID:([^\]]+)\]\]/i.exec(rawReply);
        if (tagMatch?.[1]) {
          matchedServiceIdFromAi = tagMatch[1].trim();
        }
        replyText = rawReply.replace(/\[\[SERVICE_ID:[^\]]+\]\]/gi, "").trim();
      }
    } catch (err) {
      console.error("[AI_ASSISTANT_GEMINI_ERROR]", err);
    }
  }

  const matchedService =
    (matchedServiceIdFromAi
      ? tenant.services.find((s) => s.id === matchedServiceIdFromAi) ?? null
      : null) ?? preMatchedService;

  const generalCatalogRequested = !matchedService && isGeneralCatalogQuery(params.inboundText);

  // Smart Turkish fallback if Gemini key is not set or API fails
  if (!replyText) {
    const slotNote =
      freeSlots.length > 0
        ? ` Yarın için ${freeSlots.slice(0, 3).join(", ")} saatlerimiz müsait görünüyor.`
        : "";
    if (matchedService) {
      const priceText =
        matchedService.priceTry > 0
          ? ` fiyatı ₺${matchedService.priceTry.toLocaleString("tr-TR")}${
              matchedService.isFixedPrice ? " (Sabit Fiyat)" : ` (${matchedService.durationMinutes} dk)`
            }`
          : "";
      const descText = matchedService.description ? ` ${matchedService.description}.` : "";
      const svcLinkText = matchedService.infoUrl
        ? ` Detaylı bilgi: ${matchedService.infoUrl}`
        : "";
      replyText = `Merhaba ${params.contactName}! ${matchedService.name}${priceText}.${descText}${svcLinkText}${slotNote} Randevu oluşturmak için: ${bookingUrl}`;
    } else {
      const catalogLinkNote =
        generalCatalogRequested && catalogUrl
          ? ` Ürün ve hizmetlerimiz hakkında detaylı bilgi için web sitemizi inceleyebilirsiniz: ${catalogUrl}`
          : "";
      replyText = `Merhaba ${params.contactName}! ${tenant.name} olarak mesajınızı aldık.${slotNote}${catalogLinkNote} Hemen kendi saatinizi seçip onaylı randevu oluşturmak için linkimize tıklayabilirsiniz: ${bookingUrl}`;
    }
  }

  const dispatch = await sendWhatsappMessage({
    tenantId: params.tenantId,
    toPhoneE164: params.contactPhoneE164,
    type: "TEXT",
    body: replyText,
  });

  if (dispatch.ok) {
    await prisma.message.create({
      data: {
        tenantId: params.tenantId,
        conversationId: params.conversationId,
        waMessageId: dispatch.waMessageId ?? null,
        direction: "OUTBOUND",
        type: "TEXT",
        body: `🤖 ${replyText}`,
        status: dispatch.status,
        isDemo: dispatch.mode === "DEMO",
      },
    });

    // Send ONLY the asked service's image (or general catalog image only when general menu/catalog is asked)
    const serviceImageUrl = matchedService
      ? matchedService.imageUrl ||
        (matchedService.imageData ? `${baseAppUrl}/api/public/service-image/${matchedService.id}` : null)
      : null;

    const imageToSend = serviceImageUrl
      ? {
          url: serviceImageUrl,
          caption: `📋 ${matchedService!.name}${
            matchedService!.priceTry > 0
              ? ` — ₺${matchedService!.priceTry.toLocaleString("tr-TR")}`
              : ""
          }`,
        }
      : generalCatalogRequested && tenant.whatsappCatalogEnabled && menuImageUrl
      ? {
          url: menuImageUrl,
          caption: `📋 ${tenant.name} — Ürün & Hizmet Kataloğu`,
        }
      : null;

    if (imageToSend) {
      const imgDispatch = await sendWhatsappMessage({
        tenantId: params.tenantId,
        toPhoneE164: params.contactPhoneE164,
        type: "IMAGE",
        mediaUrl: imageToSend.url,
        body: imageToSend.caption,
      });
      if (imgDispatch.ok) {
        await prisma.message.create({
          data: {
            tenantId: params.tenantId,
            conversationId: params.conversationId,
            waMessageId: imgDispatch.waMessageId ?? null,
            direction: "OUTBOUND",
            type: "TEXT",
            body: `🖼️ [${imageToSend.caption}] ${imageToSend.url}`,
            status: imgDispatch.status,
            isDemo: imgDispatch.mode === "DEMO",
          },
        });
      }
    }

    await prisma.conversation.update({
      where: { id: params.conversationId },
      data: { lastMessageAt: new Date() },
    });
    return true;
  }

  return false;
}
