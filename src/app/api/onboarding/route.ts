import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { generateInviteCode } from '@/lib/utils'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userId, name, currency, householdType, householdName, inviteCode } = body

    const supabase = createAdminClient()

    // Update user name
    if (name) {
      await supabase.from('users').update({ name }).eq('id', userId)
    }

    let householdId: string | null = null

    if (householdType === 'create' && householdName) {
      const { data: hh } = await supabase
        .from('households')
        .insert({
          name: householdName,
          created_by: userId,
          invite_code: generateInviteCode(),
        })
        .select('id')
        .single()

      if (hh) {
        householdId = hh.id
        await supabase.from('household_members').insert({
          household_id: hh.id,
          user_id: userId,
          role: 'owner',
        })
      }
    } else if (householdType === 'join' && inviteCode) {
      const { data: hh } = await supabase
        .from('households')
        .select('id')
        .eq('invite_code', inviteCode.toUpperCase())
        .single()

      if (hh) {
        householdId = hh.id
        await supabase.from('household_members').insert({
          household_id: hh.id,
          user_id: userId,
          role: 'member',
        })
      }
    }

    // Upsert profile
    await supabase.from('profiles').upsert({
      id: userId,
      currency: currency ?? 'EUR',
      locale: 'en',
      onboarding_completed: true,
      household_id: householdId,
      updated_at: new Date().toISOString(),
    })

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Setup failed' }, { status: 500 })
  }
}
