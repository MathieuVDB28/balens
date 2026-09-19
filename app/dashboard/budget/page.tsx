import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import { getBudgetSummary } from "@/lib/budget"
import {
  DEFAULT_PAGE_SIZE,
  serializeTransaction,
  transactionSelect,
} from "@/lib/transactions"
import BudgetClient from "./BudgetClient"

export default async function BudgetPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth")

  const userId = session.user.id

  // Totals come from a grouped query, the list comes back one page at a time.
  // Neither one requires the browser to hold the whole history.
  const [summary, rows, categories] = await Promise.all([
    getBudgetSummary(userId),
    prisma.transaction.findMany({
      // Shared transactions belong to the household page, not here.
      where: { userId, householdId: null },
      select: transactionSelect,
      orderBy: [{ date: "desc" }, { id: "desc" }],
      take: DEFAULT_PAGE_SIZE + 1,
    }),
    prisma.category.findMany({
      // Household categories carry userId: null, so this is personal by nature.
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, type: true, color: true, icon: true },
    }),
  ])

  const hasMore = rows.length > DEFAULT_PAGE_SIZE
  const page = hasMore ? rows.slice(0, DEFAULT_PAGE_SIZE) : rows

  return (
    <BudgetClient
      summary={summary}
      initialTransactions={page.map(serializeTransaction)}
      initialCursor={hasMore ? page[page.length - 1].id : null}
      initialCategories={categories}
    />
  )
}
