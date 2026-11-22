import { describe, it, expect } from "vitest";
import { buildWhatsappCloudPayload } from "@/lib/integrations/whatsapp";
import {
  formatServiceSummaryForAi,
  findMatchingServiceForQuery,
  isGeneralCatalogQuery,
} from "@/lib/ai-assistant";
import { prisma } from "@/lib/prisma";

describe("Fixed-price Services & Per-Service WhatsApp Media / Catalog", () => {
  it("builds Meta WhatsApp Cloud API image payload with caption", () => {
    const payload = buildWhatsappCloudPayload({
      toPhoneE164: "+90 555 123 45 67",
      type: "IMAGE",
      body: "Örnek İşletme — Ürün & Hizmet Kataloğu",
      mediaUrl: "https://takwimo.vercel.app/api/public/service-image/svc_123",
    });

    expect(payload).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "905551234567",
      type: "image",
      image: {
        link: "https://takwimo.vercel.app/api/public/service-image/svc_123",
        caption: "Örnek İşletme — Ürün & Hizmet Kataloğu",
      },
    });
  });

  it("formats timed and fixed-price services accurately with infoUrl for AI assistant", () => {
    const summary = formatServiceSummaryForAi([
      {
        id: "svc_1",
        name: "Bilgisayar Formatı",
        description: "Windows + sürücü kurulumu",
        durationMinutes: 30,
        isFixedPrice: true,
        priceTry: 1000,
        infoUrl: "https://example.com/format",
      },
      {
        id: "svc_2",
        name: "Ön Görüşme",
        description: null,
        durationMinutes: 45,
        isFixedPrice: false,
        priceTry: 500,
        infoUrl: null,
      },
    ]);

    expect(summary).toContain("[ID:svc_1] Bilgisayar Formatı (Sabit Fiyat");
    expect(summary).toContain("1.000");
    expect(summary).toContain("Web: https://example.com/format");
    expect(summary).not.toContain("Bilgisayar Formatı (30 dk");
    expect(summary).toContain("[ID:svc_2] Ön Görüşme (45 dk");
  });

  it("matches only the asked service and avoids sending media on unrelated greetings", () => {
    const services = [
      { id: "svc_nb", name: "Notebook Tamiri", description: "Anakart ve klavye onarımı" },
      { id: "svc_tel", name: "Telefon Tamiri", description: "Ekran ve batarya değişimi" },
    ];

    expect(findMatchingServiceForQuery("Notebook tamiri fiyatı ne kadar?", services)?.id).toBe(
      "svc_nb"
    );
    expect(findMatchingServiceForQuery("Telefon ekran değişimi yapıyor musunuz?", services)?.id).toBe(
      "svc_tel"
    );
    expect(findMatchingServiceForQuery("Merhaba yarın saat 14:00 müsait mi?", services)).toBeNull();

    expect(isGeneralCatalogQuery("Menünüzü ve fiyat listesini alabilir miyim?")).toBe(true);
    expect(isGeneralCatalogQuery("Merhaba kolay gelsin")).toBe(false);
  });

  it("persists per-service infoUrl, imageUrl, and isFixedPrice in Prisma", async () => {
    const slug = `test-svc-${Date.now()}`;
    const tenant = await prisma.tenant.create({
      data: {
        name: "Test Servis İşletmesi",
        slug,
        whatsappCatalogEnabled: true,
        whatsappCatalogUrl: "https://example.com/menu",
        whatsappMenuImageUrl: "https://example.com/menu.jpg",
      },
    });

    try {
      const fixedService = await prisma.service.create({
        data: {
          tenantId: tenant.id,
          name: "Bilgisayar Formatı",
          description: "Tam kurulum",
          durationMinutes: 30,
          isFixedPrice: true,
          priceTry: 1000,
          depositTry: 0,
          infoUrl: "https://example.com/bilgisayar-formati",
          imageUrl: "https://example.com/format.jpg",
        },
      });

      expect(fixedService.isFixedPrice).toBe(true);
      expect(fixedService.priceTry).toBe(1000);
      expect(fixedService.infoUrl).toBe("https://example.com/bilgisayar-formati");
      expect(fixedService.imageUrl).toBe("https://example.com/format.jpg");
    } finally {
      await prisma.tenant.delete({ where: { id: tenant.id } });
    }
  });
});
