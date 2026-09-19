import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import {
  getHouseholdOverview,
  getMembership,
  getMemberships,
  type Role,
} from "@/lib/household"
import {
  DEFAULT_PAGE_SIZE,
  householdTransactionSelect,
  serializeHouseholdTransaction,
} from "@/lib/transactions"
import HouseholdClient from "./HouseholdClient"

export default async function HouseholdPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>
}) {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth")

  const userId = session.user.id
  const memberships = await getMemberships(userId)

  const households = memberships.map((membership) => ({
    id: membership.household.id,
    name: membership.household.name,
    role: membership.role as Role,
    memberCount: membership.household._count.members,
  }))

  if (households.length === 0) {
    return <HouseholdClient currentUserId={userId} households={[]} />
  }

  // ?id= picks which household to show; membership is re-checked rather than
  // trusted from the query string.
  const { id } = await searchParams
  const requested = id ? await getMembership(userId, id) : null
  const selectedId = requested?.householdId ?? households[0].id
  const role = requested?.role ?? households[0].role

  const overview = await getHouseholdOverview(selectedId, role)
  if (!overview) redirect("/dashboard/household")

  const [invitations, categories, rows] = await Promise.all([
    prisma.householdInvitation.findMany({
      where: { householdId: selectedId, acceptedAt: null },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        role: true,
        expiresAt: true,
        invitedBy: { select: { firstName: true } },
      },
    }),
    prisma.category.findMany({
      where: { householdId: selectedId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, type: true, color: true, icon: true },
    }),
    prisma.transaction.findMany({
      where: { householdId: selectedId },
      select: householdTransactionSelect,
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: DEFAULT_PAGE_SIZE + 1,
    }),
  ])

  const hasMore = rows.length > DEFAULT_PAGE_SIZE
  const page = hasMore ? rows.slice(0, DEFAULT_PAGE_SIZE) : rows

  return (
    <HouseholdClient
      currentUserId={userId}
      households={households}
      overview={overview}
      invitations={invitations.map((invitation) => ({
        id: invitation.id,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt.toISOString(),
        expired: invitation.expiresAt.getTime() < Date.now(),
        invitedByName: invitation.invitedBy.firstName,
      }))}
      categories={categories}
      transactions={page.map(serializeHouseholdTransaction)}
      hasMore={hasMore}
    />
  )
}
