import { LoginForm } from '@/components/auth/LoginForm'
import type { Metadata } from 'next'

export const metadata: Metadata = { title: 'Sign in' }

export default async function LoginPage({ params }: PageProps<'/[locale]/login'>) {
  const { locale } = await params
  return <LoginForm locale={locale} />
}
