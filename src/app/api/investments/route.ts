import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import sql from '@/lib/db'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()

  try {
    const [data] = await sql`
      INSERT INTO investments (user_id, name, ticker, type, quantity, purchase_price, current_price, currency, purchase_date, notes, color)
      VALUES (${session.user.id}, ${body.name}, ${body.ticker || null}, ${body.type}, ${body.quantity}, ${body.purchase_price}, ${body.current_price}, ${body.currency ?? 'EUR'}, ${body.purchase_date}, ${body.notes || null}, ${body.color ?? '#3B82F6'})
      RETURNING *
    `
    return NextResponse.json(data, { status: 201 })
  } catch (e) {
    return NextResponse.json({ error: String(e) }, { status: 500 })
  }
}
