"use client"

import { useRouter } from "next/navigation"
import { formatEur, formatPercent } from "@/lib/format"
import type { BudgetSummary, CategoryTotal } from "@/lib/budget"

interface DashboardClientProps {
  firstName: string
  allTime: BudgetSummary
  month: BudgetSummary
  /** null when there was no income this month to divide by */
  savingsRate: number | null
  topCategories: CategoryTotal[]
}

export default function DashboardClient({
  firstName,
  allTime,
  month,
  savingsRate,
  topCategories,
}: DashboardClientProps) {
  const router = useRouter()

  const handleAddTransaction = () => {
    router.push("/dashboard/budget")
  }

  const monthLabel = new Date().toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  })

  const largestCategory = topCategories[0]?.total ?? 0

  return (
    <div className="p-6 sm:p-8">
      {/* Welcome Section */}
      <div className="mb-8">
        <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-2">
          Hi {firstName} !
        </h1>
        <p className="text-muted-foreground">
          Here&#39;s an overview of your financial situation
        </p>
      </div>

      {/*
        Four real figures, read from the database in the server component above.
        Only the balance is coloured: the labels already say income and
        expenses, so repeating that in red and green adds noise and makes the
        page depend on telling the two apart.
      */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-sm font-medium text-muted-foreground mb-4">
            Total balance
          </h2>
          <p
            className={`amount text-3xl font-bold ${
              allTime.balance >= 0 ? "text-positive" : "text-negative"
            }`}
          >
            {formatEur(allTime.balance)}
          </p>
          <p className="text-sm text-muted-foreground mt-2">All time</p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-sm font-medium text-muted-foreground mb-4">
            Monthly income
          </h2>
          <p className="amount text-3xl font-bold text-foreground">
            {formatEur(month.income)}
          </p>
          <p className="text-sm text-muted-foreground mt-2 capitalize">
            {monthLabel}
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-sm font-medium text-muted-foreground mb-4">
            Monthly expenses
          </h2>
          <p className="amount text-3xl font-bold text-foreground">
            {formatEur(month.expenses)}
          </p>
          <p className="text-sm text-muted-foreground mt-2 capitalize">
            {monthLabel}
          </p>
        </div>

        <div className="bg-card border border-border rounded-xl p-6">
          <h2 className="text-sm font-medium text-muted-foreground mb-4">
            Savings rate
          </h2>
          <p className="amount text-3xl font-bold text-foreground">
            {savingsRate === null ? "—" : formatPercent(savingsRate)}
          </p>
          <p className="text-sm text-muted-foreground mt-2">
            {savingsRate === null ? "No income this month" : "Of your income"}
          </p>
        </div>
      </div>

      {/* Budget Summary */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-xl font-bold text-foreground mb-4">
          Where the money went
        </h2>
        {topCategories.length === 0 ? (
          <div className="text-center py-12">
            <svg
              className="w-16 h-16 text-muted-foreground mx-auto mb-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z"
              />
            </svg>
            <p className="text-muted-foreground">
              No spending recorded this month. Add your income and expenses to
              see where your money goes.
            </p>
            <button
              onClick={handleAddTransaction}
              className="mt-4 bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-3 rounded-lg font-medium transition-all"
            >
              Add transaction
            </button>
          </div>
        ) : (
          <ul className="space-y-3">
            {topCategories.map((category) => (
              <li key={category.id}>
                <div className="flex items-baseline justify-between gap-4 mb-1">
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: category.color }}
                    />
                    <span className="text-foreground truncate">
                      {category.name}
                    </span>
                  </span>
                  <span className="amount font-medium text-foreground shrink-0">
                    {formatEur(category.total)}
                  </span>
                </div>
                {/* the bar repeats the ranking as a length, not just a colour */}
                <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${largestCategory > 0 ? (category.total / largestCategory) * 100 : 0}%`,
                      backgroundColor: category.color,
                    }}
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Quick Actions */}
      <div className="mt-8">
        <h2 className="text-xl font-bold text-foreground mb-4">Quick actions</h2>
        <div className="grid grid-cols-2 gap-4">
          <button
            onClick={handleAddTransaction}
            className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all text-left"
          >
            <svg
              className="w-8 h-8 text-primary mb-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 6v6m0 0v6m0-6h6m-6 0H6"
              />
            </svg>
            <p className="font-medium text-foreground">Add income</p>
            <p className="text-sm text-muted-foreground mt-1">
              Record new income
            </p>
          </button>

          <button
            onClick={handleAddTransaction}
            className="bg-card border border-border rounded-xl p-6 hover:border-primary/50 transition-all text-left"
          >
            <svg
              className="w-8 h-8 text-primary mb-3"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M20 12H4"
              />
            </svg>
            <p className="font-medium text-foreground">Add expense</p>
            <p className="text-sm text-muted-foreground mt-1">Track spending</p>
          </button>
        </div>
      </div>
    </div>
  )
}
