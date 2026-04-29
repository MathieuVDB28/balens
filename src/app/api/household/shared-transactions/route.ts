import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const householdId = req.nextUrl.searchParams.get('householdId')
  if (!householdId) return NextResponse.json({ error: 'Missing householdId' }, { status: 400 })

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('transactions')
    .select('*, category:categories(name, icon, color), creator:users(id, name, image), splits:transaction_splits(id, debtor_id, amount, is_settled, user:users(id, name, image))')
    .eq('household_id', householdId)
    .order('date', { ascending: false })
    .limit(50)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: NextRequest) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { householdId, description, amount, categoryId, date, paidBy, splits, isRecurring, frequency } = await req.json()
  // splits: { userId: string; amount: number }[]

  const supabase = createAdminClient()

  const { data: tx, error: txErr } = await supabase
    .from('transactions')
    .insert({
      user_id: paidBy,
      household_id: householdId,
      type: 'expense',
      amount: Number(amount),
      currency: 'EUR',
      description,
      category_id: categoryId,
      date: date ?? new Date().toISOString().split('T')[0],
      is_recurring: isRecurring ?? false,
    })
    .select()
    .single()

  if (txErr) return NextResponse.json({ error: txErr.message }, { status: 500 })

  const splitRows = (splits as { userId: string; amount: number }[])
    .filter((s) => s.userId !== paidBy && s.amount > 0)
    .map((s) => ({
      transaction_id: tx.id,
      household_id: householdId,
      payer_id: paidBy,
      debtor_id: s.userId,
      amount: Number(s.amount),
    }))

  if (splitRows.length > 0) {
    const { error: splitErr } = await supabase.from('transaction_splits').insert(splitRows)
    if (splitErr) return NextResponse.json({ error: splitErr.message }, { status: 500 })
  }

  if (isRecurring && frequency) {
    await supabase.from('recurring_transactions').insert({
      user_id: paidBy,
      category_id: categoryId,
      type: 'expense',
      amount: Number(amount),
      description,
      frequency,
      start_date: date ?? new Date().toISOString().split('T')[0],
      next_date: date ?? new Date().toISOString().split('T')[0],
      currency: 'EUR',
    })
  }

  return NextResponse.json(tx, { status: 201 })
}
