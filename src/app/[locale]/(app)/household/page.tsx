import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { HouseholdClient } from '@/components/household/HouseholdClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Household' }

export default async function HouseholdPage({ params }: PageProps<'/[locale]/household'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const supabase = createAdminClient()

  const { data: profile } = await supabase
    .from('profiles')
    .select('household_id, currency')
    .eq('id', userId)
    .single()

  const householdId = profile?.household_id
  const currency = profile?.currency ?? 'EUR'

  if (!householdId) {
    return (
      <HouseholdClient
        household={null} members={[]} userId={userId} locale={locale} currency={currency}
        sharedTransactions={[]} unsettledSplits={[]} householdBudgets={[]}
        consolidatedStats={[]} categories={[]}
      />
    )
  }

  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0]

  const [
    { data: hh },
    { data: mem },
    { data: sharedTxs },
    { data: splits },
    { data: hBudgets },
    { data: cats },
  ] = await Promise.all([
    supabase.from('households').select('*').eq('id', householdId).single(),
    supabase.from('household_members').select('id, user_id, role, contribution_pct, user:users(id, name, email, image)').eq('household_id', householdId),
    supabase
      .from('transactions')
      .select('*, category:categories(name, icon, color), splits:transaction_splits(id, payer_id, debtor_id, amount, is_settled)')
      .eq('household_id', householdId)
      .order('date', { ascending: false })
      .limit(30),
    supabase
      .from('transaction_splits')
      .select('payer_id, debtor_id, amount')
      .eq('household_id', householdId)
      .eq('is_settled', false),
    supabase.from('budget_spending').select('*').eq('household_id', householdId),
    supabase.from('categories').select('id, name, icon, color').eq('type', 'expense').is('user_id', null),
  ])

  const memberIds = (mem ?? []).map((m: Record<string, unknown>) => m.user_id as string)

  // Consolidated stats: all transactions this month per member
  const { data: allTxs } = memberIds.length
    ? await supabase
        .from('transactions')
        .select('amount, type, user_id')
        .in('user_id', memberIds)
        .gte('date', startOfMonth)
    : { data: [] }

  const consolidatedStats = (mem ?? []).map((member: Record<string, unknown>) => {
    const uid = member.user_id as string
    const txs = (allTxs ?? []).filter((t) => t.user_id === uid)
    const income = txs.filter((t) => t.type === 'income').reduce((s, t) => s + Number(t.amount), 0)
    const expenses = txs.filter((t) => t.type === 'expense').reduce((s, t) => s + Number(t.amount), 0)
    return { userId: uid, income, expenses }
  })

  return (
    <HouseholdClient
      household={hh}
      members={(mem ?? []) as never[]}
      userId={userId}
      locale={locale}
      currency={currency}
      sharedTransactions={sharedTxs ?? []}
      unsettledSplits={splits ?? []}
      householdBudgets={hBudgets ?? []}
      consolidatedStats={consolidatedStats}
      categories={cats ?? []}
    />
  )
}
