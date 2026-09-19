import { Prisma } from "@prisma/client"
import { toAmount } from "@/lib/money"

export const DEFAULT_PAGE_SIZE = 50
export const MAX_PAGE_SIZE = 100

export const transactionSelect = {
  id: true,
  amount: true,
  type: true,
  description: true,
  date: true,
  createdAt: true,
  category: {
    select: {
      id: true,
      name: true,
      color: true,
      icon: true,
      type: true,
    },
  },
} satisfies Prisma.TransactionSelect

export type TransactionRow = Prisma.TransactionGetPayload<{
  select: typeof transactionSelect
}>

/** What the client actually receives: Decimal and Date flattened for JSON. */
export type SerializedTransaction = {
  id: string
  amount: number
  type: string
  description: string
  date: string
  createdAt: string
  category: {
    id: string
    name: string
    color: string
    icon: string | null
    type: string
  }
}

/** Decimal doesn't survive JSON as a number, so convert it at the boundary. */
export function serializeTransaction(
  transaction: TransactionRow
): SerializedTransaction {
  return {
    ...transaction,
    amount: toAmount(transaction.amount),
    date: transaction.date.toISOString(),
    createdAt: transaction.createdAt.toISOString(),
  }
}

/** A shared row also has to say who paid it and how it was divided. */
export const householdTransactionSelect = {
  ...transactionSelect,
  user: { select: { id: true, firstName: true } },
  shares: {
    select: {
      amount: true,
      user: { select: { id: true, firstName: true } },
    },
  },
} satisfies Prisma.TransactionSelect

export type HouseholdTransactionRow = Prisma.TransactionGetPayload<{
  select: typeof householdTransactionSelect
}>

export type SerializedHouseholdTransaction = SerializedTransaction & {
  paidBy: { id: string; firstName: string }
  shares: { userId: string; firstName: string; amount: number }[]
}

export function serializeHouseholdTransaction(
  transaction: HouseholdTransactionRow
): SerializedHouseholdTransaction {
  const { user, shares, ...rest } = transaction
  return {
    ...serializeTransaction(rest),
    paidBy: { id: user.id, firstName: user.firstName },
    shares: shares.map((share) => ({
      userId: share.user.id,
      firstName: share.user.firstName,
      amount: toAmount(share.amount),
    })),
  }
}
