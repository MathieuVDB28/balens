import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('budgets')
    .insert({
      user_id: session.user.id,
      name: body.name,
      amount: body.amount,
      currency: body.currency ?? 'EUR',
      period: body.period,
      category_id: body.category_id || null,
      alert_threshold: body.alert_threshold ?? 80,
      color: body.color ?? '#7C3AED',
    })
    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ...data, spent: 0, remaining: data.amount, percentage: 0 }, { status: 201 })
}
