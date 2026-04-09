import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { startOfMonth, endOfMonth, subMonths, format } from 'date-fns'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = req.nextUrl
  const period = searchParams.get('period') ?? 'thisMonth'

  const now = new Date()
  let from: string
  let to: string

  switch (period) {
    case 'lastMonth':
      from = format(startOfMonth(subMonths(now, 1)), 'yyyy-MM-dd')
      to = format(endOfMonth(subMonths(now, 1)), 'yyyy-MM-dd')
      break
    case 'last3Months':
      from = format(startOfMonth(subMonths(now, 2)), 'yyyy-MM-dd')
      to = format(endOfMonth(now), 'yyyy-MM-dd')
      break
    case 'all':
      from = '2000-01-01'
      to = '2099-12-31'
      break
    default:
      from = format(startOfMonth(now), 'yyyy-MM-dd')
      to = format(endOfMonth(now), 'yyyy-MM-dd')
  }

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('transactions')
    .select('*, category:categories(*)')
    .eq('user_id', session.user.id)
    .gte('date', from)
    .lte('date', to)
    .order('date', { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('transactions')
    .insert({
      user_id: session.user.id,
      type: body.type,
      amount: body.amount,
      description: body.description,
      category_id: body.category_id,
      date: body.date,
      notes: body.notes ?? null,
      is_recurring: body.is_recurring ?? false,
      currency: body.currency ?? 'EUR',
    })
    .select('*, category:categories(*)')
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Handle recurring
  if (body.is_recurring && body.frequency) {
    await supabase.from('recurring_transactions').insert({
      user_id: session.user.id,
      category_id: body.category_id,
      type: body.type,
      amount: body.amount,
      description: body.description,
      frequency: body.frequency,
      start_date: body.date,
      next_date: body.date,
      currency: body.currency ?? 'EUR',
    })
  }

  return NextResponse.json(data, { status: 201 })
}
