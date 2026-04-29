'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { Plane, Plus, Users, CalendarDays, Wallet, Archive, ChevronRight, Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { Link } from '@/i18n/navigation'

// ── Constants ─────────────────────────────────────────────────────────

const TRIP_EMOJIS = ['✈️', '🏖️', '⛰️', '🏕️', '🌍', '🚢', '🚂', '🏔️', '🌴', '🎭', '🌆', '🎿', '🏄', '🤿', '🗺️', '🧳']
const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF', 'CAD']

// ── Types ─────────────────────────────────────────────────────────────

type TripRow = {
  id: string
  name: string
  emoji: string
  invite_code: string
  start_date: string | null
  end_date: string | null
  currency: string
  status: 'active' | 'archived'
  created_at: string
  members: { id: string }[]
  expenses: { amount: number }[]
}

interface TripsClientProps {
  trips: TripRow[]
  userId: string
}

function fmt(n: number, currency: string) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n)
}

// ── Main ─────────────────────────────────────────────────────────────

export function TripsClient({ trips, userId: _userId }: TripsClientProps) {
  const router = useRouter()
  const [view, setView] = useState<'list' | 'create' | 'join'>('list')
  const [loading, setLoading] = useState(false)

  // Create form state
  const [name, setName] = useState('')
  const [emoji, setEmoji] = useState('✈️')
  const [description, setDescription] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [currency, setCurrency] = useState('EUR')

  // Join form state
  const [joinCode, setJoinCode] = useState('')

  async function handleCreate() {
    if (!name.trim()) { toast.error('Donnez un nom au voyage'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), description: description || null, emoji, start_date: startDate || null, end_date: endDate || null, currency }),
      })
      if (res.ok) {
        const trip = await res.json()
        toast.success('Voyage créé !')
        router.push(`/trips/${trip.id}`)
      } else {
        const e = await res.json()
        toast.error(e.error)
      }
    } finally { setLoading(false) }
  }

  async function handleJoin() {
    if (!joinCode.trim()) { toast.error('Entrez un code'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/trips/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: joinCode.trim() }),
      })
      if (res.ok) {
        const { tripId } = await res.json()
        toast.success('Voyage rejoint !')
        router.push(`/trips/${tripId}`)
      } else {
        const e = await res.json()
        toast.error(e.error)
      }
    } finally { setLoading(false) }
  }

  function resetCreate() {
    setName(''); setEmoji('✈️'); setDescription(''); setStartDate(''); setEndDate(''); setCurrency('EUR')
  }

  const active = trips.filter((t) => t.status === 'active')
  const archived = trips.filter((t) => t.status === 'archived')

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Voyages</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Gérez vos dépenses de voyage à plusieurs</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="gap-2" onClick={() => { setView(view === 'join' ? 'list' : 'join'); resetCreate() }}>
            <Users size={15} /> Rejoindre
          </Button>
          <Button size="sm" className="gap-2 gradient-primary" onClick={() => { setView(view === 'create' ? 'list' : 'create'); setJoinCode('') }}>
            <Plus size={15} /> Nouveau
          </Button>
        </div>
      </div>

      {/* Create form */}
      <AnimatePresence>
        {view === 'create' && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="glass-card rounded-2xl p-5 space-y-5">
            <h3 className="font-semibold">Nouveau voyage</h3>

            {/* Emoji picker */}
            <div className="space-y-2">
              <Label>Icône</Label>
              <div className="flex flex-wrap gap-2">
                {TRIP_EMOJIS.map((e) => (
                  <button key={e} type="button" onClick={() => setEmoji(e)}
                    className={cn('h-9 w-9 rounded-xl text-xl flex items-center justify-center border transition-colors',
                      emoji === e ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/40')}>
                    {e}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Nom du voyage</Label>
                <div className="flex gap-2">
                  <span className="flex items-center justify-center h-10 w-10 rounded-xl bg-border/30 text-xl shrink-0">{emoji}</span>
                  <Input placeholder="Espagne 2025, Week-end Amsterdam…" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleCreate()} />
                </div>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Description <span className="text-muted-foreground">(optionnel)</span></Label>
                <Input placeholder="Un petit mot sur le voyage…" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Date de début</Label>
                <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Date de fin</Label>
                <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Devise</Label>
                <div className="flex gap-2">
                  {CURRENCIES.map((c) => (
                    <button key={c} type="button" onClick={() => setCurrency(c)}
                      className={cn('flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors',
                        currency === c ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground')}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => { setView('list'); resetCreate() }}>Annuler</Button>
              <Button className="flex-1 gradient-primary" onClick={handleCreate} disabled={loading || !name.trim()}>
                {loading ? 'Création…' : 'Créer le voyage'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Join form */}
      <AnimatePresence>
        {view === 'join' && (
          <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-semibold">Rejoindre un voyage</h3>
            <p className="text-sm text-muted-foreground">Entrez le code d'invitation partagé par l'organisateur</p>
            <div className="space-y-1.5">
              <Label>Code d'invitation</Label>
              <Input
                placeholder="ABC123"
                className="uppercase tracking-widest text-center text-lg font-bold"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === 'Enter' && handleJoin()}
              />
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => { setView('list'); setJoinCode('') }}>Annuler</Button>
              <Button className="flex-1 gradient-primary" onClick={handleJoin} disabled={loading || !joinCode.trim()}>
                {loading ? 'Vérification…' : 'Rejoindre'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Empty state */}
      {trips.length === 0 && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-12 text-center space-y-4">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto">
            <Plane size={32} className="text-primary" />
          </div>
          <div>
            <p className="font-semibold">Aucun voyage</p>
            <p className="text-sm text-muted-foreground mt-1">Créez votre premier voyage ou rejoignez-en un avec un code</p>
          </div>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" className="gap-2" onClick={() => setView('join')}><Users size={15} /> Rejoindre</Button>
            <Button className="gap-2 gradient-primary" onClick={() => setView('create')}><Plus size={15} /> Nouveau voyage</Button>
          </div>
        </motion.div>
      )}

      {/* Active trips */}
      {active.length > 0 && (
        <div className="space-y-3">
          {view === 'list' && trips.length > 0 && <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-1">Actifs</p>}
          {active.map((trip, i) => (
            <TripCard key={trip.id} trip={trip} index={i} />
          ))}
        </div>
      )}

      {/* Archived trips */}
      {archived.length > 0 && (
        <div className="space-y-3">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-widest px-1 flex items-center gap-2">
            <Archive size={12} /> Archivés
          </p>
          {archived.map((trip, i) => (
            <TripCard key={trip.id} trip={trip} index={i} archived />
          ))}
        </div>
      )}
    </div>
  )
}

// ── TripCard ──────────────────────────────────────────────────────────

function TripCard({ trip, index, archived }: { trip: TripRow; index: number; archived?: boolean }) {
  const total = trip.expenses.reduce((s, e) => s + Number(e.amount), 0)

  function copyCode() {
    navigator.clipboard.writeText(trip.invite_code)
    toast.success('Code copié !')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.05 }}
      className={cn('glass-card rounded-2xl overflow-hidden', archived && 'opacity-60')}
    >
      <Link href={`/trips/${trip.id}` as '/trips/[id]'} className="flex items-center gap-4 p-4 hover:bg-white/5 transition-colors">
        <div className={cn('h-12 w-12 rounded-xl flex items-center justify-center text-2xl shrink-0',
          archived ? 'bg-border/30' : 'bg-primary/10')}>
          {trip.emoji}
        </div>
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <p className="font-semibold truncate">{trip.name}</p>
            {archived && <Badge variant="secondary" className="text-xs shrink-0"><Archive size={10} className="mr-1" />Archivé</Badge>}
          </div>
          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
            <span className="flex items-center gap-1">
              <Users size={11} /> {trip.members.length} participant{trip.members.length > 1 ? 's' : ''}
            </span>
            {(trip.start_date || trip.end_date) && (
              <span className="flex items-center gap-1">
                <CalendarDays size={11} />
                {trip.start_date ? format(new Date(trip.start_date), 'dd/MM') : ''}
                {trip.start_date && trip.end_date ? ' – ' : ''}
                {trip.end_date ? format(new Date(trip.end_date), 'dd/MM/yy') : ''}
              </span>
            )}
            {total > 0 && (
              <span className="flex items-center gap-1 font-medium text-foreground">
                <Wallet size={11} /> {fmt(total, trip.currency)}
              </span>
            )}
          </div>
        </div>
        <ChevronRight size={16} className="text-muted-foreground shrink-0" />
      </Link>
      <div className="px-4 pb-3 flex items-center gap-2 border-t border-border/30">
        <p className="text-xs text-muted-foreground">Code&nbsp;:</p>
        <code className="text-xs font-bold tracking-widest text-primary">{trip.invite_code}</code>
        <button onClick={copyCode} className="text-muted-foreground hover:text-foreground transition-colors ml-auto">
          <Copy size={12} />
        </button>
      </div>
    </motion.div>
  )
}
