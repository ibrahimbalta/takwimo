import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireRole, handleApiError } from "@/lib/tenant-guard";

export async function GET(req: NextRequest) {
  try {
    const session = await requireRole(["OWNER", "ADMIN"]);
    const range = req.nextUrl.searchParams.get("range") ?? "month";
    const branchId = req.nextUrl.searchParams.get("branchId");
    const activeBranchId = branchId && branchId !== "ALL" ? branchId : null;

    const now = new Date();
    const since =
      range === "today"
        ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
        : range === "7d"
        ? new Date(now.getTime() - 7 * 86_400_000)
        : range === "all"
        ? new Date(0)
        : new Date(now.getFullYear(), now.getMonth(), 1);

    const [appointments, packages, members, branches] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          tenantId: session.tenantId,
          startAt: { gte: since },
          status: { in: ["CONFIRMED", "COMPLETED", "RESCHEDULED"] },
          ...(activeBranchId
            ? {
                OR: [
                  { branchId: activeBranchId },
                  { branchId: null, assignedMembership: { branchId: activeBranchId } },
                ],
              }
            : {}),
        },
        select: {
          id: true,
          title: true,
          status: true,
          priceTry: true,
          depositPaidTry: true,
          depositStatus: true,
          startAt: true,
          assignedMembershipId: true,
          contact: { select: { name: true } },
        },
        orderBy: { startAt: "desc" },
      }),
      prisma.customerPackage.findMany({
        where: { tenantId: session.tenantId, createdAt: { gte: since } },
        select: { id: true, name: true, priceTry: true, createdAt: true },
      }),
      prisma.membership.findMany({
        where: {
          tenantId: session.tenantId,
          isActive: true,
          ...(activeBranchId ? { branchId: activeBranchId } : {}),
        },
        select: {
          id: true,
          role: true,
          commissionPct: true,
          user: { select: { name: true, email: true } },
        },
      }),
      prisma.branch.findMany({
        where: { tenantId: session.tenantId },
        select: { id: true, name: true },
        orderBy: { createdAt: "asc" },
      }),
    ]);

    const completedRevenueTry = appointments
      .filter((a) => a.status === "COMPLETED")
      .reduce((sum, a) => sum + (a.priceTry || 0), 0);

    const expectedRevenueTry = appointments.reduce((sum, a) => sum + (a.priceTry || 0), 0);
    const totalDepositsTry = appointments.reduce((sum, a) => sum + (a.depositPaidTry || 0), 0);
    const packageSalesTry = packages.reduce((sum, p) => sum + (p.priceTry || 0), 0);

    const staffBreakdown = members.map((m) => {
      const ownCompleted = appointments.filter(
        (a) => a.assignedMembershipId === m.id && a.status === "COMPLETED"
      );
      const ownRevenue = ownCompleted.reduce((sum, a) => sum + (a.priceTry || 0), 0);
      const commissionTry = Math.round((ownRevenue * (m.commissionPct || 0)) / 100);
      return {
        membershipId: m.id,
        name: m.user.name,
        email: m.user.email,
        role: m.role,
        commissionPct: m.commissionPct,
        completedCount: ownCompleted.length,
        revenueTry: ownRevenue,
        commissionTry,
      };
    });

    const totalCommissionTry = staffBreakdown.reduce((sum, s) => sum + s.commissionTry, 0);

    return NextResponse.json({
      range,
      branches,
      summary: {
        completedRevenueTry,
        expectedRevenueTry,
        totalDepositsTry,
        packageSalesTry,
        totalCommissionTry,
        netAfterCommissionTry: completedRevenueTry + packageSalesTry - totalCommissionTry,
        completedCount: appointments.filter((a) => a.status === "COMPLETED").length,
        totalCount: appointments.length,
      },
      staffBreakdown,
      recentTransactions: appointments.slice(0, 20),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
