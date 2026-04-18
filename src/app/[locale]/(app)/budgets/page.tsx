import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { BudgetsClient } from '@/components/budgets/BudgetsClient'
import type { Metadata } from 'next'
import type { Budget, Category } from '@/types'

export const metadata: Metadata = { title: 'Budgets' }

export default async function BudgetsPage({ params }: PageProps<'/[locale]/budgets'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const supabase = createAdminClient()
  const [{ data: profile }, { data: budgetsRaw }, { data: catRaw }] = await Promise.all([
    supabase.from('profiles').select('currency').eq('id', userId).single(),
    supabase.from('budget_spending').select('*').eq('user_id', userId),
    supabase.from('categories').select('*').eq('type', 'expense').or(`user_id.eq.${userId},user_id.is.null`),
  ])

  const currency = profile?.currency ?? 'EUR'
  const budgets: Budget[] = (budgetsRaw ?? []).map((b: Record<string, unknown>) => ({
    ...b,
    spent: Number(b.spent),
    remaining: Number(b.remaining),
    percentage: Number(b.percentage),
  })) as Budget[]
  const categories = (catRaw ?? []) as Category[]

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
