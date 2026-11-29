import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireRole, ApiError, handleApiError } from "@/lib/tenant-guard";
import { getPlanById } from "@/lib/plans";
import { getPlatformConfigMap } from "@/lib/platform-config";

const stripeCheckoutSchema = z.object({
  planTier: z.enum(["PRO", "BUSINESS", "ENTERPRISE"]),
});

/**
 * Creates a Stripe Checkout Session (USD) for international subscriptions.
 * Requires STRIPE_SECRET_KEY in Platform Settings or environment variables.
 */
export async function POST(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"], { allowExpiredSubscription: true });
    const parsed = stripeCheckoutSchema.safeParse(await req.json());
    if (!parsed.success) {
      throw new ApiError(400, "Geçersiz paket seçimi.");
    }

    const cfg = await getPlatformConfigMap(["STRIPE_SECRET_KEY", "NEXT_PUBLIC_APP_URL"]);
    const stripeKey = cfg.STRIPE_SECRET_KEY;
    if (!stripeKey) {
      throw new ApiError(
        503,
        "Stripe ödeme altyapısı henüz yapılandırılmamış (STRIPE_SECRET_KEY eksik).",
        "STRIPE_NOT_CONFIGURED"
      );
    }

    const plan = getPlanById(parsed.data.planTier);
    const baseUrl = (cfg.NEXT_PUBLIC_APP_URL || req.nextUrl.origin).replace(/\/$/, "");

    const body = new URLSearchParams({
      mode: "payment",
      success_url: `${baseUrl}/billing?stripe=success`,
      cancel_url: `${baseUrl}/billing?stripe=cancelled`,
      customer_email: session.email,
      "line_items[0][price_data][currency]": "usd",
      "line_items[0][price_data][unit_amount]": String(plan.priceUsd * 100),
      "line_items[0][price_data][product_data][name]": `TAKWIMO ${plan.nameEn} Plan (30 Days)`,
      "line_items[0][quantity]": "1",
      "metadata[tenantId]": session.tenantId,
      "metadata[planTier]": plan.id,
      "metadata[userId]": session.userId,
    });

    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });

    const stripeJson = (await stripeRes.json()) as { url?: string; error?: { message?: string } };
    if (!stripeRes.ok || !stripeJson.url) {
      throw new ApiError(
        502,
        stripeJson.error?.message ?? "Stripe ödeme oturumu başlatılamadı.",
        "STRIPE_ERROR"
      );
    }

    return NextResponse.json({ ok: true, url: stripeJson.url });
  } catch (err) {
    return handleApiError(err);
  }
}
