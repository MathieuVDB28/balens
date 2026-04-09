'use client'

import { usePathname } from 'next/navigation'
import { useTranslations } from 'next-intl'
import {
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  TrendingUp,
  FileBarChart,
} from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { cn } from '@/lib/utils'

const navItems = [
  { key: 'dashboard',    href: '/dashboard',   Icon: LayoutDashboard },
  { key: 'transactions', href: '/transactions',Icon: ArrowLeftRight },
  { key: 'budgets',      href: '/budgets',     Icon: Target },
  { key: 'investments',  href: '/investments', Icon: TrendingUp },
  { key: 'reports',      href: '/reports',     Icon: FileBarChart },
] as const

export function MobileNav() {
  const t = useTranslations('nav')
  const pathname = usePathname()

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-sidebar/95 backdrop-blur-md border-t border-border/50 pb-safe">
      <div className="flex items-center justify-around px-2 py-2">
        {navItems.map(({ key, href, Icon }) => {
          const isActive = pathname.includes(href)
          return (
            <Link
              key={key}
              href={href as '/dashboard'}
              className={cn(
                'flex flex-col items-center gap-1 px-3 py-1.5 rounded-xl transition-colors min-w-[56px]',
                isActive ? 'text-primary' : 'text-muted-foreground'
              )}
            >
              <Icon size={22} strokeWidth={isActive ? 2.5 : 1.5} />
              <span className="text-[10px] font-medium">{t(key)}</span>
            </Link>
          )
        })}
      </div>
    </nav>
  )
}
