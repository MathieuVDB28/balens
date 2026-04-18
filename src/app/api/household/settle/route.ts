import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { debtorId, creditorId, householdId } = await req.json()
  const supabase = createAdminClient()
  const now = new Date().toISOString()

  // Settle A→B and B→A to clear bilateral debts
  await Promise.all([
    supabase
      .from('transaction_splits')
      .update({ is_settled: true, settled_at: now })
      .eq('household_id', householdId)
      .eq('payer_id', creditorId)
      .eq('debtor_id', debtorId)
      .eq('is_settled', false),
    supabase
      .from('transaction_splits')
      .update({ is_settled: true, settled_at: now })
      .eq('household_id', householdId)
      .eq('payer_id', debtorId)
      .eq('debtor_id', creditorId)
      .eq('is_settled', false),
  ])

  return NextResponse.json({ success: true })
}
