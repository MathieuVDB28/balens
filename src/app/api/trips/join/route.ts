import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

const MEMBER_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777', '#0891B2', '#65A30D']

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const supabase = createAdminClient()

  const { code } = await req.json()
  if (!code) return NextResponse.json({ error: 'Code requis' }, { status: 400 })

  const { data: trip } = await supabase
    .from('trips')
    .select('id')
    .eq('invite_code', code.toString().toUpperCase())
    .single()

  if (!trip) return NextResponse.json({ error: 'Code invalide' }, { status: 404 })

  const { data: existing } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', trip.id)
    .eq('user_id', userId)
    .single()

  if (existing) return NextResponse.json({ error: 'Vous êtes déjà membre de ce voyage' }, { status: 400 })

  const { data: user } = await supabase.from('users').select('name').eq('id', userId).single()

  const { data: existingMembers } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', trip.id)

  const color = MEMBER_COLORS[(existingMembers?.length ?? 0) % MEMBER_COLORS.length]

  await supabase.from('trip_members').insert({
    trip_id: trip.id,
    user_id: userId,
    display_name: user?.name ?? 'Membre',
    color,
    added_by: userId,
  })

  return NextResponse.json({ tripId: trip.id }, { status: 201 })
}
