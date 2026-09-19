import { prisma } from "@/lib/prisma"
import { toAmount } from "@/lib/money"

export type BudgetSummary = {
  income: number
  expenses: number
  balance: number
}

type DateRange = { gte?: Date; lt?: Date }

/**
 * One grouped query in the database instead of shipping every transaction to
 * the browser to be added up there.
 *
 * Personal only: `householdId: null` keeps shared spending out of the personal
 * ledger. What the household spent is the household page's business, and
 * mixing the two makes both numbers unexplainable.
 */
export async function getBudgetSummary(
  userId: string,
  range?: DateRange
): Promise<BudgetSummary> {
  const rows = await prisma.transaction.groupBy({
    by: ["type"],
    where: { userId, householdId: null, ...(range ? { date: range } : {}) },
    _sum: { amount: true },
  })

  const sumOf = (type: string) =>
    toAmount(rows.find((row) => row.type === type)?._sum.amount)

  const income = sumOf("income")
  const expenses = sumOf("expense")

  return { income, expenses, balance: income - expenses }
}

/** The month the given date falls in, as a half-open range. */
export function monthRange(now = new Date()): DateRange {
  const gte = new Date(now.getFullYear(), now.getMonth(), 1)
  const lt = new Date(now.getFullYear(), now.getMonth() + 1, 1)
  return { gte, lt }
}

export type CategoryTotal = {
  id: string
  name: string
  color: string
  total: number
}

/** Top spending categories for a period — the actual "budget summary". */
export async function getTopExpenseCategories(
  userId: string,
  range: DateRange,
  take = 5
): Promise<CategoryTotal[]> {
  const grouped = await prisma.transaction.groupBy({
    by: ["categoryId"],
    where: { userId, householdId: null, type: "expense", date: range },
    _sum: { amount: true },
    orderBy: { _sum: { amount: "desc" } },
    take,
  })

  if (grouped.length === 0) return []

  const categories = await prisma.category.findMany({
    where: { id: { in: grouped.map((row) => row.categoryId) } },
    select: { id: true, name: true, color: true },
  })

  return grouped.flatMap((row) => {
    const category = categories.find((c) => c.id === row.categoryId)
    if (!category) return []
    return [{ ...category, total: toAmount(row._sum.amount) }]
  })
}
