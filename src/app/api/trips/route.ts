import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

const MEMBER_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777', '#0891B2', '#65A30D']

export async function GET() {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const supabase = createAdminClient()

  const { data: memberRows } = await supabase
    .from('trip_members')
    .select('trip_id')
    .eq('user_id', userId)

  const tripIds = (memberRows ?? []).map((r: { trip_id: string }) => r.trip_id)
  if (tripIds.length === 0) return NextResponse.json([])

  const { data, error } = await supabase
    .from('trips')
    .select('*, members:trip_members(id), expenses:trip_expenses(amount)')
    .in('id', tripIds)
    .order('created_at', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const supabase = createAdminClient()

  const { name, description, emoji, start_date, end_date, currency } = await req.json()
  if (!name) return NextResponse.json({ error: 'name requis' }, { status: 400 })

  const { data: user } = await supabase.from('users').select('name').eq('id', userId).single()

  const { data: trip, error: tripErr } = await supabase
    .from('trips')
    .insert({
      name,
      description: description || null,
      emoji: emoji ?? '✈️',
      start_date: start_date || null,
      end_date: end_date || null,
      created_by: userId,
      currency: currency ?? 'EUR',
    })
    .select()
    .single()

  if (tripErr) return NextResponse.json({ error: tripErr.message }, { status: 500 })

  await supabase.from('trip_members').insert({
    trip_id: trip.id,
    user_id: userId,
    display_name: user?.name ?? 'Moi',
    color: MEMBER_COLORS[0],
    added_by: userId,
  })

  return NextResponse.json(trip, { status: 201 })
}
