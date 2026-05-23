import { auth } from '@/auth'
import sql from '@/lib/db'
import { BalanceCard } from '@/components/dashboard/BalanceCard'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { SpendingChart } from '@/components/dashboard/SpendingChart'
import { CategoryDonut } from '@/components/dashboard/CategoryDonut'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { BudgetOverview } from '@/components/dashboard/BudgetOverview'
import { Wallet, PiggyBank, TrendingUp } from 'lucide-react'
import type { Metadata } from 'next'
import type { Transaction, Budget } from '@/types'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'

export const metadata: Metadata = { title: 'Dashboard' }

function buildChartData(transactions: Transaction[]) {
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = subMonths(new Date(), 5 - i)
    return {
      month: format(d, 'MMM'),
      start: startOfMonth(d),
      end: endOfMonth(d),
      income: 0,
      expenses: 0,
    }
  })

  for (const tx of transactions) {
    const date = new Date(tx.date)
    const bucket = months.find((m) => date >= m.start && date <= m.end)
    if (!bucket) continue
    if (tx.type === 'income') bucket.income += Number(tx.amount)
    else if (tx.type === 'expense') bucket.expenses += Number(tx.amount)
  }

  return months.map(({ month, income, expenses }) => ({ month, income, expenses }))
}

export default async function DashboardPage({ params }: PageProps<'/[locale]/dashboard'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const now = new Date()
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd')
  const sixMonthsAgo = format(subMonths(now, 5), 'yyyy-MM-01')

  const [profileRows, allTransactions, budgetsRaw, investments] = await Promise.all([
    sql`SELECT currency FROM profiles WHERE id = ${userId}`,
    sql`
      SELECT t.*, row_to_json(c.*) AS category,
        COALESCE(
          json_agg(json_build_object('amount', ts.amount)) FILTER (WHERE ts.id IS NOT NULL),
          '[]'::json
        ) AS splits
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      LEFT JOIN transaction_splits ts ON ts.transaction_id = t.id
      WHERE t.user_id = ${userId} AND t.date >= ${sixMonthsAgo}::date
      GROUP BY t.id, c.id
      ORDER BY t.date DESC
    `,
    sql`SELECT * FROM budget_spending WHERE user_id = ${userId}`,
    sql`SELECT quantity, purchase_price, current_price FROM investments WHERE user_id = ${userId}`,
  ])

  const currency = (profileRows[0]?.currency ?? 'EUR') as string

  type TxWithSplits = Transaction & { splits?: { amount: number }[] }
  const transactions = allTransactions as unknown as TxWithSplits[]

  function effectiveAmount(tx: TxWithSplits): number {
    if (!tx.household_id) return Number(tx.amount)
    const debtorTotal = (tx.splits ?? []).reduce((s, sp) => s + Number(sp.amount), 0)
    return Math.max(0, Number(tx.amount) - debtorTotal)
  }

  const thisMonth = transactions.filter((t) => t.date >= monthStart && t.date <= monthEnd)
  const monthlyIncome = thisMonth.filter((t) => t.type === 'income').reduce((s, t) => s + effectiveAmount(t), 0)
  const monthlyExpenses = thisMonth.filter((t) => t.type === 'expense').reduce((s, t) => s + effectiveAmount(t), 0)
  const balance = monthlyIncome - monthlyExpenses
  const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0

  const chartData = buildChartData(
    transactions.map((tx) => ({ ...tx, amount: effectiveAmount(tx) })) as Transaction[]
  )

  const categoryMap = new Map<string, { name: string; amount: number; color: string; icon: string }>()
  for (const tx of thisMonth.filter((t) => t.type === 'expense')) {
    const cat = tx.category
    if (!cat) continue
    const amt = effectiveAmount(tx)
    if (amt <= 0) continue
    const existing = categoryMap.get(cat.id)
    if (existing) existing.amount += amt
    else categoryMap.set(cat.id, { name: cat.name, amount: amt, color: cat.color, icon: cat.icon })
  }
  const categoryData = [...categoryMap.values()].sort((a, b) => b.amount - a.amount)

  const budgets: Budget[] = budgetsRaw.map((b: Record<string, unknown>) => ({
    ...b,
    spent: Number(b.spent),
    remaining: Number(b.remaining),
    percentage: Number(b.percentage),
  })) as Budget[]

  const portfolioValue = investments.reduce(
    (s, i: Record<string, unknown>) => s + Number(i.quantity) * Number(i.current_price),
    0
  )

  const recentTransactions = transactions.slice(0, 8)
  const name = session?.user?.name?.split(' ')[0] ?? 'there'

  return (
    <div className="space-y-6 max-w-6xl">
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">
          Hey, {name} 👋
        </h1>
        <p className="text-muted-foreground mt-0.5">
          Here's your financial overview for {format(now, 'MMMM yyyy')}
        </p>
      </div>

      <BalanceCard
        balance={balance}
        monthlyIncome={monthlyIncome}
        monthlyExpenses={monthlyExpenses}
        currency={currency}
        locale={locale}
        savingsRate={savingsRate}
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatsCard
          title="Savings rate"
          value={`${savingsRate.toFixed(1)}%`}
          icon={<PiggyBank size={18} className="text-primary" />}
          delay={0.1}
        />
        <StatsCard
          title="Portfolio"
          value={portfolioValue > 0 ? `€${(portfolioValue / 1000).toFixed(1)}k` : '—'}
          icon={<TrendingUp size={18} className="text-investment" />}
          delay={0.15}
        />
        <StatsCard
          title="Budgets on track"
          value={`${budgets.filter((b) => (b.percentage ?? 0) < 80).length}/${budgets.length}`}
          icon={<Wallet size={18} className="text-income" />}
          delay={0.2}
        />
      </div>

      <div className="grid lg:grid-cols-5 gap-4">
        <div className="lg:col-span-3">
          <SpendingChart data={chartData} currency={currency} locale={locale} />
        </div>
        <div className="lg:col-span-2">
          <CategoryDonut
            data={categoryData}
            currency={currency}
            locale={locale}
            total={monthlyExpenses}
          />
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <RecentTransactions
          transactions={recentTransactions}
          currency={currency}
          locale={locale}
        />
        <BudgetOverview budgets={budgets} currency={currency} locale={locale} />
      </div>
    </div>
  )
}
