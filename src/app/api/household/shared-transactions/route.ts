import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const householdId = req.nextUrl.searchParams.get('householdId')
  if (!householdId) return NextResponse.json({ error: 'Missing householdId' }, { status: 400 })

  try {
    const data = await sql`
      SELECT t.*,
        json_build_object('name', c.name, 'icon', c.icon, 'color', c.color) AS category,
        json_build_object('id', u.id, 'name', u.name, 'image', u.image) AS creator,
        COALESCE(
          json_agg(
            json_build_object('id', ts.id, 'debtor_id', ts.debtor_id, 'amount', ts.amount, 'is_settled', ts.is_settled,
              'user', json_build_object('id', du.id, 'name', du.name, 'image', du.image))
          ) FILTER (WHERE ts.id IS NOT NULL),
          '[]'::json
        ) AS splits
      FROM transactions t
      JOIN categories c ON t.category_id = c.id
      JOIN users u ON t.user_id = u.id
      LEFT JOIN transaction_splits ts ON ts.transaction_id = t.id
      LEFT JOIN users du ON ts.debtor_id = du.id
      WHERE t.household_id = ${householdId}
      GROUP BY t.id, c.name, c.icon, c.color, u.id, u.name, u.image
      ORDER BY t.date DESC
      LIMIT 50
    `
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { householdId, description, amount, categoryId, date, paidBy, splits, isRecurring, frequency } = await req.json()

  try {
    const [tx] = await sql`
      INSERT INTO transactions (user_id, household_id, type, amount, currency, description, category_id, date, is_recurring)
      VALUES (${paidBy}, ${householdId}, 'expense', ${Number(amount)}, 'EUR', ${description}, ${categoryId}, ${date ?? new Date().toISOString().split('T')[0]}, ${isRecurring ?? false})
      RETURNING *
    `

    const splitRows = (splits as { userId: string; amount: number }[])
      .filter((s) => s.userId !== paidBy && s.amount > 0)
      .map((s) => ({
        transaction_id: tx.id,
        household_id: householdId,
        payer_id: paidBy,
        debtor_id: s.userId,
        amount: Number(s.amount),
      }))

    if (splitRows.length > 0) {
      await sql`INSERT INTO transaction_splits ${sql(splitRows)}`
    }

    if (isRecurring && frequency) {
      await sql`
        INSERT INTO recurring_transactions (user_id, category_id, type, amount, description, frequency, start_date, next_date, currency)
        VALUES (${paidBy}, ${categoryId}, 'expense', ${Number(amount)}, ${description}, ${frequency}, ${date ?? new Date().toISOString().split('T')[0]}, ${date ?? new Date().toISOString().split('T')[0]}, 'EUR')
      `
    }

    return NextResponse.json(tx, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
