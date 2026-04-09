'use client'

import { useTranslations } from 'next-intl'
import { Bell, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { BalensLogo } from '@/components/brand/BalensLogo'
import type { Session } from 'next-auth'

interface HeaderProps {
  session: Session | null
  title?: string
}

export function Header({ session, title }: HeaderProps) {
  const initials = session?.user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() ?? '?'

  return (
    <header className="lg:hidden sticky top-0 z-40 bg-background/95 backdrop-blur-md border-b border-border/50 px-4 h-14 flex items-center justify-between">
      <BalensLogo size="sm" />
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" className="h-9 w-9 rounded-xl">
          <Bell size={18} />
        </Button>
        <Avatar className="h-8 w-8">
          <AvatarImage src={session?.user?.image ?? ''} />
          <AvatarFallback className="bg-primary/20 text-primary text-xs">{initials}</AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
