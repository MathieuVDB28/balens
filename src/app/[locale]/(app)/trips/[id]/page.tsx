import { auth } from '@/auth'
import sql from '@/lib/db'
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

  const [trip, members, expenses, settlements] = await Promise.all([
    sql`SELECT * FROM trips WHERE id = ${id}`.then((r) => r[0]),
    sql`SELECT * FROM trip_members WHERE trip_id = ${id} ORDER BY joined_at`,
    sql`
      SELECT te.*,
        COALESCE(
          json_agg(json_build_object('id', ts.id, 'member_id', ts.member_id, 'amount', ts.amount))
          FILTER (WHERE ts.id IS NOT NULL),
          '[]'::json
        ) AS splits
      FROM trip_expenses te
      LEFT JOIN trip_splits ts ON ts.expense_id = te.id
      WHERE te.trip_id = ${id}
      GROUP BY te.id
      ORDER BY te.date DESC
    `,
    sql`SELECT * FROM trip_settlements WHERE trip_id = ${id} ORDER BY created_at DESC`,
  ])

  if (!trip) redirect(`/${locale}/trips`)

  const isMember = members.some((m: Record<string, unknown>) => m.user_id === userId)
  if (!isMember && trip.created_by !== userId) redirect(`/${locale}/trips`)

  return (
    <TripDetail
      trip={trip as never}
      members={members as unknown as never[]}
      expenses={expenses as unknown as never[]}
      settlements={settlements as unknown as never[]}
      userId={userId}
    />
  )
}
