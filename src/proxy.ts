import createMiddleware from 'next-intl/middleware'
import { routing } from './i18n/routing'
import { auth } from './auth'
import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

const intlMiddleware = createMiddleware(routing)

// Routes that don't require authentication
const PUBLIC_ROUTES = [
  '/login',
  '/register',
  '/api/auth',
]

const LOCALES = routing.locales as readonly string[]

function isPublicRoute(pathname: string): boolean {
  // Locale roots like /fr or /en — let page.tsx handle the redirect to dashboard/login
  if (LOCALES.some((l) => pathname === `/${l}` || pathname === `/${l}/`)) return true
  return PUBLIC_ROUTES.some((route) => pathname.includes(route))
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Always allow static files, next internals, and auth API
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    pathname.includes('.')
  ) {
    return NextResponse.next()
  }

  // Run i18n middleware first (handles locale prefix + Accept-Language)
  const intlResponse = intlMiddleware(request)

  // Let i18n locale redirects (e.g. / → /en/) pass through immediately
  // before auth runs — otherwise we'd redirect to /{empty}/login
  const status = intlResponse.status
  if (status === 301 || status === 302 || status === 307 || status === 308) {
    return intlResponse
  }

  // For public routes, just apply i18n
  if (isPublicRoute(pathname)) {
    return intlResponse
  }

  // For protected routes, check session
  const session = await auth()
  if (!session) {
    const locale = pathname.split('/')[1] || 'en'  // || catches empty string
    const loginUrl = new URL(`/${locale}/login`, request.url)
    loginUrl.searchParams.set('callbackUrl', pathname)
    return NextResponse.redirect(loginUrl)
  }

  return intlResponse
}

export const config = {
  matcher: [
    // Match all routes except static assets
    '/((?!_next/static|_next/image|favicon.ico|icons|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
