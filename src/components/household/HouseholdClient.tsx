'use client'

import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { motion } from 'framer-motion'
import { toast } from 'sonner'
import { Copy, Users, UserPlus, Home, Crown } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'

interface HouseholdClientProps {
  household: Record<string, unknown> | null
  members: Record<string, unknown>[]
  userId: string
  locale: string
  currency: string
}

export function HouseholdClient({ household, members, userId, locale, currency }: HouseholdClientProps) {
  const t = useTranslations('household')
  const [view, setView] = useState<'overview' | 'create' | 'join'>('overview')
  const [householdName, setHouseholdName] = useState('')
  const [inviteCode, setInviteCode] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleCreate() {
    if (!householdName) return
    setLoading(true)
    try {
      const res = await fetch('/api/household', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', name: householdName, userId }),
      })
      if (res.ok) {
        toast.success('Household created')
        window.location.reload()
      }
    } finally {
      setLoading(false)
    }
  }

  async function handleJoin() {
    if (!inviteCode) return
    setLoading(true)
    try {
      const res = await fetch('/api/household', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'join', inviteCode, userId }),
      })
      if (res.ok) {
        toast.success('Joined household')
        window.location.reload()
      } else {
        toast.error('Invalid invite code')
      }
    } finally {
      setLoading(false)
    }
  }

  function copyInviteCode() {
    if (household?.invite_code) {
      navigator.clipboard.writeText(household.invite_code as string)
      toast.success('Invite code copied!')
    }
  }

  if (!household) {
    return (
      <div className="space-y-6 max-w-lg">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{t('noHousehold')}</p>
        </div>

        <div className="glass-card rounded-2xl p-8 text-center space-y-4">
          <Home size={40} className="mx-auto text-muted-foreground" />
          <p className="text-muted-foreground text-sm">{t('createOrJoin')}</p>
          <div className="flex gap-3 justify-center">
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => setView('create')}
            >
              <UserPlus size={16} /> {t('invite')}
            </Button>
            <Button
              variant="outline"
              className="gap-2"
              onClick={() => setView('join')}
            >
              <Users size={16} /> Join
            </Button>
          </div>
        </div>

        {view === 'create' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-semibold">Create a household</h3>
            <div className="space-y-1.5">
              <Label>{t('title')} name</Label>
              <Input
                placeholder="Family Martinez"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
              />
            </div>
            <Button
              className="w-full gradient-primary"
              onClick={handleCreate}
              disabled={loading || !householdName}
            >
              Create
            </Button>
          </motion.div>
        )}

        {view === 'join' && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card rounded-2xl p-6 space-y-4"
          >
            <h3 className="font-semibold">Join a household</h3>
            <div className="space-y-1.5">
              <Label>{t('inviteCode')}</Label>
              <Input
                placeholder="ABC123"
                className="uppercase tracking-widest"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
              />
            </div>
            <Button
              className="w-full gradient-primary"
              onClick={handleJoin}
              disabled={loading || !inviteCode}
            >
              Join
            </Button>
          </motion.div>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold">{t('title')}</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{household.name as string}</p>
      </div>

      {/* Invite code card */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card rounded-2xl p-6"
      >
        <div className="flex items-center justify-between">
          <div>
            <p className="font-semibold">{t('inviteCode')}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Share this code to invite members</p>
          </div>
          <div className="flex items-center gap-3">
            <code className="text-xl font-bold tracking-widest text-primary">
              {household.invite_code as string}
            </code>
            <Button variant="outline" size="icon" className="h-9 w-9" onClick={copyInviteCode}>
              <Copy size={15} />
            </Button>
          </div>
        </div>
      </motion.div>

      {/* Members */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-border/50">
          <h3 className="font-semibold">{t('members')} ({members.length})</h3>
        </div>
        <div className="divide-y divide-border/40">
          {members.map((member: Record<string, unknown>, i) => {
            const profile = member.profile as Record<string, unknown>
            const user = profile?.user as Record<string, unknown>
            const isOwner = member.role === 'owner'
            const isMe = member.user_id === userId

            return (
              <motion.div
                key={member.id as string}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: i * 0.05 }}
                className="flex items-center gap-3 px-5 py-3.5"
              >
                <Avatar className="h-9 w-9">
                  <AvatarImage src={user?.image as string} />
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">
                    {(user?.name as string)?.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-sm font-medium truncate">{user?.name as string}</p>
                    {isMe && <span className="text-xs text-muted-foreground">(you)</span>}
                  </div>
                  <p className="text-xs text-muted-foreground truncate">{user?.email as string}</p>
                </div>
                {isOwner && (
                  <Badge variant="secondary" className="gap-1 text-xs">
                    <Crown size={10} /> Owner
                  </Badge>
                )}
              </motion.div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
