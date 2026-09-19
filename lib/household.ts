import { createHash, randomBytes } from "crypto"
import { Prisma } from "@prisma/client"
import { prisma } from "@/lib/prisma"
import { toAmount } from "@/lib/money"

export const ROLES = ["admin", "member"] as const
export type Role = (typeof ROLES)[number]

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value)
}

/** Invitations are worth little after a week, and a lot to an old mailbox. */
export const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000

/**
 * The raw token travels in the email link; only its hash is stored. A read of
 * the table therefore doesn't yield usable invitations. SHA-256 with no salt is
 * right here and wrong for passwords: the input is 32 random bytes, so there is
 * no dictionary to run against it.
 */
export function createInvitationToken() {
  const token = randomBytes(32).toString("base64url")
  return { token, tokenHash: hashInvitationToken(token) }
}

export function hashInvitationToken(token: string): string {
  return createHash("sha256").update(token).digest("hex")
}

export type Membership = { householdId: string; role: Role }

/** The caller's membership, or null when they don't belong to the household. */
export async function getMembership(
  userId: string,
  householdId: string
): Promise<Membership | null> {
  const member = await prisma.householdMember.findUnique({
    where: { householdId_userId: { householdId, userId } },
    select: { householdId: true, role: true },
  })

  if (!member) return null
  return { householdId: member.householdId, role: member.role as Role }
}

/** Every household the user belongs to, most recently joined first. */
export async function getMemberships(userId: string) {
  return prisma.householdMember.findMany({
    where: { userId },
    orderBy: { joinedAt: "desc" },
    select: {
      role: true,
      joinedAt: true,
      household: {
        select: {
          id: true,
          name: true,
          createdAt: true,
          _count: { select: { members: true } },
        },
      },
    },
  })
}

export type MemberSummary = {
  id: string
  userId: string
  firstName: string
  email: string
  role: Role
  joinedAt: string
}

export type MemberBalance = {
  userId: string
  firstName: string
  /** Expenses this member paid for the household. */
  paid: number
  /** The part of household expenses assigned to them. */
  owed: number
  /** paid − owed. Positive: the household owes them. */
  balance: number
}

export type Settlement = {
  fromUserId: string
  fromName: string
  toUserId: string
  toName: string
  amount: number
}

/**
 * Who owes whom, in as few transfers as the balances allow: the biggest debtor
 * pays the biggest creditor, repeat. It doesn't try to be optimal — it tries to
 * be short and obviously correct, which is what someone settling up wants.
 */
export function settle(balances: MemberBalance[]): Settlement[] {
  const debtors = balances
    .filter((b) => b.balance < -0.005)
    .map((b) => ({ ...b, remaining: -b.balance }))
    .sort((a, b) => b.remaining - a.remaining)
  const creditors = balances
    .filter((b) => b.balance > 0.005)
    .map((b) => ({ ...b, remaining: b.balance }))
    .sort((a, b) => b.remaining - a.remaining)

  const transfers: Settlement[] = []
  let i = 0
  let j = 0

  while (i < debtors.length && j < creditors.length) {
    const debtor = debtors[i]
    const creditor = creditors[j]
    const amount = Math.min(debtor.remaining, creditor.remaining)

    if (amount > 0.005) {
      transfers.push({
        fromUserId: debtor.userId,
        fromName: debtor.firstName,
        toUserId: creditor.userId,
        toName: creditor.firstName,
        amount: Math.round(amount * 100) / 100,
      })
    }

    debtor.remaining -= amount
    creditor.remaining -= amount
    if (debtor.remaining <= 0.005) i += 1
    if (creditor.remaining <= 0.005) j += 1
  }

  return transfers
}

export type HouseholdOverview = {
  id: string
  name: string
  role: Role
  members: MemberSummary[]
  summary: { income: number; expenses: number; balance: number }
  balances: MemberBalance[]
  settlements: Settlement[]
}

/**
 * Everything the household page shows, computed in the database rather than by
 * shipping every shared transaction to the browser.
 */
export async function getHouseholdOverview(
  householdId: string,
  role: Role
): Promise<HouseholdOverview | null> {
  const household = await prisma.household.findUnique({
    where: { id: householdId },
    select: {
      id: true,
      name: true,
      members: {
        orderBy: { joinedAt: "asc" },
        select: {
          id: true,
          role: true,
          joinedAt: true,
          user: { select: { id: true, firstName: true, email: true } },
        },
      },
    },
  })

  if (!household) return null

  const [totals, paidRows, owedRows] = await Promise.all([
    prisma.transaction.groupBy({
      by: ["type"],
      where: { householdId },
      _sum: { amount: true },
    }),
    // What each member put in, on expenses only — income isn't a debt.
    prisma.transaction.groupBy({
      by: ["userId"],
      where: { householdId, type: "expense" },
      _sum: { amount: true },
    }),
    prisma.transactionShare.groupBy({
      by: ["userId"],
      where: { transaction: { householdId, type: "expense" } },
      _sum: { amount: true },
    }),
  ])

  const sumOf = (type: string) =>
    toAmount(totals.find((row) => row.type === type)?._sum.amount)
  const income = sumOf("income")
  const expenses = sumOf("expense")

  const members: MemberSummary[] = household.members.map((member) => ({
    id: member.id,
    userId: member.user.id,
    firstName: member.user.firstName,
    email: member.user.email,
    role: member.role as Role,
    joinedAt: member.joinedAt.toISOString(),
  }))

  const balances: MemberBalance[] = members.map((member) => {
    const paid = toAmount(
      paidRows.find((row) => row.userId === member.userId)?._sum.amount
    )
    const owed = toAmount(
      owedRows.find((row) => row.userId === member.userId)?._sum.amount
    )
    return {
      userId: member.userId,
      firstName: member.firstName,
      paid,
      owed,
      balance: Math.round((paid - owed) * 100) / 100,
    }
  })

  return {
    id: household.id,
    name: household.name,
    role,
    members,
    summary: { income, expenses, balance: income - expenses },
    balances,
    settlements: settle(balances),
  }
}

/**
 * Splits an amount between members so the parts add up to the total exactly.
 * Dividing 10,00 € three ways gives 3,34 / 3,33 / 3,33 — the remaining cents go
 * to the first members rather than vanishing.
 */
export function splitEvenly(
  amount: Prisma.Decimal,
  userIds: string[]
): { userId: string; amount: Prisma.Decimal }[] {
  if (userIds.length === 0) return []

  const totalCents = amount.times(100).round().toNumber()
  const base = Math.floor(totalCents / userIds.length)
  let remainder = totalCents - base * userIds.length

  return userIds.map((userId) => {
    const cents = base + (remainder > 0 ? 1 : 0)
    if (remainder > 0) remainder -= 1
    return { userId, amount: new Prisma.Decimal(cents).dividedBy(100) }
  })
}
