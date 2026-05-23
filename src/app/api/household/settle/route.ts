import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { debtorId, creditorId, householdId } = await req.json()
  const now = new Date().toISOString()

  try {
    await Promise.all([
      sql`
        UPDATE transaction_splits
        SET is_settled = true, settled_at = ${now}
        WHERE household_id = ${householdId}
          AND payer_id = ${creditorId}
          AND debtor_id = ${debtorId}
          AND is_settled = false
      `,
      sql`
        UPDATE transaction_splits
        SET is_settled = true, settled_at = ${now}
        WHERE household_id = ${householdId}
          AND payer_id = ${debtorId}
          AND debtor_id = ${creditorId}
          AND is_settled = false
      `,
    ])

    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
