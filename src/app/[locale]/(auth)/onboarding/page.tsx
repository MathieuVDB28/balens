import { OnboardingFlow } from '@/components/auth/OnboardingFlow'
import { auth } from '@/auth'
import { redirect } from 'next/navigation'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Welcome' }

export default async function OnboardingPage({ params }: PageProps<'/[locale]/onboarding'>) {
  const { locale } = await params
  const session = await auth()

  if (!session) redirect(`/${locale}/login`)

  return <OnboardingFlow locale={locale} userId={session.user?.id ?? ''} />
}
