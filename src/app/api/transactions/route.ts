import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const period = searchParams.get('period') ?? 'thisMonth'

  const now = new Date()
  let from: string
  let to: string

  switch (period) {
    case 'lastMonth':
      from = format(startOfMonth(subMonths(now, 1)), 'yyyy-MM-dd')
      to = format(endOfMonth(subMonths(now, 1)), 'yyyy-MM-dd')
      break
    case 'last3Months':
      from = format(startOfMonth(subMonths(now, 2)), 'yyyy-MM-dd')
      to = format(endOfMonth(now), 'yyyy-MM-dd')
      break
    case 'all':
      from = '2000-01-01'
      to = '2099-12-31'
      break
    default:
      from = format(startOfMonth(now), 'yyyy-MM-dd')
      to = format(endOfMonth(now), 'yyyy-MM-dd')
  }

  try {
    const data = await sql`
      SELECT t.*, row_to_json(c.*) AS category
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      WHERE t.user_id = ${session.user.id}
        AND t.date >= ${from}::date
        AND t.date <= ${to}::date
      ORDER BY t.date DESC
    `
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()

  try {
    const [data] = await sql`
      WITH ins AS (
        INSERT INTO transactions (user_id, type, amount, description, category_id, date, notes, is_recurring, currency)
        VALUES (${session.user.id}, ${body.type}, ${body.amount}, ${body.description}, ${body.category_id}, ${body.date}, ${body.notes ?? null}, ${body.is_recurring ?? false}, ${body.currency ?? 'EUR'})
        RETURNING *
      )
      SELECT ins.*, row_to_json(c.*) AS category
      FROM ins
      JOIN categories c ON ins.category_id = c.id
    `

    if (body.is_recurring && body.frequency) {
      await sql`
        INSERT INTO recurring_transactions (user_id, category_id, type, amount, description, frequency, start_date, next_date, currency)
        VALUES (${session.user.id}, ${body.category_id}, ${body.type}, ${body.amount}, ${body.description}, ${body.frequency}, ${body.date}, ${body.date}, ${body.currency ?? 'EUR'})
      `
    }

    return NextResponse.json(data, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
