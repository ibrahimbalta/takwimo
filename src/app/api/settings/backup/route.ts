import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/tenant-guard";
import { recordAuditLog } from "@/lib/audit";

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\r\n;]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const format = req.nextUrl.searchParams.get("format") === "csv" ? "csv" : "json";

    const [
      tenant,
      branches,
      services,
      team,
      contacts,
      appointments,
      customerPackages,
      waitlistEntries,
      automationRules,
      messageTemplates,
    ] = await Promise.all([
      prisma.tenant.findUnique({
        where: { id: session.tenantId },
        select: {
          id: true,
          name: true,
          slug: true,
          sector: true,
          staffTitle: true,
          phone: true,
          address: true,
          website: true,
          description: true,
          timezone: true,
          workStartHour: true,
          workEndHour: true,
          dataRetentionDays: true,
          planTier: true,
          createdAt: true,
        },
      }),
      prisma.branch.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { createdAt: "asc" },
      }),
      prisma.service.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { createdAt: "asc" },
      }),
      prisma.membership.findMany({
        where: { tenantId: session.tenantId },
        select: {
          id: true,
          role: true,
          isActive: true,
          commissionPct: true,
          branchId: true,
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.contact.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.appointment.findMany({
        where: { tenantId: session.tenantId },
        include: {
          contact: { select: { name: true, phoneE164: true } },
          assignedMembership: {
            select: { user: { select: { name: true } } },
          },
        },
        orderBy: { startAt: "desc" },
      }),
      prisma.customerPackage.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.waitlistEntry.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { createdAt: "desc" },
      }),
      prisma.automationRule.findMany({
        where: { tenantId: session.tenantId },
      }),
      prisma.messageTemplate.findMany({
        where: { tenantId: session.tenantId },
      }),
    ]);

    await recordAuditLog({
      tenantId: session.tenantId,
      actorUserId: session.userId,
      action: "TENANT_BACKUP_EXPORTED",
      entityType: "TENANT",
      entityId: session.tenantId,
      metadata: {
        format,
        contactsCount: contacts.length,
        appointmentsCount: appointments.length,
        servicesCount: services.length,
      },
    });

    const dateStr = new Date().toISOString().slice(0, 10);
    const safeSlug = (tenant?.slug || "isletme").replace(/[^a-z0-9-_]/gi, "-");

    if (format === "csv") {
      const lines: string[] = [];
      lines.push(
        [
          "Kayıt Türü",
          "Ad / Başlık",
          "Telefon / E-posta",
          "Durum",
          "Tarih / Saat",
          "Tutar (TRY)",
          "Uzman / Not",
        ].join(";")
      );

      for (const c of contacts) {
        lines.push(
          [
            "Müşteri",
            c.name,
            c.phoneE164,
            c.anonymizedAt ? "Anonim" : "Aktif",
            c.createdAt.toISOString().slice(0, 10),
            "",
            [c.tags, c.notes].filter(Boolean).join(" | "),
          ]
            .map(escapeCsvCell)
            .join(";")
        );
      }

      for (const a of appointments) {
        lines.push(
          [
            "Randevu",
            `${a.title} - ${a.contact?.name ?? ""}`,
            a.contact?.phoneE164 ?? "",
            a.status,
            a.startAt.toISOString(),
            a.priceTry,
            [a.assignedMembership?.user?.name, a.notes].filter(Boolean).join(" | "),
          ]
            .map(escapeCsvCell)
            .join(";")
        );
      }

      const csvBody = "\uFEFF" + lines.join("\r\n");
      return new NextResponse(csvBody, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="takwimo-yedek-${safeSlug}-${dateStr}.csv"`,
        },
      });
    }

    const payload = {
      exportedAt: new Date().toISOString(),
      version: "1.0",
      tenant,
      branches,
      services,
      team,
      contacts,
      appointments,
      customerPackages,
      waitlistEntries,
      automationRules,
      messageTemplates,
    };

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="takwimo-yedek-${safeSlug}-${dateStr}.json"`,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
