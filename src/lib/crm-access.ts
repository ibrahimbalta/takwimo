import { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

/**
 * Contacts visible to a STAFF member:
 * - Contacts with at least one appointment assigned to this staff member
 * - Contacts with at least one conversation assigned to this staff member
 * - Contacts with an unassigned (pool) conversation
 */
export function staffContactScopeFilter(membershipId: string): Prisma.ContactWhereInput {
  return {
    OR: [
      { appointments: { some: { assignedMembershipId: membershipId } } },
      { conversations: { some: { assignedMembershipId: membershipId } } },
      { conversations: { some: { assignedMembershipId: null } } },
    ],
  };
}

/**
 * Verifies whether a STAFF member has access to a specific contact within their tenant.
 */
export async function assertStaffCanAccessContact(
  tenantId: string,
  contactId: string,
  membershipId: string
): Promise<boolean> {
  const [ownAppt, ownConv] = await Promise.all([
    prisma.appointment.findFirst({
      where: { tenantId, contactId, assignedMembershipId: membershipId },
      select: { id: true },
    }),
    prisma.conversation.findFirst({
      where: {
        tenantId,
        contactId,
        OR: [{ assignedMembershipId: membershipId }, { assignedMembershipId: null }],
      },
      select: { id: true },
    }),
  ]);
  return Boolean(ownAppt || ownConv);
}
