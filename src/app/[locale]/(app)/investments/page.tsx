import { auth } from '@/auth'
import sql from '@/lib/db'
import { InvestmentsClient } from '@/components/investments/InvestmentsClient'
import type { Metadata } from 'next'
import type { Investment } from '@/types'

export const metadata: Metadata = { title: 'Investments' }

export default async function InvestmentsPage({ params }: PageProps<'/[locale]/investments'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const [profileRows, investmentsRaw] = await Promise.all([
    sql`SELECT currency FROM profiles WHERE id = ${userId}`,
    sql`SELECT * FROM investments WHERE user_id = ${userId} ORDER BY created_at DESC`,
  ])

  const currency = (profileRows[0]?.currency ?? 'EUR') as string
  const investments: Investment[] = investmentsRaw.map((inv: Record<string, unknown>) => ({
    ...inv,
    current_value: Number(inv.quantity) * Number(inv.current_price),
    gain_loss: (Number(inv.current_price) - Number(inv.purchase_price)) * Number(inv.quantity),
    gain_loss_percent:
      ((Number(inv.current_price) - Number(inv.purchase_price)) / Number(inv.purchase_price)) * 100,
  })) as Investment[]

  return (
    <InvestmentsClient
      initialInvestments={investments}
      currency={currency}
      locale={locale}
      userId={userId}
    />
  )
}
