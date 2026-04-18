import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { TransactionList } from '@/components/transactions/TransactionList'
import { startOfMonth, endOfMonth, format } from 'date-fns'
import type { Metadata } from 'next'
import type { Transaction, Category } from '@/types'

export const metadata: Metadata = { title: 'Transactions' }

export default async function TransactionsPage({
  params,
}: PageProps<'/[locale]/transactions'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const supabase = createAdminClient()

  const [{ data: profile }, { data: txRaw }, { data: catRaw }] = await Promise.all([
    supabase.from('profiles').select('currency').eq('id', userId).single(),
    supabase
      .from('transactions')
      .select('*, category:categories(*)')
      .eq('user_id', userId)
      .gte('date', format(startOfMonth(new Date()), 'yyyy-MM-dd'))
      .lte('date', format(endOfMonth(new Date()), 'yyyy-MM-dd'))
      .order('date', { ascending: false }),
    supabase.from('categories').select('*').or(`user_id.eq.${userId},user_id.is.null`),
  ])

  const currency = profile?.currency ?? 'EUR'
  const transactions = (txRaw ?? []) as Transaction[]
  const categories = (catRaw ?? []) as Category[]

  return (
    <TransactionList
      initialTransactions={transactions}
      categories={categories}
      currency={currency}
      locale={locale}
      userId={userId}
    />
  )
}
