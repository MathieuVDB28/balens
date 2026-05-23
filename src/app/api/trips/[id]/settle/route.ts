import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id: tripId } = await params

  const { fromMember, toMember, amount, date, note } = await req.json()

  if (!fromMember || !toMember || !amount) {
    return NextResponse.json({ error: 'fromMember, toMember et amount requis' }, { status: 400 })
  }
  if (fromMember === toMember) {
    return NextResponse.json({ error: 'Impossible de régler avec soi-même' }, { status: 400 })
  }

  try {
    const [data] = await sql`
      INSERT INTO trip_settlements (trip_id, from_member, to_member, amount, date, note, created_by)
      VALUES (${tripId}, ${fromMember}, ${toMember}, ${Math.round(Number(amount) * 100) / 100}, ${date ?? new Date().toISOString().split('T')[0]}, ${note || null}, ${userId})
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
  const settlementId = req.nextUrl.searchParams.get('settlementId')
  if (!settlementId) return NextResponse.json({ error: 'settlementId requis' }, { status: 400 })

  try {
    await sql`DELETE FROM trip_settlements WHERE id = ${settlementId} AND trip_id = ${tripId}`
    return NextResponse.json({ ok: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
