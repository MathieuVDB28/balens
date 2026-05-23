import { auth } from '@/auth'
import sql from '@/lib/db'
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

  const monthStart = format(startOfMonth(new Date()), 'yyyy-MM-dd')
  const monthEnd = format(endOfMonth(new Date()), 'yyyy-MM-dd')

  const [profileRows, txRaw, catRaw] = await Promise.all([
    sql`SELECT currency FROM profiles WHERE id = ${userId}`,
    sql`
      SELECT t.*, row_to_json(c.*) AS category
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ${userId}
        AND t.date >= ${monthStart}::date
        AND t.date <= ${monthEnd}::date
      ORDER BY t.date DESC
    `,
    sql`SELECT * FROM categories WHERE user_id = ${userId} OR user_id IS NULL`,
  ])

  const currency = (profileRows[0]?.currency ?? 'EUR') as string
  const transactions = txRaw as unknown as Transaction[]
  const categories = catRaw as unknown as Category[]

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
