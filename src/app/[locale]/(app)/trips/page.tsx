import { auth } from '@/auth'
import { createAdminClient } from '@/lib/supabase/server'
import { TripsClient } from '@/components/trips/TripsClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Voyages' }

export default async function TripsPage() {
  const session = await auth()
  const userId = session?.user?.id!
  const supabase = createAdminClient()

  const { data: memberRows } = await supabase
    .from('trip_members')
    .select('trip_id')
    .eq('user_id', userId)

  const tripIds = (memberRows ?? []).map((r: { trip_id: string }) => r.trip_id)

  let trips: Record<string, unknown>[] = []
  if (tripIds.length > 0) {
    const { data } = await supabase
      .from('trips')
      .select('*, members:trip_members(id), expenses:trip_expenses(amount)')
      .in('id', tripIds)
      .order('created_at', { ascending: false })
    trips = data ?? []
  }

  return <TripsClient trips={trips as never[]} userId={userId} />
}
