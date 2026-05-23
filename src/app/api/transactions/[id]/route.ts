import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const body = await req.json()

  try {
    const [data] = await sql`
      WITH upd AS (
        UPDATE transactions
        SET type = ${body.type}, amount = ${body.amount}, description = ${body.description},
            category_id = ${body.category_id}, date = ${body.date}, notes = ${body.notes ?? null}
        WHERE id = ${id} AND user_id = ${session.user.id}
        RETURNING *
      )
      SELECT upd.*, row_to_json(c.*) AS category
      FROM upd
      JOIN categories c ON upd.category_id = c.id
    `
    if (!data) return NextResponse.json({ error: 'Not found' }, { status: 404 })
    return NextResponse.json(data)
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}

export async function DELETE(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params

  try {
    await sql`DELETE FROM transactions WHERE id = ${id} AND user_id = ${session.user.id}`
    return NextResponse.json({ success: true })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
