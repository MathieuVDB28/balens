'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { toast } from 'sonner'
import { Copy, Users, UserPlus, Home, Crown, Plus, CheckCircle2, ArrowRight, Trash2, TrendingUp, TrendingDown, Minus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { format } from 'date-fns'

// ── Types ─────────────────────────────────────────────────────────────

type Member = { id: string; user_id: string; role: string; contribution_pct: number | null; user: { id: string; name: string | null; email: string | null; image: string | null } }
type Category = { id: string; name: string; icon: string; color: string }
type Split = { payer_id: string; debtor_id: string; amount: number }
type BalanceEntry = { debtorId: string; creditorId: string; amount: number }

interface HouseholdClientProps {
  household: Record<string, unknown> | null
  members: Member[]
  userId: string
  locale: string
  currency: string
  sharedTransactions: Record<string, unknown>[]
  unsettledSplits: Split[]
  householdBudgets: Record<string, unknown>[]
  consolidatedStats: { userId: string; income: number; expenses: number }[]
  categories: Category[]
}

type Tab = 'members' | 'shared' | 'balance' | 'budgets' | 'consolidated'
type Frequency = 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly'

// ── Helpers ───────────────────────────────────────────────────────────

function fmt(n: number, currency: string) {
  return new Intl.NumberFormat('fr-FR', { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n)
}

function initials(name: string | null) {
  return (name ?? '?').split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()
}

function computeBalances(splits: Split[]): BalanceEntry[] {
  const net: Record<string, Record<string, number>> = {}
  for (const s of splits) {
    if (!net[s.debtor_id]) net[s.debtor_id] = {}
    net[s.debtor_id][s.payer_id] = (net[s.debtor_id][s.payer_id] ?? 0) + Number(s.amount)
  }
  const result: BalanceEntry[] = []
  const seen = new Set<string>()
  for (const [debtor, creditors] of Object.entries(net)) {
    for (const [creditor] of Object.entries(creditors)) {
      const key = [debtor, creditor].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      const dOwesC = net[debtor]?.[creditor] ?? 0
      const cOwesD = net[creditor]?.[debtor] ?? 0
      const netAmt = dOwesC - cOwesD
      if (netAmt > 0.005) result.push({ debtorId: debtor, creditorId: creditor, amount: netAmt })
      else if (netAmt < -0.005) result.push({ debtorId: creditor, creditorId: debtor, amount: -netAmt })
    }
  }
  return result
}

// ── Main component ────────────────────────────────────────────────────

export function HouseholdClient({ household, members, userId, locale, currency, sharedTransactions, unsettledSplits, householdBudgets, consolidatedStats, categories }: HouseholdClientProps) {
  const router = useRouter()
  const [activeTab, setActiveTab] = useState<Tab>('members')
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
      if (res.ok) { toast.success('Foyer créé'); router.refresh() }
    } finally { setLoading(false) }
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
      if (res.ok) { toast.success('Foyer rejoint'); router.refresh() }
      else toast.error('Code invalide')
    } finally { setLoading(false) }
  }

  // ── No household ──────────────────────────────────────────────────

  if (!household) {
    return (
      <div className="space-y-6 max-w-lg">
        <div>
          <h1 className="text-2xl font-bold">Foyer</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Pas encore de foyer</p>
        </div>
        <div className="glass-card rounded-2xl p-8 text-center space-y-4">
          <Home size={40} className="mx-auto text-muted-foreground" />
          <p className="text-muted-foreground text-sm">Créez ou rejoignez un foyer pour partager vos finances</p>
          <div className="flex gap-3 justify-center">
            <Button variant="outline" className="gap-2" onClick={() => setView('create')}><UserPlus size={16} /> Créer</Button>
            <Button variant="outline" className="gap-2" onClick={() => setView('join')}><Users size={16} /> Rejoindre</Button>
          </div>
        </div>
        {view === 'create' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-semibold">Créer un foyer</h3>
            <div className="space-y-1.5">
              <Label>Nom du foyer</Label>
              <Input placeholder="Famille Dupont" value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
            </div>
            <Button className="w-full gradient-primary" onClick={handleCreate} disabled={loading || !householdName}>Créer</Button>
          </motion.div>
        )}
        {view === 'join' && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card rounded-2xl p-6 space-y-4">
            <h3 className="font-semibold">Rejoindre un foyer</h3>
            <div className="space-y-1.5">
              <Label>Code d'invitation</Label>
              <Input placeholder="ABC123" className="uppercase tracking-widest" value={inviteCode} onChange={(e) => setInviteCode(e.target.value.toUpperCase())} />
            </div>
            <Button className="w-full gradient-primary" onClick={handleJoin} disabled={loading || !inviteCode}>Rejoindre</Button>
          </motion.div>
        )}
      </div>
    )
  }

  // ── Tabs ──────────────────────────────────────────────────────────

  const householdId = household.id as string
  const tabs: { id: Tab; label: string }[] = [
    { id: 'members', label: 'Membres' },
    { id: 'shared', label: 'Dépenses' },
    { id: 'balance', label: 'Solde' },
    { id: 'budgets', label: 'Budgets' },
    { id: 'consolidated', label: 'Consolidé' },
  ]

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold">Foyer</h1>
        <p className="text-sm text-muted-foreground mt-0.5">{household.name as string}</p>
      </div>

      {/* Tab nav */}
      <div className="flex gap-0 border-b border-border/50 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 -mb-px transition-colors',
              activeTab === tab.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={activeTab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
          {activeTab === 'members'     && <MembersTab household={household} members={members} userId={userId} householdId={householdId} onRefresh={() => router.refresh()} />}
          {activeTab === 'shared'      && <SharedTab householdId={householdId} members={members} userId={userId} currency={currency} categories={categories} sharedTransactions={sharedTransactions} onRefresh={() => router.refresh()} />}
          {activeTab === 'balance'     && <BalanceTab unsettledSplits={unsettledSplits} members={members} userId={userId} householdId={householdId} currency={currency} onRefresh={() => router.refresh()} />}
          {activeTab === 'budgets'     && <BudgetsTab householdId={householdId} householdBudgets={householdBudgets} categories={categories} currency={currency} onRefresh={() => router.refresh()} />}
          {activeTab === 'consolidated' && <ConsolidatedTab consolidatedStats={consolidatedStats} members={members} currency={currency} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

// ── Tab: Membres ──────────────────────────────────────────────────────

function MembersTab({ household, members, userId, householdId, onRefresh }: {
  household: Record<string, unknown>; members: Member[]; userId: string; householdId: string; onRefresh: () => void
}) {
  const [editingPct, setEditingPct] = useState(false)
  const [pcts, setPcts] = useState<Record<string, string>>(() =>
    Object.fromEntries(members.map((m) => [m.user_id, m.contribution_pct != null ? String(m.contribution_pct) : '']))
  )
  const [saving, setSaving] = useState(false)

  const total = Object.values(pcts).reduce((s, v) => s + (Number(v) || 0), 0)
  const isValid = Math.abs(total - 100) <= 0.5
  const configured = members.every((m) => m.contribution_pct != null)

  function copyCode() {
    navigator.clipboard.writeText(household.invite_code as string)
    toast.success('Code copié !')
  }

  async function savePcts() {
    if (!isValid) return
    setSaving(true)
    try {
      const res = await fetch('/api/household/contribution', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          householdId,
          contributions: members.map((m) => ({ userId: m.user_id, pct: Number(pcts[m.user_id] ?? 0) })),
        }),
      })
      if (res.ok) { toast.success('Prorata enregistré'); setEditingPct(false); onRefresh() }
      else { const e = await res.json(); toast.error(e.error) }
    } finally { setSaving(false) }
  }

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl p-5 flex items-center justify-between">
        <div>
          <p className="font-semibold text-sm">Code d'invitation</p>
          <p className="text-xs text-muted-foreground mt-0.5">Partagez ce code pour inviter des membres</p>
        </div>
        <div className="flex items-center gap-3">
          <code className="text-xl font-bold tracking-widest text-primary">{household.invite_code as string}</code>
          <Button variant="outline" size="icon" className="h-8 w-8" onClick={copyCode}><Copy size={14} /></Button>
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/50">
          <p className="font-semibold text-sm">Membres ({members.length})</p>
        </div>
        <div className="divide-y divide-border/40">
          {members.map((m, i) => (
            <motion.div key={m.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.05 }} className="flex items-center gap-3 px-5 py-3.5">
              <Avatar className="h-9 w-9">
                <AvatarImage src={m.user?.image ?? undefined} />
                <AvatarFallback className="bg-primary/20 text-primary text-xs">{initials(m.user?.name ?? null)}</AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-medium truncate">{m.user?.name ?? 'Membre'}</p>
                  {m.user_id === userId && <span className="text-xs text-muted-foreground">(vous)</span>}
                </div>
                <p className="text-xs text-muted-foreground truncate">{m.user?.email ?? ''}</p>
              </div>
              {m.role === 'owner' && <Badge variant="secondary" className="gap-1 text-xs"><Crown size={10} /> Propriétaire</Badge>}
              {m.contribution_pct != null && (
                <span className="text-xs font-semibold text-primary tabular-nums w-10 text-right">{m.contribution_pct}%</span>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Prorata configuration */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/50 flex items-center justify-between">
          <div>
            <p className="font-semibold text-sm">Répartition prorata</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {configured ? 'Prorata configuré — disponible dans les dépenses' : 'Définissez la part de chacun pour activer le mode prorata'}
            </p>
          </div>
          {!editingPct && (
            <Button size="sm" variant="outline" onClick={() => setEditingPct(true)}>
              {configured ? 'Modifier' : 'Configurer'}
            </Button>
          )}
        </div>

        {!editingPct && configured && (
          <div className="px-5 py-4 space-y-3">
            {members.map((m) => (
              <div key={m.user_id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">{m.user?.name ?? 'Membre'}</span>
                  <span className="font-semibold tabular-nums">{m.contribution_pct}%</span>
                </div>
                <div className="h-1.5 bg-border/40 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-primary" style={{ width: `${m.contribution_pct}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}

        <AnimatePresence>
          {editingPct && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="p-5 space-y-4">
              {members.map((m) => (
                <div key={m.user_id} className="flex items-center gap-3">
                  <Avatar className="h-7 w-7 shrink-0">
                    <AvatarImage src={m.user?.image ?? undefined} />
                    <AvatarFallback className="bg-primary/20 text-primary text-xs">{initials(m.user?.name ?? null)}</AvatarFallback>
                  </Avatar>
                  <span className="text-sm flex-1 truncate">{m.user?.name ?? 'Membre'}{m.user_id === userId ? ' (vous)' : ''}</span>
                  <div className="flex items-center gap-1.5">
                    <Input
                      type="number" min="0" max="100" step="0.5" className="w-20 text-right"
                      value={pcts[m.user_id] ?? ''}
                      onChange={(e) => setPcts((p) => ({ ...p, [m.user_id]: e.target.value }))}
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                </div>
              ))}
              <div className={cn('text-xs text-right', isValid ? 'text-emerald-400' : 'text-rose-400')}>
                Total : {total.toFixed(1)}% {isValid ? '✓' : '(doit être 100%)'}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setEditingPct(false)}>Annuler</Button>
                <Button className="flex-1 gradient-primary" disabled={!isValid || saving} onClick={savePcts}>
                  {saving ? 'Enregistrement…' : 'Enregistrer'}
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}

// ── Tab: Dépenses partagées ───────────────────────────────────────────

function SharedTab({ householdId, members, userId, currency, categories, sharedTransactions, onRefresh }: {
  householdId: string; members: Member[]; userId: string; currency: string
  categories: Category[]; sharedTransactions: Record<string, unknown>[]; onRefresh: () => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [desc, setDesc] = useState('')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [paidBy, setPaidBy] = useState(userId)
  const [splitMode, setSplitMode] = useState<'equal' | 'prorata' | 'custom'>('equal')
  const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({})
  const [isRecurring, setIsRecurring] = useState(false)
  const [frequency, setFrequency] = useState<Frequency>('monthly')

  const otherMembers = members.filter((m) => m.user_id !== paidBy)
  const equalShare = amount && members.length > 0 ? Number(amount) / members.length : 0
  const prorataConfigured = members.every((m) => m.contribution_pct != null)
  const prorataShare = (memberId: string) => {
    const pct = members.find((m) => m.user_id === memberId)?.contribution_pct ?? 0
    return Number(amount) * (Number(pct) / 100)
  }

  async function handleSubmit() {
    if (!desc || !amount || !categoryId) { toast.error('Remplissez tous les champs'); return }
    setLoading(true)
    const splits = otherMembers.map((m) => ({
      userId: m.user_id,
      amount:
        splitMode === 'equal'   ? Math.round(equalShare * 100) / 100 :
        splitMode === 'prorata' ? Math.round(prorataShare(m.user_id) * 100) / 100 :
        Number(customAmounts[m.user_id] ?? 0),
    }))
    try {
      const res = await fetch('/api/household/shared-transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ householdId, description: desc, amount: Number(amount), categoryId, date, paidBy, splits, isRecurring, frequency: isRecurring ? frequency : undefined }),
      })
      if (res.ok) {
        toast.success('Dépense ajoutée')
        setShowForm(false); setDesc(''); setAmount(''); setCategoryId(''); setSplitMode('equal'); setCustomAmounts({}); setIsRecurring(false)
        onRefresh()
      } else {
        const err = await res.json()
        toast.error(err.error ?? 'Erreur')
      }
    } finally { setLoading(false) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{sharedTransactions.length} dépense(s) partagée(s)</p>
        <Button size="sm" className="gap-2 gradient-primary" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> Ajouter
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-semibold text-sm">Nouvelle dépense partagée</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Description</Label>
                <Input placeholder="Courses, restaurant…" value={desc} onChange={(e) => setDesc(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Montant (€)</Label>
                <Input type="number" min="0" step="0.01" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Date</Label>
                <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Catégorie</Label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? '')}>
                  <SelectTrigger>
                    <span className={cn('flex flex-1 text-left text-sm', !categoryId && 'text-muted-foreground')}>
                      {categoryId ? (() => { const c = categories.find((c) => c.id === categoryId); return c ? `${c.icon} ${c.name}` : 'Choisir…' })() : 'Choisir…'}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Payé par</Label>
                <Select value={paidBy} onValueChange={(v) => setPaidBy(v ?? userId)}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">
                      {(() => { const m = members.find((m) => m.user_id === paidBy); return `${m?.user?.name ?? 'Membre'}${paidBy === userId ? ' (vous)' : ''}` })()}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {members.map((m) => (
                      <SelectItem key={m.user_id} value={m.user_id}>{m.user?.name ?? 'Membre'}{m.user_id === userId ? ' (vous)' : ''}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            {/* Split mode */}
            <div className="space-y-3">
              <Label>Répartition</Label>
              <div className="flex gap-2">
                {([
                  { id: 'equal', label: 'Équitable' },
                  { id: 'prorata', label: `Prorata${prorataConfigured ? '' : ' (non config.)'}` },
                  { id: 'custom', label: 'Personnalisé' },
                ] as const).map(({ id, label }) => (
                  <button key={id} type="button"
                    disabled={id === 'prorata' && !prorataConfigured}
                    onClick={() => setSplitMode(id)}
                    className={cn('flex-1 py-2 rounded-xl text-xs font-medium border transition-colors',
                      splitMode === id ? 'border-primary bg-primary/10 text-primary' : 'border-border text-muted-foreground',
                      id === 'prorata' && !prorataConfigured && 'opacity-40 cursor-not-allowed')}>
                    {label}
                  </button>
                ))}
              </div>

              {(splitMode === 'equal' || splitMode === 'prorata') && amount && (
                <div className="space-y-1">
                  {members.map((m) => {
                    const share = splitMode === 'equal' ? equalShare : prorataShare(m.user_id)
                    const isPayer = m.user_id === paidBy
                    return (
                      <div key={m.user_id} className="flex items-center justify-between text-sm px-1">
                        <span className="text-muted-foreground">
                          {m.user?.name ?? 'Membre'}{m.user_id === userId ? ' (vous)' : ''}
                          {splitMode === 'prorata' && <span className="text-xs ml-1 opacity-60">{m.contribution_pct}%</span>}
                        </span>
                        <span className={cn('font-medium tabular-nums', isPayer ? 'text-muted-foreground line-through' : 'text-primary')}>
                          {fmt(share, currency)}{isPayer ? ' (payeur)' : ' doit'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              )}

              {splitMode === 'custom' && (
                <div className="space-y-2">
                  {otherMembers.map((m) => (
                    <div key={m.user_id} className="flex items-center gap-3">
                      <span className="text-sm text-muted-foreground flex-1">{m.user?.name ?? 'Membre'} doit</span>
                      <Input type="number" min="0" step="0.01" className="w-28" placeholder="0.00"
                        value={customAmounts[m.user_id] ?? ''}
                        onChange={(e) => setCustomAmounts((prev) => ({ ...prev, [m.user_id]: e.target.value }))} />
                      <span className="text-sm text-muted-foreground">€</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {/* Récurrence */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">Dépense récurrente</p>
                <p className="text-xs text-muted-foreground">Se répète automatiquement</p>
              </div>
              <Switch checked={isRecurring} onCheckedChange={setIsRecurring} />
            </div>
            {isRecurring && (
              <div className="space-y-1.5">
                <Label>Fréquence</Label>
                <Select value={frequency} onValueChange={(v) => setFrequency((v ?? 'monthly') as Frequency)}>
                  <SelectTrigger>
                    <span className="flex flex-1 text-left text-sm">
                      {({ daily: 'Quotidien', weekly: 'Hebdomadaire', biweekly: 'Bi-hebdomadaire', monthly: 'Mensuel', yearly: 'Annuel' })[frequency]}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Quotidien</SelectItem>
                    <SelectItem value="weekly">Hebdomadaire</SelectItem>
                    <SelectItem value="biweekly">Bi-hebdomadaire</SelectItem>
                    <SelectItem value="monthly">Mensuel</SelectItem>
                    <SelectItem value="yearly">Annuel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Annuler</Button>
              <Button className="flex-1 gradient-primary" onClick={handleSubmit} disabled={loading}>
                {loading ? 'Ajout…' : 'Ajouter'}
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sharedTransactions.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-muted-foreground text-sm">Aucune dépense partagée</div>
      ) : (
        <div className="space-y-2">
          {sharedTransactions.map((tx, i) => {
            const cat = tx.category as Record<string, unknown> | undefined
            const splits = (tx.splits as Record<string, unknown>[]) ?? []
            const txDate = tx.date ? format(new Date(tx.date as string), 'dd/MM/yyyy') : ''
            return (
              <motion.div key={tx.id as string} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                className="glass-card rounded-2xl p-4 space-y-2">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-xl flex items-center justify-center text-lg bg-border/30">{cat?.icon as string ?? '💸'}</div>
                    <div>
                      <p className="font-medium text-sm">{tx.description as string}</p>
                      <p className="text-xs text-muted-foreground">{txDate} · Payé par {members.find((m) => m.user_id === tx.user_id)?.user?.name ?? 'Membre'}</p>
                    </div>
                  </div>
                  <span className="font-bold tabular-nums text-sm amount-negative">-{fmt(Number(tx.amount), currency)}</span>
                </div>
                {splits.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {splits.map((s) => {
                      const member = members.find((m) => m.user_id === (s.debtor_id as string))
                      return (
                        <span key={s.id as string} className={cn('text-xs px-2 py-0.5 rounded-full border',
                          s.is_settled ? 'border-emerald-500/30 text-emerald-500' : 'border-rose-500/30 text-rose-400')}>
                          {member?.user?.name ?? 'Membre'} {fmt(Number(s.amount), currency)}
                          {s.is_settled ? ' ✓' : ''}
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

function BalanceTab({ unsettledSplits, members, userId, householdId, currency, onRefresh }: {
  unsettledSplits: Split[]; members: Member[]; userId: string; householdId: string; currency: string; onRefresh: () => void
}) {
  const [settling, setSettling] = useState<string | null>(null)
  const balances = computeBalances(unsettledSplits)

  function memberName(id: string) {
    return members.find((m) => m.user_id === id)?.user?.name ?? 'Membre'
  }
  function memberImage(id: string) {
    return members.find((m) => m.user_id === id)?.user?.image ?? undefined
  }

  async function handleSettle(debtorId: string, creditorId: string) {
    const key = `${debtorId}|${creditorId}`
    setSettling(key)
    try {
      await fetch('/api/household/settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ debtorId, creditorId, householdId }),
      })
      toast.success('Solde réglé !')
      onRefresh()
    } finally { setSettling(null) }
  }

  if (balances.length === 0) {
    return (
      <div className="glass-card rounded-2xl p-10 text-center space-y-3">
        <CheckCircle2 size={40} className="mx-auto text-emerald-500" />
        <p className="font-semibold">Tout le monde est à l'équilibre</p>
        <p className="text-sm text-muted-foreground">Aucune dette en cours dans votre foyer</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">{balances.length} solde(s) en attente</p>
      {balances.map((b, i) => {
        const isInvolved = b.debtorId === userId || b.creditorId === userId
        const key = `${b.debtorId}|${b.creditorId}`
        return (
          <motion.div key={key} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
            className="glass-card rounded-2xl p-4 flex items-center gap-4">
            <Avatar className="h-9 w-9">
              <AvatarImage src={memberImage(b.debtorId)} />
              <AvatarFallback className="bg-rose-500/20 text-rose-400 text-xs">{initials(memberName(b.debtorId))}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">
                <span className="text-rose-400">{memberName(b.debtorId)}</span>
                <span className="text-muted-foreground mx-1.5">doit</span>
                <span className="font-bold text-foreground">{fmt(b.amount, currency)}</span>
                <span className="text-muted-foreground mx-1.5">à</span>
                <span className="text-emerald-400">{memberName(b.creditorId)}</span>
              </p>
            </div>
            <Avatar className="h-9 w-9">
              <AvatarImage src={memberImage(b.creditorId)} />
              <AvatarFallback className="bg-emerald-500/20 text-emerald-400 text-xs">{initials(memberName(b.creditorId))}</AvatarFallback>
            </Avatar>
            {isInvolved && (
              <Button size="sm" variant="outline" className="shrink-0 gap-1.5 text-xs border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10"
                disabled={settling === key}
                onClick={() => handleSettle(b.debtorId, b.creditorId)}>
                <CheckCircle2 size={13} /> Régler
              </Button>
            )}
          </motion.div>
        )
      })}
    </div>
  )
}

// ── Tab: Budgets communs ──────────────────────────────────────────────

function BudgetsTab({ householdId, householdBudgets, categories, currency, onRefresh }: {
  householdId: string; householdBudgets: Record<string, unknown>[]; categories: Category[]; currency: string; onRefresh: () => void
}) {
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(false)
  const [name, setName] = useState('')
  const [amount, setAmount] = useState('')
  const [period, setPeriod] = useState('monthly')
  const [categoryId, setCategoryId] = useState('')
  const [color, setColor] = useState('#7C3AED')

  async function handleCreate() {
    if (!name || !amount) { toast.error('Nom et montant requis'); return }
    setLoading(true)
    try {
      const res = await fetch('/api/household/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ householdId, name, amount: Number(amount), period, categoryId: categoryId || null, color }),
      })
      if (res.ok) {
        toast.success('Budget créé')
        setShowForm(false); setName(''); setAmount(''); setCategoryId('')
        onRefresh()
      }
    } finally { setLoading(false) }
  }

  async function handleDelete(id: string) {
    await fetch(`/api/household/budgets?id=${id}`, { method: 'DELETE' })
    toast.success('Budget supprimé')
    onRefresh()
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{householdBudgets.length} budget(s) commun(s)</p>
        <Button size="sm" className="gap-2 gradient-primary" onClick={() => setShowForm((v) => !v)}>
          <Plus size={15} /> Nouveau budget
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} className="glass-card rounded-2xl p-5 space-y-4">
            <h3 className="font-semibold text-sm">Nouveau budget commun</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2 space-y-1.5">
                <Label>Nom</Label>
                <Input placeholder="Courses, loyer…" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Montant (€)</Label>
                <Input type="number" min="0" placeholder="500" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>Période</Label>
                <Select value={period} onValueChange={(v) => setPeriod(v ?? 'monthly')}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="weekly">Hebdomadaire</SelectItem>
                    <SelectItem value="monthly">Mensuel</SelectItem>
                    <SelectItem value="yearly">Annuel</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="col-span-2 space-y-1.5">
                <Label>Catégorie (optionnel)</Label>
                <Select value={categoryId} onValueChange={(v) => setCategoryId(v ?? '')}>
                  <SelectTrigger>
                    <span className={cn('flex flex-1 text-left text-sm', !categoryId && 'text-muted-foreground')}>
                      {categoryId ? (() => { const c = categories.find((c) => c.id === categoryId); return c ? `${c.icon} ${c.name}` : 'Toutes les dépenses' })() : 'Toutes les dépenses'}
                    </span>
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>{c.icon} {c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <Button variant="outline" className="flex-1" onClick={() => setShowForm(false)}>Annuler</Button>
              <Button className="flex-1 gradient-primary" onClick={handleCreate} disabled={loading}>{loading ? 'Création…' : 'Créer'}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {householdBudgets.length === 0 ? (
        <div className="glass-card rounded-2xl p-10 text-center text-muted-foreground text-sm">Aucun budget commun</div>
      ) : (
        <div className="space-y-3">
          {householdBudgets.map((b, i) => {
            const spent = Number(b.spent ?? 0)
            const budgetAmt = Number(b.budget_amount ?? 0)
            const pct = Math.min(Number(b.percentage ?? 0), 100)
            const isOver = pct >= 100
            return (
              <motion.div key={b.budget_id as string} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
                className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="h-3 w-3 rounded-full" style={{ backgroundColor: b.color as string }} />
                    <p className="font-medium text-sm">{b.name as string}</p>
                    <Badge variant="secondary" className="text-xs capitalize">{b.period as string}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm tabular-nums">
                      <span className={cn(isOver ? 'text-rose-400' : 'text-foreground')}>{fmt(spent, currency)}</span>
                      <span className="text-muted-foreground"> / {fmt(budgetAmt, currency)}</span>
                    </span>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-rose-400"
                      onClick={() => handleDelete(b.budget_id as string)}>
                      <Trash2 size={13} />
                    </Button>
                  </div>
                </div>
                <div className="h-2 bg-border/40 rounded-full overflow-hidden">
                  <div className={cn('h-full rounded-full transition-all', isOver ? 'bg-rose-500' : 'bg-primary')} style={{ width: `${pct}%` }} />
                </div>
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{pct.toFixed(0)}% utilisé</span>
                  <span>{isOver ? `Dépassé de ${fmt(spent - budgetAmt, currency)}` : `${fmt(Number(b.remaining ?? 0), currency)} restant`}</span>
                </div>
              </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}

// ── Tab: Vue consolidée ───────────────────────────────────────────────

function ConsolidatedTab({ consolidatedStats, members, currency }: {
  consolidatedStats: { userId: string; income: number; expenses: number }[]; members: Member[]; currency: string
}) {
  const totalIncome = consolidatedStats.reduce((s, m) => s + m.income, 0)
  const totalExpenses = consolidatedStats.reduce((s, m) => s + m.expenses, 0)
  const totalNet = totalIncome - totalExpenses

  return (
    <div className="space-y-4">
      {/* Totals */}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Revenus', value: totalIncome, icon: TrendingUp, color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
          { label: 'Dépenses', value: totalExpenses, icon: TrendingDown, color: 'text-rose-400', bg: 'bg-rose-500/10' },
          { label: 'Net', value: totalNet, icon: Minus, color: totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400', bg: 'bg-primary/10' },
        ].map(({ label, value, icon: Icon, color, bg }) => (
          <div key={label} className="glass-card rounded-2xl p-4 space-y-2">
            <div className={cn('h-8 w-8 rounded-xl flex items-center justify-center', bg)}>
              <Icon size={16} className={color} />
            </div>
            <p className="text-xs text-muted-foreground">{label} foyer</p>
            <p className={cn('text-lg font-bold tabular-nums', color)}>{fmt(value, currency)}</p>
          </div>
        ))}
      </div>

      {/* Per-member breakdown */}
      <div className="glass-card rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border/50">
          <p className="font-semibold text-sm">Détail par membre — ce mois</p>
        </div>
        <div className="divide-y divide-border/40">
          {consolidatedStats.map((stat) => {
            const member = members.find((m) => m.user_id === stat.userId)
            const net = stat.income - stat.expenses
            return (
              <div key={stat.userId} className="flex items-center gap-4 px-5 py-3.5">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={member?.user?.image ?? undefined} />
                  <AvatarFallback className="bg-primary/20 text-primary text-xs">{initials(member?.user?.name ?? null)}</AvatarFallback>
                </Avatar>
                <p className="text-sm font-medium flex-1 min-w-0 truncate">{member?.user?.name ?? 'Membre'}</p>
                <div className="flex items-center gap-4 text-sm tabular-nums">
                  <span className="text-emerald-400 hidden sm:block">+{fmt(stat.income, currency)}</span>
                  <span className="text-rose-400 hidden sm:block">-{fmt(stat.expenses, currency)}</span>
                  <span className={cn('font-bold', net >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                    {net >= 0 ? '+' : ''}{fmt(net, currency)}
                  </span>
                  <ArrowRight size={14} className="text-muted-foreground" />
                </div>
              </div>
            )
          })}
          {/* Total row */}
          <div className="flex items-center gap-4 px-5 py-3.5 bg-border/10">
            <div className="h-8 w-8" />
            <p className="text-sm font-bold flex-1">Total foyer</p>
            <div className="flex items-center gap-4 text-sm tabular-nums">
              <span className="text-emerald-400 hidden sm:block">+{fmt(totalIncome, currency)}</span>
              <span className="text-rose-400 hidden sm:block">-{fmt(totalExpenses, currency)}</span>
              <span className={cn('font-bold', totalNet >= 0 ? 'text-emerald-400' : 'text-rose-400')}>
                {totalNet >= 0 ? '+' : ''}{fmt(totalNet, currency)}
              </span>
              <div className="w-[14px]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
