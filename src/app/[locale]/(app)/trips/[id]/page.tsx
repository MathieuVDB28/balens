import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { TripDetail } from '@/components/trips/TripDetail'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Voyage' }

export default async function TripPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>
}) {
  const { locale, id } = await params
  const session = await auth()
  const userId = session?.user?.id!
  const supabase = createAdminClient()

  const [
    { data: trip },
    { data: members },
    { data: expenses },
    { data: settlements },
  ] = await Promise.all([
    supabase.from('trips').select('*').eq('id', id).single(),
    supabase.from('trip_members').select('*').eq('trip_id', id).order('joined_at'),
    supabase
      .from('trip_expenses')
      .select('*, splits:trip_splits(id, member_id, amount)')
      .eq('trip_id', id)
      .order('date', { ascending: false }),
    supabase
      .from('trip_settlements')
      .select('*')
      .eq('trip_id', id)
      .order('created_at', { ascending: false }),
  ])

  if (!trip) redirect(`/${locale}/trips`)

  // Check membership
  const isMember = (members ?? []).some((m: Record<string, unknown>) => m.user_id === userId)
  if (!isMember && trip.created_by !== userId) redirect(`/${locale}/trips`)

  return (
    <TripDetail
      trip={trip}
      members={(members ?? []) as never[]}
      expenses={(expenses ?? []) as never[]}
      settlements={(settlements ?? []) as never[]}
      userId={userId}
    />
  )
}
