import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { prisma } from "@/lib/prisma"
import {
  getBudgetSummary,
  getTopExpenseCategories,
  monthRange,
} from "@/lib/budget"
import DashboardClient from "./DashboardClient"

export default async function DashboardPage() {
  const session = await auth()
  if (!session?.user?.id) redirect("/auth")

  const userId = session.user.id
  const thisMonth = monthRange()

  const [user, allTime, month, topCategories] = await Promise.all([
    // Not session.user.firstName: that one was minted at login and the profile
    // page can have changed it since.
    prisma.user.findUnique({
      where: { id: userId },
      select: { firstName: true },
    }),
    getBudgetSummary(userId),
    getBudgetSummary(userId, thisMonth),
    getTopExpenseCategories(userId, thisMonth),
  ])

  const firstName = user?.firstName || "there"

  // Share of this month's income that wasn't spent. Undefined rather than 0%
  // when there is no income to divide by — a made-up zero is what this page
  // used to show.
  const savingsRate =
    month.income > 0 ? (month.income - month.expenses) / month.income : null

  return (
    <DashboardClient
      firstName={firstName}
      allTime={allTime}
      month={month}
      savingsRate={savingsRate}
      topCategories={topCategories}
    />
  )
}
