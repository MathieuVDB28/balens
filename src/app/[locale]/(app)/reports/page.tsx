import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { ReportsClient } from '@/components/reports/ReportsClient'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'
import type { Metadata } from 'next'
import type { Transaction } from '@/types'

export const metadata: Metadata = { title: 'Reports' }

export default async function ReportsPage({ params }: PageProps<'/[locale]/reports'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const supabase = createAdminClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('currency')
    .eq('id', userId)
    .single()
  const currency = profile?.currency ?? 'EUR'

  // Build 12 months of data
  const monthlyData = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => {
      const d = subMonths(new Date(), 11 - i)
      const from = format(startOfMonth(d), 'yyyy-MM-dd')
      const to = format(endOfMonth(d), 'yyyy-MM-dd')

      const { data: txs } = await supabase
        .from('transactions')
        .select('type, amount, category:categories(name, icon, color)')
        .eq('user_id', userId)
        .gte('date', from)
        .lte('date', to)

      const income = (txs ?? [])
        .filter((t: Record<string, unknown>) => t.type === 'income')
        .reduce((s: number, t: Record<string, unknown>) => s + Number(t.amount), 0)
      const expenses = (txs ?? [])
        .filter((t: Record<string, unknown>) => t.type === 'expense')
        .reduce((s: number, t: Record<string, unknown>) => s + Number(t.amount), 0)

      return {
        month: format(d, 'MMM yy'),
        fullMonth: format(d, 'MMMM yyyy'),
        income,
        expenses,
        balance: income - expenses,
        savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
      }
    })
  )

  return (
    <ReportsClient
      monthlyData={monthlyData}
      currency={currency}
      locale={locale}
      userId={userId}
      userName={session?.user?.name ?? 'User'}
    />
  )
}
