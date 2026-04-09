import { auth } from '@/auth'
import { createClient } from '@/lib/supabase/server'
import { HouseholdClient } from '@/components/household/HouseholdClient'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Household' }

export default async function HouseholdPage({ params }: PageProps<'/[locale]/household'>) {
  const { locale } = await params
  const session = await auth()
  const userId = session?.user?.id!

  const supabase = await createClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('household_id, currency')
    .eq('id', userId)
    .single()

  let household = null
  let members = []

  if (profile?.household_id) {
    const [{ data: hh }, { data: mem }] = await Promise.all([
      supabase.from('households').select('*').eq('id', profile.household_id).single(),
      supabase
        .from('household_members')
        .select('*, profile:profiles(*, user:users(name, email, image))')
        .eq('household_id', profile.household_id),
    ])
    household = hh
    members = mem ?? []
  }

  return (
    <HouseholdClient
      household={household}
      members={members}
      userId={userId}
      locale={locale}
      currency={profile?.currency ?? 'EUR'}
    />
  )
}
