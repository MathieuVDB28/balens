import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('investments')
    .insert({
      user_id: session.user.id,
      name: body.name,
      ticker: body.ticker || null,
      type: body.type,
      quantity: body.quantity,
      purchase_price: body.purchase_price,
      current_price: body.current_price,
      currency: body.currency ?? 'EUR',
      purchase_date: body.purchase_date,
      notes: body.notes || null,
      color: body.color ?? '#3B82F6',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}
