import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

const MEMBER_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777', '#0891B2', '#65A30D']

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id

  const { code } = await req.json()
  if (!code) return NextResponse.json({ error: 'Code requis' }, { status: 400 })

  try {
    const [trip] = await sql`SELECT id FROM trips WHERE invite_code = ${code.toString().toUpperCase()}`
    if (!trip) return NextResponse.json({ error: 'Code invalide' }, { status: 404 })

    const [existing] = await sql`
      SELECT id FROM trip_members WHERE trip_id = ${trip.id} AND user_id = ${userId}
    `
    if (existing) return NextResponse.json({ error: 'Vous êtes déjà membre de ce voyage' }, { status: 400 })

    const [user] = await sql`SELECT name FROM users WHERE id = ${userId}`
    const existingMembers = await sql`SELECT id FROM trip_members WHERE trip_id = ${trip.id}`
    const color = MEMBER_COLORS[existingMembers.length % MEMBER_COLORS.length]

    await sql`
      INSERT INTO trip_members (trip_id, user_id, display_name, color, added_by)
      VALUES (${trip.id}, ${userId}, ${user?.name ?? 'Membre'}, ${color}, ${userId})
    `

    return NextResponse.json({ tripId: trip.id }, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
