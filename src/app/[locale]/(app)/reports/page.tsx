import { auth } from '@/auth'
import sql from '@/lib/db'
import { ReportsClient } from '@/components/reports/ReportsClient'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Reports' }

export default async function ReportsPage({ params }: PageProps<'/[locale]/reports'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const [profileRow] = await sql`SELECT currency FROM profiles WHERE id = ${userId}`
  const currency = (profileRow?.currency ?? 'EUR') as string

  const twelveMonthsAgo = format(startOfMonth(subMonths(new Date(), 11)), 'yyyy-MM-dd')

  const rows = await sql`
    SELECT date_trunc('month', date) AS month, type, SUM(amount) AS total
    FROM transactions
    WHERE user_id = ${userId} AND date >= ${twelveMonthsAgo}::date
    GROUP BY date_trunc('month', date), type
    ORDER BY month
  `

  const monthlyData = Array.from({ length: 12 }, (_, i) => {
    const d = subMonths(new Date(), 11 - i)
    const monthKey = format(startOfMonth(d), 'yyyy-MM-dd')

    const income = rows
      .filter((r) => format(new Date(r.month as string), 'yyyy-MM-dd') === monthKey && r.type === 'income')
      .reduce((s, r) => s + Number(r.total), 0)
    const expenses = rows
      .filter((r) => format(new Date(r.month as string), 'yyyy-MM-dd') === monthKey && r.type === 'expense')
      .reduce((s, r) => s + Number(r.total), 0)

    return {
      month: format(d, 'MMM yy'),
      fullMonth: format(d, 'MMMM yyyy'),
      income,
      expenses,
      balance: income - expenses,
      savingsRate: income > 0 ? ((income - expenses) / income) * 100 : 0,
    }
  })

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
