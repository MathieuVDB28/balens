import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { BalanceCard } from '@/components/dashboard/BalanceCard'
import { StatsCard } from '@/components/dashboard/StatsCard'
import { SpendingChart } from '@/components/dashboard/SpendingChart'
import { CategoryDonut } from '@/components/dashboard/CategoryDonut'
import { RecentTransactions } from '@/components/dashboard/RecentTransactions'
import { BudgetOverview } from '@/components/dashboard/BudgetOverview'
import { Wallet, PiggyBank, TrendingUp } from 'lucide-react'
import { formatPercent } from '@/lib/utils'
import type { Metadata } from 'next'
import type { Transaction, Budget } from '@/types'
import { subMonths, startOfMonth, endOfMonth, format } from 'date-fns'

export const metadata: Metadata = { title: 'Dashboard' }

// Generate 6 months of chart data from real transactions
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
  const userId = session?.user?.id

  const supabase = createAdminClient()

  // Fetch profile for currency
  const { data: profile } = await supabase
    .from('profiles')
    .select('currency')
    .eq('id', userId!)
    .single()
  const currency = profile?.currency ?? 'EUR'

  // Current month boundaries
  const now = new Date()
  const monthStart = format(startOfMonth(now), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(now), 'yyyy-MM-dd')

  // Fetch last 6 months of transactions + splits (to compute payer's prorata share)
  const sixMonthsAgo = format(subMonths(now, 5), 'yyyy-MM-01')
  const { data: allTransactions } = await supabase
    .from('transactions')
    .select('*, category:categories(*), splits:transaction_splits(amount)')
    .eq('user_id', userId!)
    .gte('date', sixMonthsAgo)
    .order('date', { ascending: false })

  type TxWithSplits = Transaction & { splits?: { amount: number }[] }
  const transactions = (allTransactions ?? []) as TxWithSplits[]

  // For household transactions, the user paid the full bill but only owes their share.
  // Payer's share = total amount − sum of what other members owe (their splits).
  function effectiveAmount(tx: TxWithSplits): number {
    if (!tx.household_id) return Number(tx.amount)
    const debtorTotal = (tx.splits ?? []).reduce((s, sp) => s + Number(sp.amount), 0)
    return Math.max(0, Number(tx.amount) - debtorTotal)
  }

  // Monthly stats (personal + payer's share of household)
  const thisMonth = transactions.filter(
    (t) => t.date >= monthStart && t.date <= monthEnd
  )
  const monthlyIncome = thisMonth
    .filter((t) => t.type === 'income')
    .reduce((s, t) => s + effectiveAmount(t), 0)
  const monthlyExpenses = thisMonth
    .filter((t) => t.type === 'expense')
    .reduce((s, t) => s + effectiveAmount(t), 0)
  const balance = monthlyIncome - monthlyExpenses
  const savingsRate =
    monthlyIncome > 0 ? ((monthlyIncome - monthlyExpenses) / monthlyIncome) * 100 : 0

  // Chart data — use effective amounts so household expenses appear as the user's share
  const chartData = buildChartData(
    transactions.map((tx) => ({ ...tx, amount: effectiveAmount(tx) })) as Transaction[]
  )

  // Category spending (this month, effective amounts)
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

  // Budgets with spending
  const { data: budgetsRaw } = await supabase
    .from('budget_spending')
    .select('*')
    .eq('user_id', userId!)

  const budgets: Budget[] = (budgetsRaw ?? []).map((b: Record<string, unknown>) => ({
    ...b,
    spent: Number(b.spent),
    remaining: Number(b.remaining),
    percentage: Number(b.percentage),
  })) as Budget[]

  // Portfolio value
  const { data: investments } = await supabase
    .from('investments')
    .select('quantity, purchase_price, current_price')
    .eq('user_id', userId!)
  const portfolioValue = (investments ?? []).reduce(
    (s: number, i: { quantity: number; current_price: number }) => s + i.quantity * i.current_price,
    0
  )

  const recentTransactions = transactions.slice(0, 8)

  const name = session?.user?.name?.split(' ')[0] ?? 'there'

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl lg:text-3xl font-bold">
          Hey, {name} 👋
        </h1>
        <p className="text-muted-foreground mt-0.5">
          Here's your financial overview for {format(now, 'MMMM yyyy')}
        </p>
      </div>

      {/* Balance hero card */}
      <BalanceCard
        balance={balance}
        monthlyIncome={monthlyIncome}
        monthlyExpenses={monthlyExpenses}
        currency={currency}
        locale={locale}
        savingsRate={savingsRate}
      />

      {/* Stats row */}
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

      {/* Charts row */}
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

      {/* Bottom row */}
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
