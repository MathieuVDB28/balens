import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { generateInviteCode } from '@/lib/utils'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const supabase = createAdminClient()

  if (body.action === 'create') {
    const { data: hh, error } = await supabase
      .from('households')
      .insert({ name: body.name, created_by: session.user.id, invite_code: generateInviteCode() })
      .select()
      .single()
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    await Promise.all([
      supabase.from('household_members').insert({ household_id: hh.id, user_id: session.user.id, role: 'owner' }),
      supabase.from('profiles').upsert({ id: session.user.id, household_id: hh.id }),
    ])

    return NextResponse.json(hh, { status: 201 })
  }

  if (body.action === 'join') {
    const { data: hh } = await supabase
      .from('households')
      .select('id')
      .eq('invite_code', body.inviteCode.toUpperCase())
      .single()

    if (!hh) return NextResponse.json({ error: 'Invalid code' }, { status: 404 })

    const { error } = await supabase
      .from('household_members')
      .insert({ household_id: hh.id, user_id: session.user.id, role: 'member' })

    if (error) return NextResponse.json({ error: 'Already a member' }, { status: 400 })

    await supabase.from('profiles').upsert({ id: session.user.id, household_id: hh.id })
    return NextResponse.json({ success: true })
  }

  return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
}
