import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const userId = session.user.id
  const { id: tripId } = await params

  const { paidBy, description, amount, currency, category, date, notes, splits } = await req.json()
  // splits: { memberId: string; amount: number }[] — includes payer's own share

  if (!paidBy || !description || !amount) {
    return NextResponse.json({ error: 'paidBy, description et amount requis' }, { status: 400 })
  }

  const supabase = createAdminClient()

  const { data: expense, error: expErr } = await supabase
    .from('trip_expenses')
    .insert({
      trip_id: tripId,
      paid_by: paidBy,
      description,
      amount: Number(amount),
      currency: currency ?? 'EUR',
      category: category ?? 'other',
      date: date ?? new Date().toISOString().split('T')[0],
      notes: notes || null,
      created_by: userId,
    })
    .select()
    .single()

  if (expErr) return NextResponse.json({ error: expErr.message }, { status: 500 })

  if (splits?.length > 0) {
    const splitRows = (splits as { memberId: string; amount: number }[])
      .filter((s) => s.amount > 0)
      .map((s) => ({
        expense_id: expense.id,
        trip_id: tripId,
        member_id: s.memberId,
        amount: Math.round(Number(s.amount) * 100) / 100,
      }))

    if (splitRows.length > 0) {
      const { error: splitErr } = await supabase.from('trip_splits').insert(splitRows)
      if (splitErr) return NextResponse.json({ error: splitErr.message }, { status: 500 })
    }
  }

  return NextResponse.json(expense, { status: 201 })
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth()
  if (!session?.user?.id) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  const { id: tripId } = await params
  const expenseId = req.nextUrl.searchParams.get('expenseId')
  if (!expenseId) return NextResponse.json({ error: 'expenseId requis' }, { status: 400 })

  const supabase = createAdminClient()
  await supabase.from('trip_expenses').delete().eq('id', expenseId).eq('trip_id', tripId)
  return NextResponse.json({ ok: true })
}
