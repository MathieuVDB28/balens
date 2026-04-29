'use client'

import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { signOut } from 'next-auth/react'
import { motion } from 'framer-motion'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  TrendingUp,
  Home,
  Plane,
  FileBarChart,
  LogOut,
  Settings,
} from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { BalensLogo } from '@/components/brand/BalensLogo'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'
import type { Session } from 'next-auth'

interface SidebarProps {
  session: Session | null
  locale: string
}

const navItems = [
  { key: 'dashboard',    href: '/dashboard',    Icon: LayoutDashboard },
  { key: 'transactions', href: '/transactions', Icon: ArrowLeftRight },
  { key: 'budgets',      href: '/budgets',      Icon: Target },
  { key: 'investments',  href: '/investments',  Icon: TrendingUp },
  { key: 'household',    href: '/household',    Icon: Home },
  { key: 'trips',        href: '/trips',        Icon: Plane },
  { key: 'reports',      href: '/reports',      Icon: FileBarChart },
] as const

export function Sidebar({ session, locale }: SidebarProps) {
  const t = useTranslations('nav')
  const pathname = usePathname()

  const initials = session?.user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() ?? '?'

  return (
    <aside className="hidden lg:flex flex-col w-64 h-screen sticky top-0 border-r border-border/50 bg-sidebar px-4 py-6">
      {/* Logo */}
      <div className="px-2 mb-8">
        <BalensLogo size="md" />
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1">
        {navItems.map(({ key, href, Icon }) => {
          const isActive = pathname.includes(href)
          return (
            <Link key={key} href={href as '/dashboard'}>
              <motion.div
                whileHover={{ x: 2 }}
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors relative',
                  isActive
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:text-foreground hover:bg-sidebar-accent'
                )}
              >
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-primary rounded-full"
                  />
                )}
                <Icon size={18} />
                {t(key)}
              </motion.div>
            </Link>
          )
        })}
      </nav>

      {/* Bottom */}
      <div className="space-y-1 border-t border-border/50 pt-4">
        <Link href="/settings" className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-sidebar-accent transition-colors">
          <Settings size={18} />
          {t('settings')}
        </Link>
        <button
          onClick={() => signOut({ callbackUrl: `/${locale}/login` })}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-colors"
        >
          <LogOut size={18} />
          {t('signOut')}
        </button>

        {/* User card */}
        <div className="flex items-center gap-3 px-3 py-2 mt-2">
          <Avatar className="h-8 w-8">
            <AvatarImage src={session?.user?.image ?? ''} />
            <AvatarFallback className="bg-primary/20 text-primary text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{session?.user?.name ?? 'User'}</p>
            <p className="text-xs text-muted-foreground truncate">{session?.user?.email}</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
