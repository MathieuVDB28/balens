import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()

  try {
    const [data] = await sql`
      INSERT INTO budgets (user_id, name, amount, currency, period, category_id, alert_threshold, color)
      VALUES (${session.user.id}, ${body.name}, ${body.amount}, ${body.currency ?? 'EUR'}, ${body.period}, ${body.category_id || null}, ${body.alert_threshold ?? 80}, ${body.color ?? '#7C3AED'})
      RETURNING *
    `
    return NextResponse.json({ ...data, spent: 0, remaining: data.amount, percentage: 0 }, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
