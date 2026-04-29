'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import {
  Plus, Copy, Trash2, CheckCircle2, ArrowRight, Users, Wallet,
  Archive, ArchiveRestore, ChevronLeft, UserPlus, Banknote,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'
import { Link } from '@/i18n/navigation'

// ── Types ─────────────────────────────────────────────────────────────

type TripMember = { id: string; user_id: string | null; display_name: string; color: string }
type TripSplit = { id: string; member_id: string; amount: number }
type TripExpense = {
  id: string; paid_by: string; description: string; amount: number
  currency: string; category: string; date: string; notes: string | null
  splits: TripSplit[]
}
type TripSettlement = {
  id: string; from_member: string; to_member: string; amount: number
  date: string; note: string | null
}
type Trip = {
  id: string; name: string; emoji: string; description: string | null
  start_date: string | null; end_date: string | null; created_by: string
  invite_code: string; currency: string; status: string
}

type Tab = 'overview' | 'expenses' | 'balance' | 'members'
type Debt = { fromId: string; toId: string; amount: number }

interface TripDetailProps {
  trip: Trip
  members: TripMember[]
  expenses: TripExpense[]
  settlements: TripSettlement[]
  userId: string
}

// ── Constants ─────────────────────────────────────────────────────────

const TRIP_CATEGORIES: { id: string; label: string; icon: string }[] = [
  { id: 'food',          label: 'Restaurant',      icon: '🍽️' },
  { id: 'accommodation', label: 'Hébergement',      icon: '🏨' },
  { id: 'transport',     label: 'Transport',        icon: '🚌' },
  { id: 'activity',      label: 'Activité',         icon: '🎡' },
  { id: 'shopping',      label: 'Shopping',         icon: '🛍️' },
  { id: 'drinks',        label: 'Bar / Soirée',     icon: '🍺' },
  { id: 'fuel',          label: 'Carburant',        icon: '⛽' },
  { id: 'tickets',       label: 'Ticket / Entrée',  icon: '🎟️' },
  { id: 'health',        label: 'Santé',            icon: '💊' },
  { id: 'other',         label: 'Autre',            icon: '📋' },
]

// ── Helpers ───────────────────────────────────────────────────────────

function fmt(n: number, currency: string) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n)
}

function initials(name: string) {
  return name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
}

function categoryIcon(cat: string) {
  return TRIP_CATEGORIES.find((c) => c.id === cat)?.icon ?? '📋'
}

function computeDebts(members: TripMember[], expenses: TripExpense[], settlements: TripSettlement[]): Debt[] {
  const balance: Record<string, number> = {}
  for (const m of members) balance[m.id] = 0

  for (const exp of expenses) {
    balance[exp.paid_by] = (balance[exp.paid_by] ?? 0) + Number(exp.amount)
    for (const split of exp.splits) {
      balance[split.member_id] = (balance[split.member_id] ?? 0) - Number(split.amount)
    }
  }

  for (const s of settlements) {
    balance[s.from_member] = (balance[s.from_member] ?? 0) + Number(s.amount)
    balance[s.to_member] = (balance[s.to_member] ?? 0) - Number(s.amount)
  }

  const creditors = Object.entries(balance)
    .filter(([, b]) => b > 0.005)
    .map(([id, amount]) => ({ id, amount }))
    .sort((a, b) => b.amount - a.amount)

  const debtors = Object.entries(balance)
    .filter(([, b]) => b < -0.005)
    .map(([id, amount]) => ({ id, amount: -amount }))
    .sort((a, b) => b.amount - a.amount)

  const result: Debt[] = []
  let i = 0, j = 0
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i].amount, creditors[j].amount)
    if (amount > 0.005) {
      result.push({ fromId: debtors[i].id, toId: creditors[j].id, amount: Math.round(amount * 100) / 100 })
    }
    debtors[i].amount -= amount
    creditors[j].amount -= amount
    if (debtors[i].amount < 0.005) i++
    if (creditors[j].amount < 0.005) j++
  }
  return result
}

// ── Main component ────────────────────────────────────────────────────

export function TripDetail({ trip, members, expenses, settlements, userId }: TripDetailProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>('overview')

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview',  label: 'Aperçu' },
    { id: 'expenses',  label: 'Dépenses' },
    { id: 'balance',   label: 'Solde' },
    { id: 'members',   label: 'Participants' },
  ]

  const isArchived = trip.status === 'archived'
  const isCreator  = trip.created_by === userId
  const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0)

  async function handleArchiveToggle() {
    const res = await fetch(`/api/trips/${trip.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: isArchived ? 'active' : 'archived' }),
    })
    if (res.ok) { toast.success(isArchived ? 'Voyage réactivé' : 'Voyage archivé'); router.refresh() }
    else toast.error('Erreur')
  }

  async function handleDelete() {
    if (!confirm('Supprimer ce voyage ? Cette action est irréversible.')) return
    const res = await fetch(`/api/trips/${trip.id}`, { method: 'DELETE' })
    if (res.ok) { toast.success('Voyage supprimé'); router.push('/trips') }
    else toast.error('Erreur')
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Back + header */}
      <div>
        <Link href="/trips" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors mb-4">
          <ChevronLeft size={15} /> Mes voyages
        </Link>
        <div className="flex items-start gap-4">
          <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center text-3xl shrink-0">
            {trip.emoji}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-2xl font-bold">{trip.name}</h1>
              {isArchived && <Badge variant="secondary" className="text-xs"><Archive size={10} className="mr-1" />Archivé</Badge>}
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-0.5 flex-wrap">
              {(trip.start_date || trip.end_date) && (
                <span>
                  {trip.start_date ? format(new Date(trip.start_date), 'dd MMM yyyy') : ''}
                  {trip.start_date && trip.end_date ? ' – ' : ''}
                  {trip.end_date ? format(new Date(trip.end_date), 'dd MMM yyyy') : ''}
                </span>
              )}
              <span className="flex items-center gap-1"><Users size={12} /> {members.length} participant{members.length > 1 ? 's' : ''}</span>
              <span className="flex items-center gap-1 font-medium text-foreground"><Wallet size={12} /> {fmt(totalSpent, trip.currency)}</span>
            </div>
          </div>
          {isCreator && (
            <div className="flex gap-2 shrink-0">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs" onClick={handleArchiveToggle}>
                {isArchived ? <><ArchiveRestore size={13} /> Réactiver</> : <><Archive size={13} /> Archiver</>}
              </Button>
              {isArchived && (
                <Button variant="outline" size="sm" className="gap-1.5 text-xs text-rose-500 hover:bg-rose-500/10 border-rose-500/30" onClick={handleDelete}>
                  <Trash2 size={13} /> Supprimer
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Tab nav */}
      <div className="flex gap-0 border-b border-border/50 overflow-x-auto">
        {tabs.map((tab) => (
          <button key={tab.id} onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors',
              activeTab === tab.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            )}>
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {activeTab === 'overview'  && <OverviewTab members={members} expenses={expenses} settlements={settlements} currency={trip.currency} />}
          {activeTab === 'expenses'  && <ExpensesTab tripId={trip.id} members={members} userId={userId} currency={trip.currency} expenses={expenses} isArchived={isArchived} onRefresh={() => router.refresh()} />}
          {activeTab === 'balance'   && <BalanceTab tripId={trip.id} members={members} userId={userId} expenses={expenses} settlements={settlements} currency={trip.currency} isArchived={isArchived} onRefresh={() => router.refresh()} />}
          {activeTab === 'members'   && <MembersTab tripId={trip.id} members={members} userId={userId} inviteCode={trip.invite_code} isCreator={isCreator} isArchived={isArchived} onRefresh={() => router.refresh()} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// ── Tab: Aperçu ───────────────────────────────────────────────────────

function OverviewTab({ members, expenses, settlements, currency }: {
  members: TripMember[]; expenses: TripExpense[]; settlements: TripSettlement[]; currency: string
}) {
  const totalSpent = expenses.reduce((s, e) => s + Number(e.amount), 0)

  // Per-member: total paid vs total owed
  const paid: Record<string, number> = {}
  const owed: Record<string, number> = {}
  for (const m of members) { paid[m.id] = 0; owed[m.id] = 0 }

  for (const exp of expenses) {
    paid[exp.paid_by] = (paid[exp.paid_by] ?? 0) + Number(exp.amount)
    for (const split of exp.splits) {
      owed[split.member_id] = (owed[split.member_id] ?? 0) + Number(split.amount)
    }
  }

  const balance: Record<string, number> = {}
  for (const m of members) {
    balance[m.id] = (paid[m.id] ?? 0) - (owed[m.id] ?? 0)
  }
  for (const s of settlements) {
    balance[s.from_member] = (balance[s.from_member] ?? 0) + Number(s.amount)
    balance[s.to_member]   = (balance[s.to_member]   ?? 0) - Number(s.amount)
  }

  if (expenses.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-10 text-center space-y-3">
        <Wallet size={40} className="mx-auto text-muted-foreground" />
        <p className="font-semibold">Aucune dépense</p>
        <p className="text-sm text-muted-foreground">Ajoutez des dépenses dans l'onglet "Dépenses"</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Total dépensé</p>
          <p className="text-2xl font-bold tabular-nums">{fmt(totalSpent, currency)}</p>
        </div>
        <div className="glass-card rounded-2xl p-4 space-y-1">
          <p className="text-xs text-muted-foreground">Par personne (moy.)</p>
          <p className="text-2xl font-bold tabular-nums">{members.length > 0 ? fmt(totalSpent / members.length, currency) : '—'}</p>
        </div>
      </div>

      {/* Per-member balance */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/50">
          <p className="font-semibold text-sm">Balance par participant</p>
        </div>
        <div className="divide-y divide-border/40">
          {members.map((m, i) => {
            const net = balance[m.id] ?? 0
            const totalPaid = paid[m.id] ?? 0
            const totalOwed = owed[m.id] ?? 0
            return (
              <motion.div key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
                className="flex items-center gap-3 px-5 py-3.5">
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback style={{ backgroundColor: m.color + '33', color: m.color }} className="text-xs font-bold">
                    {initials(m.display_name)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{m.display_name}</p>
                  <p className="text-xs text-muted-foreground">payé {fmt(totalPaid, currency)} · doit {fmt(totalOwed, currency)}</p>
                </div>
                <span className={cn('font-bold tabular-nums text-sm', net >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                  {net >= 0 ? '+' : ''}{fmt(net, currency)}
                </span>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Top expenses */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/50">
          <p className="font-semibold text-sm">Top dépenses</p>
        </div>
        <div className="divide-y divide-border/40">
          {[...expenses].sort((a, b) => Number(b.amount) - Number(a.amount)).slice(0, 5).map((exp, i) => {
            const payer = members.find((m) => m.id === exp.paid_by)
            return (
              <div key={exp.id} className="flex items-center gap-3 px-5 py-3">
                <div className="h-8 w-8 rounded-lg bg-border/30 flex items-center justify-center text-base">{categoryIcon(exp.category)}</div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{exp.description}</p>
                  <p className="text-xs text-muted-foreground">{payer?.display_name ?? '?'} · {format(new Date(exp.date), 'dd/MM')}</p>
                </div>
                <span className="font-semibold tabular-nums text-sm">{fmt(Number(exp.amount), currency)}</span>
                <span className="text-xs text-muted-foreground w-4 text-right">{i + 1}</span>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// ── Tab: Dépenses ─────────────────────────────────────────────────────

function ExpensesTab({ tripId, members, userId, currency, expenses, isArchived, onRefresh }: {
  tripId: string; members: TripMember[]; userId: string; currency: string
  expenses: TripExpense[]; isArchived: boolean; onRefresh: () => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  // Form state
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState('other')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [paidBy, setPaidBy] = useState(members[0]?.id ?? '')
  const [splitMode, setSplitMode] = useState<'equal' | 'custom'>('equal')
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({})

  const equalShare = amount && members.length > 0 ? Number(amount) / members.length : 0

  const customTotal = Object.values(customAmounts).reduce((s, v) => s + (Number(v) || 0), 0)
  const customValid = Math.abs(customTotal - Number(amount)) < 0.01

  function resetForm() {
    setDescription(''); setAmount(''); setCategory('other')
    setDate(new Date().toISOString().split('T')[0])
    setPaidBy(members[0]?.id ?? ''); setSplitMode('equal'); setCustomAmounts({})
  }

  async function handleSubmit() {
    if (!description.trim() || !amount || !paidBy) { toast.error('Remplissez tous les champs'); return }
    if (splitMode === 'custom' && !customValid) { toast.error(`Total des parts doit être ${fmt(Number(amount), currency)}`); return }

    const splits = members.map((m) => ({
      memberId: m.id,
      amount: splitMode === 'equal'
        ? Math.round(equalShare * 100) / 100
        : Math.round(Number(customAmounts[m.id] ?? 0) * 100) / 100,
    }))

    setLoading(true)
    try {
      const res = await fetch(`/api/trips/${tripId}/expenses`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paidBy, description: description.trim(), amount: Number(amount), currency, category, date, splits }),
      })
      if (res.ok) { toast.success('Dépense ajoutée'); setShowForm(false); resetForm(); onRefresh() }
      else { const e = await res.json(); toast.error(e.error) }
    } finally { setLoading(false) }
  }

  async function handleDelete(expenseId: string) {
    setDeleting(expenseId)
    try {
      await fetch(`/api/trips/${tripId}/expenses?expenseId=${expenseId}`, { method: 'DELETE' })
      toast.success('Dépense supprimée'); onRefresh()
    } finally { setDeleting(null) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{expenses.length} dépense{expenses.length > 1 ? 's' : ''}</p>
        {!isArchived && (
          <Button size="sm" className="gap-2 gradient-primary" onClick={() => { setShowForm((v) => !v); if (showForm) resetForm() }}>
            <Plus size={15} /> Ajouter
          </Button>
        )}
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
            className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-semibold text-sm">Nouvelle dépense</h3>

            {/* Category grid */}
            <div className="space-y-2">
              <Label>Catégorie</Label>
              <div className="grid grid-cols-5 gap-2">
                {TRIP_CATEGORIES.map((c) => (
                  <button key={c.id} type="button" onClick={() => setCategory(c.id)}
                    className={cn('flex flex-col items-center gap-1 py-2 rounded-xl text-xs border transition-colors',
                      category === c.id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground hover:border-primary/40')}>
                    <span className="text-lg">{c.icon}</span>
                    <span className="leading-tight text-center" style={{ fontSize: '10px' }}>{c.label.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Description</Label>
                <Input placeholder="Dîner, taxi, hôtel…" value={description} onChange={(e) => setDescription(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Montant ({currency})</Label>
                <Input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Payé par</Label>
                <Select value={paidBy} onValueChange={(v) => setPaidBy(v ?? members[0]?.id)}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">
                      {members.find((m) => m.id === paidBy)?.display_name ?? 'Choisir…'}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((m) => (
                      <SelectItem key={m.id} value={m.id}>
                        <span className="flex items-center gap-2">
                          <span className="h-2 w-2 rounded-full inline-block shrink-0" style={{ backgroundColor: m.color }} />
                          {m.display_name}{m.user_id === userId ? ' (vous)' : ''}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Split mode */}
            <div className="space-y-3">
              <Label>Répartition</Label>
              <div className="flex gap-2">
                {([{ id: 'equal', label: 'Équitable' }, { id: 'custom', label: 'Personnalisé' }] as const).map(({ id, label }) => (
                  <button key={id} type="button" onClick={() => setSplitMode(id)}
                    className={cn('flex-1 py-2 rounded-xl text-xs font-medium border transition-colors',
                      splitMode === id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground')}>
                    {label}
                  </button>
                ))}
              </div>

              {splitMode === 'equal' && amount && (
                <div className="space-y-1.5">
                  {members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-sm px-1">
                      <span className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                        <span className="text-muted-foreground">{m.display_name}{m.user_id === userId ? ' (vous)' : ''}</span>
                      </span>
                      <span className={cn('font-medium tabular-nums', m.id === paidBy ? 'text-muted-foreground' : 'text-primary')}>
                        {fmt(equalShare, currency)}{m.id === paidBy ? ' (payeur)' : ''}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {splitMode === 'custom' && (
                <div className="space-y-2">
                  {members.map((m) => (
                    <div key={m.id} className="flex items-center gap-3">
                      <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: m.color }} />
                      <span className="text-sm text-muted-foreground flex-1 truncate">
                        {m.display_name}{m.user_id === userId ? ' (vous)' : ''}
                      </span>
                      <Input type="number" min="0" step="0.01" className="w-28 text-right"
                        placeholder="0.00"
                        value={customAmounts[m.id] ?? ''}
                        onChange={(e) => setCustomAmounts((prev) => ({ ...prev, [m.id]: e.target.value }))}
                      />
                      <span className="text-sm text-muted-foreground w-8">{currency}</span>
                    </div>
                  ))}
                  {amount && (
                    <p className={cn('text-xs text-right', customValid ? 'text-emerald-400' : 'text-rose-400')}>
                      Total : {fmt(customTotal, currency)} / {fmt(Number(amount), currency)} {customValid ? '✓' : ''}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => { setShowForm(false); resetForm() }}>Annuler</Button>
              <Button className="flex-1 gradient-primary" onClick={handleSubmit} disabled={loading}>
                {loading ? 'Ajout…' : 'Ajouter'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {expenses.length === 0 && !showForm ? (
        <div className="glass-card rounded-2xl p-10 text-center text-muted-foreground text-sm">
          Aucune dépense enregistrée
        </div>
      ) : (
        <div className="space-y-2">
          {expenses.map((exp, i) => {
            const payer = members.find((m) => m.id === exp.paid_by)
            return (
              <motion.div key={exp.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-border/30 flex items-center justify-center text-xl shrink-0">
                      {categoryIcon(exp.category)}
                    </div>
                    <div>
                      <p className="font-medium text-sm">{exp.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(new Date(exp.date), 'dd/MM/yyyy')} · {payer?.display_name ?? '?'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-bold tabular-nums text-sm">{fmt(Number(exp.amount), exp.currency)}</span>
                    {!isArchived && (
                      <button onClick={() => handleDelete(exp.id)} disabled={deleting === exp.id}
                        className="text-muted-foreground hover:text-rose-400 transition-colors p-1">
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
                {exp.splits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {exp.splits.map((s) => {
                      const m = members.find((m) => m.id === s.member_id)
                      return (
                        <span key={s.id} className="text-xs px-2 py-0.5 rounded-full border border-border/50 text-muted-foreground" style={{ borderColor: (m?.color ?? '#666') + '40' }}>
                          <span style={{ color: m?.color }}>{m?.display_name ?? '?'}</span>
                          {' '}{fmt(Number(s.amount), exp.currency)}
                        </span>
                      )
                    })}
                  </div>
                )}
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Tab: Solde ────────────────────────────────────────────────────────

function BalanceTab({ tripId, members, userId, expenses, settlements, currency, isArchived, onRefresh }: {
  tripId: string; members: TripMember[]; userId: string
  expenses: TripExpense[]; settlements: TripSettlement[]
  currency: string; isArchived: boolean; onRefresh: () => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [settling, setSettling] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [fromMember, setFromMember] = useState(members[0]?.id ?? '')
  const [toMember, setToMember] = useState(members[1]?.id ?? '')
  const [settleAmount, setSettleAmount] = useState('')
  const [settleNote, setSettleNote] = useState('')
  const [settleDate, setSettleDate] = useState(new Date().toISOString().split('T')[0])

  const debts = computeDebts(members, expenses, settlements)

  function memberName(id: string) { return members.find((m) => m.id === id)?.display_name ?? '?' }
  function memberColor(id: string) { return members.find((m) => m.id === id)?.color ?? '#666' }

  async function handleQuickSettle(debt: Debt) {
    const key = `${debt.fromId}|${debt.toId}`
    setSettling(key)
    try {
      const res = await fetch(`/api/trips/${tripId}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromMember: debt.fromId, toMember: debt.toId, amount: debt.amount }),
      })
      if (res.ok) { toast.success('Remboursement enregistré'); onRefresh() }
      else toast.error('Erreur')
    } finally { setSettling(null) }
  }

  async function handleManualSettle() {
    if (!fromMember || !toMember || !settleAmount) { toast.error('Remplissez tous les champs'); return }
    if (fromMember === toMember) { toast.error('Choisissez deux personnes différentes'); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/trips/${tripId}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromMember, toMember, amount: Number(settleAmount), date: settleDate, note: settleNote || null }),
      })
      if (res.ok) {
        toast.success('Remboursement enregistré'); setShowForm(false)
        setSettleAmount(''); setSettleNote(''); setFromMember(members[0]?.id ?? ''); setToMember(members[1]?.id ?? '')
        onRefresh()
      } else { const e = await res.json(); toast.error(e.error) }
    } finally { setLoading(false) }
  }

  async function handleDeleteSettlement(id: string) {
    await fetch(`/api/trips/${tripId}/settle?settlementId=${id}`, { method: 'DELETE' })
    toast.success('Remboursement annulé'); onRefresh()
  }

  return (
    <div className="space-y-4">
      {/* Debts */}
      {debts.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center space-y-3">
          <CheckCircle2 size={40} className="mx-auto text-emerald-500" />
          <p className="font-semibold">Tout le monde est à l'équilibre</p>
          <p className="text-sm text-muted-foreground">
            {expenses.length === 0 ? 'Ajoutez des dépenses dans l\'onglet Dépenses' : 'Aucune dette en cours dans ce voyage'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-muted-foreground">{debts.length} transfert{debts.length > 1 ? 's' : ''} pour solder les comptes</p>
          {debts.map((debt, i) => {
            const key = `${debt.fromId}|${debt.toId}`
            const isInvolved = debt.fromId === userId || debt.toId === userId
            const myMember = members.find((m) => m.user_id === userId)
            const imDebtor = myMember && debt.fromId === myMember.id
            return (
              <motion.div key={key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="glass-card rounded-2xl p-4 flex items-center gap-3">
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback style={{ backgroundColor: memberColor(debt.fromId) + '33', color: memberColor(debt.fromId) }} className="text-xs font-bold">
                    {initials(memberName(debt.fromId))}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium leading-snug">
                    <span style={{ color: memberColor(debt.fromId) }}>{memberName(debt.fromId)}</span>
                    <span className="text-muted-foreground mx-1.5">doit</span>
                    <span className="font-bold text-foreground">{fmt(debt.amount, currency)}</span>
                    <span className="text-muted-foreground mx-1.5">à</span>
                    <span style={{ color: memberColor(debt.toId) }}>{memberName(debt.toId)}</span>
                  </p>
                  {imDebtor && <p className="text-xs text-primary mt-0.5">C'est vous qui devez rembourser</p>}
                </div>
                <Avatar className="h-9 w-9 shrink-0">
                  <AvatarFallback style={{ backgroundColor: memberColor(debt.toId) + '33', color: memberColor(debt.toId) }} className="text-xs font-bold">
                    {initials(memberName(debt.toId))}
                  </AvatarFallback>
                </Avatar>
                {!isArchived && (isInvolved || true) && (
                  <Button size="sm" variant="outline" disabled={settling === key}
                    className="shrink-0 gap-1.5 text-xs border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                    onClick={() => handleQuickSettle(debt)}>
                    <CheckCircle2 size={13} /> Régler
                  </Button>
                )}
              </motion.div>
            )
          })}
        </div>
      )}

      {/* Manual settle */}
      {!isArchived && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">Remboursement partiel ou manuel</p>
          <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowForm((v) => !v)}>
            <Banknote size={14} /> Enregistrer
          </Button>
        </div>
      )}

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}
            className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-semibold text-sm">Enregistrer un remboursement</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>De</Label>
                <Select value={fromMember} onValueChange={(v) => setFromMember(v ?? members[0]?.id)}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">{memberName(fromMember)}</span>
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((m) => <SelectItem key={m.id} value={m.id}>{m.display_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>À</Label>
                <Select value={toMember} onValueChange={(v) => setToMember(v ?? members[1]?.id)}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">{memberName(toMember)}</span>
                  </SelectTrigger>
                  <SelectContent>
                    {members.filter((m) => m.id !== fromMember).map((m) => <SelectItem key={m.id} value={m.id}>{m.display_name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Montant ({currency})</Label>
                <Input type="number" min="0" step="0.01" placeholder="0.00" value={settleAmount} onChange={(e) => setSettleAmount(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={settleDate} onChange={(e) => setSettleDate(e.target.value)} />
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Note <span className="text-muted-foreground">(optionnel)</span></Label>
                <Input placeholder="Virement PayPal, cash…" value={settleNote} onChange={(e) => setSettleNote(e.target.value)} />
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Annuler</Button>
              <Button className="flex-1 gradient-primary" onClick={handleManualSettle} disabled={loading}>
                {loading ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settlements history */}
      {settlements.length > 0 && (
        <div className="glass-card rounded-2xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border/50">
            <p className="font-semibold text-sm">Remboursements enregistrés</p>
          </div>
          <div className="divide-y divide-border/40">
            {settlements.map((s) => (
              <div key={s.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium">
                    <span style={{ color: memberColor(s.from_member) }}>{memberName(s.from_member)}</span>
                    <ArrowRight size={13} className="inline mx-1.5 text-muted-foreground" />
                    <span style={{ color: memberColor(s.to_member) }}>{memberName(s.to_member)}</span>
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(s.date), 'dd/MM/yyyy')}{s.note ? ` · ${s.note}` : ''}
                  </p>
                </div>
                <span className="font-semibold tabular-nums text-sm text-emerald-400">
                  {fmt(Number(s.amount), currency)}
                </span>
                {!isArchived && (
                  <button onClick={() => handleDeleteSettlement(s.id)}
                    className="text-muted-foreground hover:text-rose-400 transition-colors p-1">
                    <Trash2 size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ── Tab: Participants ─────────────────────────────────────────────────

function MembersTab({ tripId, members, userId, inviteCode, isCreator, isArchived, onRefresh }: {
  tripId: string; members: TripMember[]; userId: string; inviteCode: string
  isCreator: boolean; isArchived: boolean; onRefresh: () => void
}) {
  const [showAdd, setShowAdd] = useState(false)
  const [newName, setNewName] = useState('')
  const [loading, setLoading] = useState(false)
  const [removing, setRemoving] = useState<string | null>(null)

  function copyCode() {
    navigator.clipboard.writeText(inviteCode)
    toast.success('Code copié !')
  }

  async function handleAdd() {
    if (!newName.trim()) { toast.error('Entrez un prénom'); return }
    setLoading(true)
    try {
      const res = await fetch(`/api/trips/${tripId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName: newName.trim() }),
      })
      if (res.ok) { toast.success('Participant ajouté'); setNewName(''); setShowAdd(false); onRefresh() }
      else { const e = await res.json(); toast.error(e.error) }
    } finally { setLoading(false) }
  }

  async function handleRemove(memberId: string) {
    setRemoving(memberId)
    try {
      await fetch(`/api/trips/${tripId}/members?memberId=${memberId}`, { method: 'DELETE' })
      toast.success('Participant retiré'); onRefresh()
    } finally { setRemoving(null) }
  }

  return (
    <div className="space-y-4">
      {/* Invite code */}
      <div className="glass-card rounded-2xl p-5 flex items-center justify-between">
        <div>
          <p className="font-semibold text-sm">Code d'invitation</p>
          <p className="text-xs text-muted-foreground mt-0.5">Partagez ce code pour inviter des membres inscrits</p>
        </div>
        <div className="flex items-center gap-3">
          <code className="text-2xl font-bold tracking-widest text-primary">{inviteCode}</code>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={copyCode}><Copy size={14} /></Button>
        </div>
      </div>

      {/* Members list */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/50 flex items-center justify-between">
          <p className="font-semibold text-sm">Participants ({members.length})</p>
          {!isArchived && (
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => setShowAdd((v) => !v)}>
              <UserPlus size={13} /> Ajouter un invité
            </Button>
          )}
        </div>

        <AnimatePresence>
          {showAdd && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="px-5 py-4 border-b border-border/40 space-y-3 bg-border/5">
              <p className="text-xs text-muted-foreground">Ajoutez une personne sans compte Balens (invité)</p>
              <div className="flex gap-2">
                <Input placeholder="Prénom (ex: Marie)" value={newName} onChange={(e) => setNewName(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAdd()} />
                <Button onClick={handleAdd} disabled={loading || !newName.trim()} className="gradient-primary shrink-0">
                  {loading ? '…' : 'Ajouter'}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="divide-y divide-border/40">
          {members.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.04 }}
              className="flex items-center gap-3 px-5 py-3.5">
              <Avatar className="h-9 w-9">
                <AvatarFallback style={{ backgroundColor: m.color + '33', color: m.color }} className="text-xs font-bold">
                  {initials(m.display_name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{m.display_name}{m.user_id === userId ? ' (vous)' : ''}</p>
                <p className="text-xs text-muted-foreground">{m.user_id ? 'Compte Balens' : 'Invité'}</p>
              </div>
              {!m.user_id && isCreator && !isArchived && (
                <button onClick={() => handleRemove(m.id)} disabled={removing === m.id}
                  className="text-muted-foreground hover:text-rose-400 transition-colors p-1">
                  <Trash2 size={13} />
                </button>
              )}
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
