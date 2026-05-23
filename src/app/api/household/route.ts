import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'
import { generateInviteCode } from '@/lib/utils'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()

  try {
    if (body.action === 'create') {
      const [hh] = await sql`
        INSERT INTO households (name, created_by, invite_code)
        VALUES (${body.name}, ${session.user.id}, ${generateInviteCode()})
        RETURNING *
      `

      await Promise.all([
        sql`INSERT INTO household_members (household_id, user_id, role) VALUES (${hh.id}, ${session.user.id}, 'owner')`,
        sql`
          INSERT INTO profiles (id, household_id) VALUES (${session.user.id}, ${hh.id})
          ON CONFLICT (id) DO UPDATE SET household_id = EXCLUDED.household_id
        `,
      ])

      return NextResponse.json(hh, { status: 201 })
    }

    if (body.action === 'join') {
      const [hh] = await sql`
        SELECT id FROM households WHERE invite_code = ${body.inviteCode.toUpperCase()}
      `
      if (!hh) return NextResponse.json({ error: 'Invalid code' }, { status: 404 })

      try {
        await sql`INSERT INTO household_members (household_id, user_id, role) VALUES (${hh.id}, ${session.user.id}, 'member')`
      } catch {
        return NextResponse.json({ error: 'Already a member' }, { status: 400 })
      }

      await sql`
        INSERT INTO profiles (id, household_id) VALUES (${session.user.id}, ${hh.id})
        ON CONFLICT (id) DO UPDATE SET household_id = EXCLUDED.household_id
      `
      return NextResponse.json({ success: true })
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
