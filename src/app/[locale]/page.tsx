import { redirect } from 'next/navigation'
import { auth } from '@/auth'

export default async function LocaleRoot({
  params,
}: PageProps<'/[locale]'>) {
  const { locale } = await params
  const session = await auth()

  if (session) {
    redirect(`/${locale}/dashboard`)
  } else {
    redirect(`/${locale}/login`)
  }
}
