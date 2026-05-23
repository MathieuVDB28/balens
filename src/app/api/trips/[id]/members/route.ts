import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

const MEMBER_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777', '#0891B2', '#65A30D']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id: tripId } = await params
  const { displayName } = await req.json()

  if (!displayName?.trim()) return NextResponse.json({ error: 'displayName requis' }, { status: 400 })

  try {
    const existingMembers = await sql`SELECT id FROM trip_members WHERE trip_id = ${tripId}`
    const color = MEMBER_COLORS[existingMembers.length % MEMBER_COLORS.length]

    const [data] = await sql`
      INSERT INTO trip_members (trip_id, user_id, display_name, color, added_by)
      VALUES (${tripId}, null, ${displayName.trim()}, ${color}, ${userId})
      RETURNING *
    `
    return NextResponse.json(data, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id: tripId } = await params
  const memberId = req.nextUrl.searchParams.get('memberId')
  if (!memberId) return NextResponse.json({ error: 'memberId requis' }, { status: 400 })

  try {
    await sql`DELETE FROM trip_members WHERE id = ${memberId} AND trip_id = ${tripId}`
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
