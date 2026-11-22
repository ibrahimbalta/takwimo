import { describe, it, expect } from "vitest";
import { buildWhatsappCloudPayload } from "@/lib/integrations/whatsapp";
import { formatServiceSummaryForAi } from "@/lib/ai-assistant";
import { prisma } from "@/lib/prisma";

describe("Fixed-price Services & WhatsApp Catalog / Visual Menu", () => {
  it("builds Meta WhatsApp Cloud API image payload with caption", () => {
    const payload = buildWhatsappCloudPayload({
      toPhoneE164: "+90 555 123 45 67",
      type: "IMAGE",
      body: "Örnek İşletme — Ürün & Hizmet Kataloğu",
      mediaUrl: "https://takwimo.vercel.app/api/public/menu-image/ornek-slug",
    });

    expect(payload).toEqual({
      messaging_product: "whatsapp",
      recipient_type: "individual",
      to: "905551234567",
      type: "image",
      image: {
        link: "https://takwimo.vercel.app/api/public/menu-image/ornek-slug",
        caption: "Örnek İşletme — Ürün & Hizmet Kataloğu",
      },
    });
  });

  it("formats timed and fixed-price services accurately for AI assistant", () => {
    const summary = formatServiceSummaryForAi([
      {
        name: "Bilgisayar Formatı",
        description: "Windows + sürücü kurulumu",
        durationMinutes: 30,
        isFixedPrice: true,
        priceTry: 1000,
      },
      {
        name: "Ön Görüşme",
        description: null,
        durationMinutes: 45,
        isFixedPrice: false,
        priceTry: 500,
      },
    ]);

    expect(summary).toContain("Bilgisayar Formatı (Sabit Fiyat");
    expect(summary).toContain("1.000");
    expect(summary).toContain("Windows + sürücü kurulumu");
    expect(summary).not.toContain("Bilgisayar Formatı (30 dk");
    expect(summary).toContain("Ön Görüşme (45 dk");
  });

  it("persists isFixedPrice on Service and whatsappCatalog fields on Tenant", async () => {
    const slug = `test-svc-${Date.now()}`;
    const tenant = await prisma.tenant.create({
      data: {
        name: "Test Servis İşletmesi",
        slug,
        whatsappCatalogEnabled: true,
        whatsappCatalogUrl: "https://example.com/menu",
        whatsappMenuImageUrl: "https://example.com/menu.jpg",
        whatsappCatalogNote: "Tüm ürünlerde %10 indirim",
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
        },
      });

      expect(fixedService.isFixedPrice).toBe(true);
      expect(fixedService.priceTry).toBe(1000);
      expect(tenant.whatsappCatalogEnabled).toBe(true);
      expect(tenant.whatsappCatalogUrl).toBe("https://example.com/menu");
      expect(tenant.whatsappMenuImageUrl).toBe("https://example.com/menu.jpg");
    } finally {
      await prisma.tenant.delete({ where: { id: tenant.id } });
    }
  });
});
