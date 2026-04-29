import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const supabase = createAdminClient()

  const [
    { data: trip },
    { data: members },
    { data: expenses },
    { data: settlements },
  ] = await Promise.all([
    supabase.from('trips').select('*').eq('id', id).single(),
    supabase.from('trip_members').select('*').eq('trip_id', id).order('joined_at'),
    supabase
      .from('trip_expenses')
      .select('*, splits:trip_splits(id, member_id, amount)')
      .eq('trip_id', id)
      .order('date', { ascending: false }),
    supabase
      .from('trip_settlements')
      .select('*')
      .eq('trip_id', id)
      .order('created_at', { ascending: false }),
  ])

  if (!trip) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  return NextResponse.json({ trip, members: members ?? [], expenses: expenses ?? [], settlements: settlements ?? [] })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id } = await params
  const body = await req.json()
  const supabase = createAdminClient()

  const allowed = ['name', 'description', 'emoji', 'start_date', 'end_date', 'currency', 'status']
  const update = Object.fromEntries(Object.entries(body).filter(([k]) => allowed.includes(k)))

  const { data, error } = await supabase.from('trips').update(update).eq('id', id).select().single()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id } = await params
  const supabase = createAdminClient()

  const { data: trip } = await supabase.from('trips').select('created_by').eq('id', id).single()
  if (!trip) return NextResponse.json({ error: 'Not found' }, { status: 404 })
  if (trip.created_by !== userId) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await supabase.from('trips').delete().eq('id', id)
  return NextResponse.json({ ok: true })
}
