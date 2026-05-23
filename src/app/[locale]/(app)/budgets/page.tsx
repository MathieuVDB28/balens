import { auth } from '@/auth'
import sql from '@/lib/db'
import { BudgetsClient } from '@/components/budgets/BudgetsClient'
import type { Metadata } from 'next'
import type { Budget, Category } from '@/types'

export const metadata: Metadata = { title: 'Budgets' }

export default async function BudgetsPage({ params }: PageProps<'/[locale]/budgets'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const [profileRows, budgetsRaw, catRaw] = await Promise.all([
    sql`SELECT currency FROM profiles WHERE id = ${userId}`,
    sql`SELECT * FROM budget_spending WHERE user_id = ${userId}`,
    sql`SELECT * FROM categories WHERE type = 'expense' AND (user_id = ${userId} OR user_id IS NULL)`,
  ])

  const currency = (profileRows[0]?.currency ?? 'EUR') as string
  const budgets: Budget[] = budgetsRaw.map((b: Record<string, unknown>) => ({
    ...b,
    spent: Number(b.spent),
    remaining: Number(b.remaining),
    percentage: Number(b.percentage),
  })) as Budget[]
  const categories = catRaw as unknown as Category[]

  return (
    <BudgetsClient
      initialBudgets={budgets}
      categories={categories}
      currency={currency}
      locale={locale}
      userId={userId}
    />
  )
}
