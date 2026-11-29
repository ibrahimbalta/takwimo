import { NextRequest, NextResponse } from "next/server";
import { getPlatformConfig } from "@/lib/platform-config";
import { runAllCronTasks } from "@/lib/cron-runner";
import { timingSafeCompare } from "@/lib/crypto";

async function isAuthorizedCron(req: NextRequest): Promise<boolean> {
  const secret = await getPlatformConfig("CRON_SECRET");
  if (!secret) {
    return process.env.NODE_ENV !== "production";
  }
  const authHeader = req.headers.get("authorization") ?? "";
  const headerSecret = req.headers.get("x-cron-secret") ?? "";
  const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  return (
    (bearerToken.length > 0 && timingSafeCompare(bearerToken, secret)) ||
    (headerSecret.length > 0 && timingSafeCompare(headerSecret, secret))
  );
}

// Production Cron Worker Endpoint (Vercel Cron / Cloud Scheduler / cron-job.org)
export async function POST(req: NextRequest) {
  if (!(await isAuthorizedCron(req))) {
    return NextResponse.json({ error: "Yetkisiz cron isteği." }, { status: 401 });
  }

  const result = await runAllCronTasks();
  return NextResponse.json({ ok: true, ...result });
}

export async function GET(req: NextRequest) {
  return POST(req);
}
