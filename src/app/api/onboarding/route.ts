import { NextRequest, NextResponse } from 'next/server'
import sql from '@/lib/db'
import { generateInviteCode } from '@/lib/utils'

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { userId, name, currency, householdType, householdName, inviteCode } = body

    if (name) {
      await sql`UPDATE users SET name = ${name} WHERE id = ${userId}`
    }

    let householdId: string | null = null

    if (householdType === 'create' && householdName) {
      const [hh] = await sql`
        INSERT INTO households (name, created_by, invite_code)
        VALUES (${householdName}, ${userId}, ${generateInviteCode()})
        RETURNING id
      `
      if (hh) {
        householdId = hh.id
        await sql`
          INSERT INTO household_members (household_id, user_id, role)
          VALUES (${hh.id}, ${userId}, 'owner')
        `
      }
    } else if (householdType === 'join' && inviteCode) {
      const [hh] = await sql`SELECT id FROM households WHERE invite_code = ${inviteCode.toUpperCase()}`
      if (hh) {
        householdId = hh.id
        await sql`
          INSERT INTO household_members (household_id, user_id, role)
          VALUES (${hh.id}, ${userId}, 'member')
          ON CONFLICT DO NOTHING
        `
      }
    }

    await sql`
      INSERT INTO profiles (id, currency, locale, onboarding_completed, household_id, updated_at)
      VALUES (${userId}, ${currency ?? 'EUR'}, 'en', true, ${householdId}, NOW())
      ON CONFLICT (id) DO UPDATE SET
        currency = EXCLUDED.currency,
        locale = EXCLUDED.locale,
        onboarding_completed = EXCLUDED.onboarding_completed,
        household_id = EXCLUDED.household_id,
        updated_at = EXCLUDED.updated_at
    `

    return NextResponse.json({ success: true })
  } catch {
    return NextResponse.json({ error: 'Setup failed' }, { status: 500 })
  }
}
