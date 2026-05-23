import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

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

  try {
    await Promise.all(
      contributions.map((c) =>
        sql`
          UPDATE household_members
          SET contribution_pct = ${c.pct}
          WHERE household_id = ${householdId} AND user_id = ${c.userId}
        `
      )
    )
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
