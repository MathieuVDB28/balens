import { auth } from '@/auth'
import sql from '@/lib/db'
import { HouseholdClient } from '@/components/household/HouseholdClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Household' }

export default async function HouseholdPage({ params }: PageProps<'/[locale]/household'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const [profileRow] = await sql`SELECT household_id, currency FROM profiles WHERE id = ${userId}`
  const householdId = profileRow?.household_id as string | null
  const currency = (profileRow?.currency ?? 'EUR') as string

  if (!householdId) {
    return (
      <HouseholdClient
        household={null} members={[]} userId={userId} locale={locale} currency={currency}
        sharedTransactions={[]} unsettledSplits={[]} householdBudgets={[]}
        consolidatedStats={[]} categories={[]}
      />
    )
  }

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  const startOfMonthStr = startOfMonth.toISOString().split('T')[0]

  const [hh, mem, sharedTxs, splits, hBudgets, cats] = await Promise.all([
    sql`SELECT * FROM households WHERE id = ${householdId}`.then((r) => r[0]),
    sql`
      SELECT hm.id, hm.user_id, hm.role, hm.contribution_pct,
        json_build_object('id', u.id, 'name', u.name, 'email', u.email, 'image', u.image) AS "user"
      FROM household_members hm
      JOIN users u ON hm.user_id = u.id
      WHERE hm.household_id = ${householdId}
    `,
    sql`
      SELECT t.*,
        json_build_object('name', c.name, 'icon', c.icon, 'color', c.color) AS category,
        COALESCE(
          json_agg(json_build_object('id', ts.id, 'payer_id', ts.payer_id, 'debtor_id', ts.debtor_id, 'amount', ts.amount, 'is_settled', ts.is_settled))
          FILTER (WHERE ts.id IS NOT NULL),
          '[]'::json
        ) AS splits
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      LEFT JOIN transaction_splits ts ON ts.transaction_id = t.id
      WHERE t.household_id = ${householdId}
      GROUP BY t.id, c.name, c.icon, c.color
      ORDER BY t.date DESC
      LIMIT 30
    `,
    sql`
      SELECT payer_id, debtor_id, amount
      FROM transaction_splits
      WHERE household_id = ${householdId} AND is_settled = false
    `,
    sql`SELECT * FROM budget_spending WHERE household_id = ${householdId}`,
    sql`SELECT id, name, icon, color FROM categories WHERE type = 'expense' AND user_id IS NULL`,
  ])

  const memberIds = mem.map((m: Record<string, unknown>) => m.user_id as string)

  const allTxs = memberIds.length > 0
    ? await sql`
        SELECT amount, type, user_id
        FROM transactions
        WHERE user_id::text = ANY(${memberIds}) AND date >= ${startOfMonthStr}::date
      `
    : []

  const consolidatedStats = mem.map((member: Record<string, unknown>) => {
    const uid = member.user_id as string
    const txs = allTxs.filter((t) => t.user_id === uid)
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    return { userId: uid, income, expenses }
  })

  return (
    <HouseholdClient
      household={hh}
      members={mem as unknown as never[]}
      userId={userId}
      locale={locale}
      currency={currency}
      sharedTransactions={sharedTxs as unknown as never[]}
      unsettledSplits={splits as unknown as never[]}
      householdBudgets={hBudgets as unknown as never[]}
      consolidatedStats={consolidatedStats}
      categories={cats as unknown as never[]}
    />
  )
}
