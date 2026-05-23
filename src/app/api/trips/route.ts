import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

const MEMBER_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777', '#0891B2', '#65A30D']

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id

  try {
    const memberRows = await sql`SELECT trip_id FROM trip_members WHERE user_id = ${userId}`
    const tripIds = memberRows.map((r) => r.trip_id as string)
    if (tripIds.length === 0) return NextResponse.json([])

    const data = await sql`
      SELECT t.*,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', tm.id)) FILTER (WHERE tm.id IS NOT NULL), '[]'::json) AS members,
        COALESCE(json_agg(DISTINCT jsonb_build_object('amount', te.amount)) FILTER (WHERE te.id IS NOT NULL), '[]'::json) AS expenses
      FROM trips t
      LEFT JOIN trip_members tm ON tm.trip_id = t.id
      LEFT JOIN trip_expenses te ON te.trip_id = t.id
      WHERE t.id::text = ANY(${tripIds})
      GROUP BY t.id
      ORDER BY t.created_at DESC
    `
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id

  const { name, description, emoji, start_date, end_date, currency } = await req.json()
  if (!name) return NextResponse.json({ error: 'name requis' }, { status: 400 })

  try {
    const [user] = await sql`SELECT name FROM users WHERE id = ${userId}`

    const [trip] = await sql`
      INSERT INTO trips (name, description, emoji, start_date, end_date, created_by, currency)
      VALUES (${name}, ${description || null}, ${emoji ?? '✈️'}, ${start_date || null}, ${end_date || null}, ${userId}, ${currency ?? 'EUR'})
      RETURNING *
    `

    await sql`
      INSERT INTO trip_members (trip_id, user_id, display_name, color, added_by)
      VALUES (${trip.id}, ${userId}, ${user?.name ?? 'Moi'}, ${MEMBER_COLORS[0]}, ${userId})
    `

    return NextResponse.json(trip, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
