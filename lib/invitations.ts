import { prisma } from "@/lib/prisma"
import { hashInvitationToken } from "@/lib/household"

export type InvitationView = {
  email: string
  role: string
  householdName: string
  invitedByName: string
  expiresAt: string
  /** Why it can't be accepted, or null when it can. */
  problem: "expired" | "used" | null
}

/**
 * Looks an invitation up by its raw token. Shared by the API route and the
 * /invite page so both describe the same invitation the same way.
 */
export async function readInvitation(
  token: string
): Promise<InvitationView | null> {
  const record = await prisma.householdInvitation.findUnique({
    where: { tokenHash: hashInvitationToken(token) },
    select: {
      email: true,
      role: true,
      expiresAt: true,
      acceptedAt: true,
      household: { select: { name: true } },
      invitedBy: { select: { firstName: true } },
    },
  })

  if (!record) return null

  return {
    email: record.email,
    role: record.role,
    householdName: record.household.name,
    invitedByName: record.invitedBy.firstName,
    expiresAt: record.expiresAt.toISOString(),
    problem: record.acceptedAt
      ? "used"
      : record.expiresAt.getTime() < Date.now()
        ? "expired"
        : null,
  }
}
