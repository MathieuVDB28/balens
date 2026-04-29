import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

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

  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('trip_settlements')
    .insert({
      trip_id: tripId,
      from_member: fromMember,
      to_member: toMember,
      amount: Math.round(Number(amount) * 100) / 100,
      date: date ?? new Date().toISOString().split('T')[0],
      note: note || null,
      created_by: userId,
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id: tripId } = await params
  const settlementId = req.nextUrl.searchParams.get('settlementId')
  if (!settlementId) return NextResponse.json({ error: 'settlementId requis' }, { status: 400 })

  const supabase = createAdminClient()
  await supabase.from('trip_settlements').delete().eq('id', settlementId).eq('trip_id', tripId)
  return NextResponse.json({ ok: true })
}
