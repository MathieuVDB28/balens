import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

// PATCH /api/household/contribution
// body: { householdId: string; contributions: { userId: string; pct: number }[] }
export async function PATCH(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { householdId, contributions } = await req.json() as {
    householdId: string
    contributions: { userId: string; pct: number }[]
  }

  const total = contributions.reduce((s, c) => s + Number(c.pct), 0)
  if (Math.abs(total - 100) > 0.5) {
    return NextResponse.json({ error: `La somme doit être 100% (actuellement ${total.toFixed(1)}%)` }, { status: 400 })
  }

  const supabase = createAdminClient()

  await Promise.all(
    contributions.map((c) =>
      supabase
        .from('household_members')
        .update({ contribution_pct: c.pct })
        .eq('household_id', householdId)
        .eq('user_id', c.userId)
    )
  )

  return NextResponse.json({ success: true })
}
