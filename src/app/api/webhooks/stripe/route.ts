import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getPlatformConfig } from "@/lib/platform-config";
import { getPlanById } from "@/lib/plans";
import { timingSafeCompare } from "@/lib/crypto";
import { recordAuditLog } from "@/lib/audit";

function verifyStripeSignature(rawBody: string, sigHeader: string | null, secret: string): boolean {
  if (!sigHeader) return false;
  const parts = sigHeader.split(",").map((p) => p.trim());
  const timestamp = parts.find((p) => p.startsWith("t="))?.slice(2);
  const v1 = parts.find((p) => p.startsWith("v1="))?.slice(3);
  if (!timestamp || !v1) return false;

  // Reject stale webhooks (>5 minutes)
  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum) || Math.abs(Math.floor(Date.now() / 1000) - tsNum) > 300) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return timingSafeCompare(v1, expected);
}

/**
 * Stripe Webhook Receiver:
 * Activates the tenant's subscription plan upon verified checkout.session.completed.
 */
export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const webhookSecret = await getPlatformConfig("STRIPE_WEBHOOK_SECRET");
  if (!webhookSecret) {
    return NextResponse.json({ error: "STRIPE_WEBHOOK_SECRET eksik." }, { status: 503 });
  }

  const sig = req.headers.get("stripe-signature");
  if (!verifyStripeSignature(rawBody, sig, webhookSecret)) {
    return NextResponse.json({ error: "Geçersiz Stripe imzası." }, { status: 401 });
  }

  let event: {
    type?: string;
    data?: {
      object?: {
        id?: string;
        payment_status?: string;
        metadata?: { tenantId?: string; planTier?: string; userId?: string };
      };
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Geçersiz JSON." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const obj = event.data?.object;
    const tenantId = obj?.metadata?.tenantId;
    const planTier = obj?.metadata?.planTier;
    const userId = obj?.metadata?.userId;

    if (tenantId && planTier && obj?.payment_status === "paid") {
      const plan = getPlanById(planTier);
      const now = new Date();
      const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

      await prisma.$transaction([
        prisma.tenant.update({
          where: { id: tenantId },
          data: {
            planTier: plan.id,
            isSuspended: false,
            subscriptionStartsAt: now,
            subscriptionEndsAt: periodEnd,
          },
        }),
        prisma.paymentTransaction.create({
          data: {
            tenantId,
            planTier: plan.id,
            amountTry: plan.priceUsd,
            currency: "USD",
            provider: "STRIPE",
            providerRef: obj.id ?? `STR-${Date.now()}`,
            status: "PAID",
            periodStart: now,
            periodEnd,
          },
        }),
      ]);

      await recordAuditLog({
        tenantId,
        actorUserId: userId,
        action: "STRIPE_SUBSCRIPTION_ACTIVATED",
        entityType: "TENANT",
        entityId: tenantId,
        metadata: { planTier: plan.id, sessionId: obj.id },
      });
    }
  }

  return NextResponse.json({ received: true });
}
