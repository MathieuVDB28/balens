import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

const MEMBER_COLORS = ['#7C3AED', '#2563EB', '#059669', '#D97706', '#DC2626', '#DB2777', '#0891B2', '#65A30D']

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id: tripId } = await params
  const { displayName } = await req.json()

  if (!displayName?.trim()) return NextResponse.json({ error: 'displayName requis' }, { status: 400 })

  const supabase = createAdminClient()

  const { data: existingMembers } = await supabase
    .from('trip_members')
    .select('id')
    .eq('trip_id', tripId)

  const color = MEMBER_COLORS[(existingMembers?.length ?? 0) % MEMBER_COLORS.length]

  const { data, error } = await supabase
    .from('trip_members')
    .insert({
      trip_id: tripId,
      user_id: null,
      display_name: displayName.trim(),
      color,
      added_by: userId,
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
  const memberId = req.nextUrl.searchParams.get('memberId')
  if (!memberId) return NextResponse.json({ error: 'memberId requis' }, { status: 400 })

  const supabase = createAdminClient()
  await supabase.from('trip_members').delete().eq('id', memberId).eq('trip_id', tripId)
  return NextResponse.json({ ok: true })
}
