import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params

  try {
    const [trip, members, expenses, settlements] = await Promise.all([
      sql`SELECT * FROM trips WHERE id = ${id}`.then((r) => r[0]),
      sql`SELECT * FROM trip_members WHERE trip_id = ${id} ORDER BY joined_at`,
      sql`
        SELECT te.*,
          COALESCE(
            json_agg(json_build_object('id', ts.id, 'member_id', ts.member_id, 'amount', ts.amount))
            FILTER (WHERE ts.id IS NOT NULL),
            '[]'::json
          ) AS splits
        FROM trip_expenses te
        LEFT JOIN trip_splits ts ON ts.expense_id = te.id
        WHERE te.trip_id = ${id}
        GROUP BY te.id
        ORDER BY te.date DESC
      `,
      sql`SELECT * FROM trip_settlements WHERE trip_id = ${id} ORDER BY created_at DESC`,
    ])

    if (!trip) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json({ trip, members, expenses, settlements })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()

  const allowed = ['name', 'description', 'emoji', 'start_date', 'end_date', 'currency', 'status']
  const update = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)))
  if (Object.keys(update).length === 0) {
    const [trip] = await sql`SELECT * FROM trips WHERE id = ${id}`
    return NextResponse.json(trip)
  }

  try {
    const [data] = await sql`UPDATE trips SET ${sql(update)} WHERE id = ${id} RETURNING *`
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id } = await params

  try {
    const [trip] = await sql`SELECT created_by FROM trips WHERE id = ${id}`
    if (!trip) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    if (trip.created_by !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

    await sql`DELETE FROM trips WHERE id = ${id}`
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
