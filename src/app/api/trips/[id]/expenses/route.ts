import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id: tripId } = await params

  const { paidBy, description, amount, currency, category, date, notes, splits } = await req.json()

  if (!paidBy || !description || !amount) {
    return NextResponse.json({ error: 'paidBy, description et amount requis' }, { status: 400 })
  }

  try {
    const [expense] = await sql`
      INSERT INTO trip_expenses (trip_id, paid_by, description, amount, currency, category, date, notes, created_by)
      VALUES (${tripId}, ${paidBy}, ${description}, ${Number(amount)}, ${currency ?? 'EUR'}, ${category ?? 'other'}, ${date ?? new Date().toISOString().split('T')[0]}, ${notes || null}, ${userId})
      RETURNING *
    `

    if (splits?.length > 0) {
      const splitRows = (splits as { memberId: string; amount: number }[])
        .filter((s) => s.amount > 0)
        .map((s) => ({
          expense_id: expense.id,
          trip_id: tripId,
          member_id: s.memberId,
          amount: Math.round(Number(s.amount) * 100) / 100,
        }))

      if (splitRows.length > 0) {
        await sql`INSERT INTO trip_splits ${sql(splitRows)}`
      }
    }

    return NextResponse.json(expense, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id: tripId } = await params
  const expenseId = req.nextUrl.searchParams.get('expenseId')
  if (!expenseId) return NextResponse.json({ error: 'expenseId requis' }, { status: 400 })

  try {
    await sql`DELETE FROM trip_expenses WHERE id = ${expenseId} AND trip_id = ${tripId}`
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
