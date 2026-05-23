import { auth } from '@/auth'
import sql from '@/lib/db'
import { TripsClient } from '@/components/trips/TripsClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Voyages' }

export default async function TripsPage() {
  const session = await auth()
  const userId = session?.user?.id!

  const memberRows = await sql`SELECT trip_id FROM trip_members WHERE user_id = ${userId}`
  const tripIds = memberRows.map((r) => r.trip_id as string)

  let trips: Record<string, unknown>[] = []
  if (tripIds.length > 0) {
    trips = await sql`
      SELECT t.*,
        COALESCE(json_agg(DISTINCT jsonb_build_object('id', tm.id)) FILTER (WHERE tm.id IS NOT NULL), '[]'::json) AS members,
        COALESCE(json_agg(DISTINCT jsonb_build_object('amount', te.amount)) FILTER (WHERE te.id IS NOT NULL), '[]'::json) AS expenses
      FROM trips t
      LEFT JOIN trip_members tm ON tm.trip_id = t.id
      LEFT JOIN trip_expenses te ON te.trip_id = t.id
      WHERE t.id::text = ANY(${tripIds})
      GROUP BY t.id
      ORDER BY t.created_at DESC
    `
  }

  return <TripsClient trips={trips as never[]} userId={userId} />
}
