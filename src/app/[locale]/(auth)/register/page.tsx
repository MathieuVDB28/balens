import { RegisterForm } from '@/components/auth/RegisterForm'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Create account' }

export default async function RegisterPage({ params }: PageProps<'/[locale]/register'>) {
  const { locale } = await params
  return <RegisterForm locale={locale} />
}
