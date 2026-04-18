import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { InvestmentsClient } from '@/components/investments/InvestmentsClient'
import type { Metadata } from 'next'
import type { Investment } from '@/types'

export const metadata: Metadata = { title: 'Investments' }

export default async function InvestmentsPage({ params }: PageProps<'/[locale]/investments'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const supabase = createAdminClient()
  const [{ data: profile }, { data: investmentsRaw }] = await Promise.all([
    supabase.from('profiles').select('currency').eq('id', userId).single(),
    supabase.from('investments').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
  ])

  const currency = profile?.currency ?? 'EUR'
  const investments: Investment[] = (investmentsRaw ?? []).map((inv: Record<string, unknown>) => ({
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
