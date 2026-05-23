import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const householdId = req.nextUrl.searchParams.get('householdId')
  if (!householdId) return NextResponse.json({ error: 'Missing householdId' }, { status: 400 })

  try {
    const data = await sql`SELECT * FROM budget_spending WHERE household_id = ${householdId}`
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { householdId, name, amount, period, categoryId, color, alertThreshold } = await req.json()

  try {
    const [data] = await sql`
      INSERT INTO budgets (user_id, household_id, name, amount, currency, period, category_id, color, alert_threshold)
      VALUES (${session.user.id}, ${householdId}, ${name}, ${Number(amount)}, 'EUR', ${period ?? 'monthly'}, ${categoryId || null}, ${color ?? '#7C3AED'}, ${alertThreshold ?? 80})
      RETURNING *
    `
    return NextResponse.json(data, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const id = req.nextUrl.searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 })

  try {
    await sql`DELETE FROM budgets WHERE id = ${id} AND user_id = ${session.user.id}`
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
