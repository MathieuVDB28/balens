'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Plus,
  Search,
  Trash2,
  ArrowUpRight,
  ArrowDownLeft,
  RotateCcw,
  Home,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { TransactionModal } from './TransactionModal'
import { formatCurrency, formatDateShort } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Transaction, Category } from '@/types'

interface TransactionListProps {
  initialTransactions: Transaction[]
  categories: Category[]
  currency: string
  locale: string
  userId: string
}

export function TransactionList({
  initialTransactions,
  categories,
  currency,
  locale,
  userId,
}: TransactionListProps) {
  const t = useTranslations('transactions')
  const qc = useQueryClient()
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | 'income' | 'expense'>('all')
  const [period, setPeriod] = useState('thisMonth')
  const [modalOpen, setModalOpen] = useState(false)

  const { data: transactions = initialTransactions } = useQuery({
    queryKey: ['transactions', userId, period],
    queryFn: async () => {
      const res = await fetch(`/api/transactions?period=${period}&userId=${userId}`)
      return res.json()
    },
    initialData: initialTransactions,
  })

  const filtered = transactions.filter((tx: Transaction) => {
    const matchSearch =
      !search ||
      tx.description.toLowerCase().includes(search.toLowerCase()) ||
      tx.category?.name?.toLowerCase().includes(search.toLowerCase())
    const matchFilter = filter === 'all' || tx.type === filter
    return matchSearch && matchFilter
  })

  // Group by date
  const grouped = filtered.reduce(
    (acc: Record<string, Transaction[]>, tx: Transaction) => {
      const key = tx.date
      if (!acc[key]) acc[key] = []
      acc[key].push(tx)
      return acc
    },
    {}
  )
  const sortedDates = Object.keys(grouped).sort((a, b) => b.localeCompare(a))

  async function handleDelete(id: string) {
    if (!confirm('Delete this transaction?')) return
    const res = await fetch(`/api/transactions/${id}`, { method: 'DELETE' })
    if (res.ok) {
      toast.success('Transaction deleted')
      qc.invalidateQueries({ queryKey: ['transactions'] })
    } else {
      toast.error('Failed to delete')
    }
  }

  const totalIncome = filtered
    .filter((t: Transaction) => t.type === 'income')
    .reduce((s: number, t: Transaction) => s + Number(t.amount), 0)
  const totalExpenses = filtered
    .filter((t: Transaction) => t.type === 'expense')
    .reduce((s: number, t: Transaction) => s + Number(t.amount), 0)

  return (
    <div className="space-y-5 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            {filtered.length} transactions
          </p>
        </div>
        <Button
          className="gradient-primary gap-1.5"
          onClick={() => setModalOpen(true)}
        >
          <Plus size={16} />
          {t('add')}
        </Button>
      </div>

      {/* Summary pills */}
      <div className="flex gap-3">
        <div className="glass-card rounded-xl px-4 py-2 flex items-center gap-2">
          <ArrowDownLeft size={14} className="amount-positive" />
          <span className="text-xs text-muted-foreground">In:</span>
          <span className="text-sm font-semibold tabular-nums amount-positive">
            {formatCurrency(totalIncome, currency, locale)}
          </span>
        </div>
        <div className="glass-card rounded-xl px-4 py-2 flex items-center gap-2">
          <ArrowUpRight size={14} className="amount-negative" />
          <span className="text-xs text-muted-foreground">Out:</span>
          <span className="text-sm font-semibold tabular-nums amount-negative">
            {formatCurrency(totalExpenses, currency, locale)}
          </span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('filters.search')}
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={period} onValueChange={(v) => setPeriod(v ?? 'thisMonth')}>
          <SelectTrigger className="w-[150px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="thisMonth">{t('filters.thisMonth')}</SelectItem>
            <SelectItem value="lastMonth">{t('filters.lastMonth')}</SelectItem>
            <SelectItem value="last3Months">{t('filters.last3Months')}</SelectItem>
            <SelectItem value="all">{t('filters.all')}</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex gap-1">
          {(['all', 'income', 'expense'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-medium transition-colors capitalize',
                filter === f
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-surface-2'
              )}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Transaction list */}
      {sortedDates.length === 0 ? (
        <div className="glass-card rounded-2xl p-12 text-center">
          <p className="text-muted-foreground">{t('noTransactions')}</p>
        </div>
      ) : (
        <div className="space-y-6">
          {sortedDates.map((date) => (
            <div key={date}>
              <p className="text-xs font-medium text-muted-foreground mb-2 px-1">
                {formatDateShort(date, locale)}
              </p>
              <div className="glass-card rounded-2xl divide-y divide-border/40 overflow-hidden">
                <AnimatePresence>
                  {grouped[date].map((tx: Transaction, i: number) => (
                    <motion.div
                      key={tx.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ delay: i * 0.03 }}
                      className="group flex items-center gap-3 p-3.5 hover:bg-surface-2 transition-colors"
                    >
                      {/* Category icon */}
                      <div
                        className={cn(
                          'h-10 w-10 rounded-xl flex items-center justify-center text-lg shrink-0',
                          tx.type === 'income' ? 'bg-income/10' : 'bg-expense/10'
                        )}
                      >
                        {tx.category?.icon ?? '💰'}
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="text-sm font-medium truncate">{tx.description}</p>
                          {tx.is_recurring && (
                            <RotateCcw size={11} className="text-muted-foreground shrink-0" />
                          )}
                          {tx.household_id && (
                            <Badge variant="secondary" className="text-[10px] px-1.5 h-4 shrink-0 gap-0.5">
                              <Home size={9} />Foyer
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{tx.category?.name}</p>
                      </div>

                      {/* Amount */}
                      <p
                        className={cn(
                          'text-sm font-semibold tabular-nums shrink-0',
                          tx.type === 'income' ? 'amount-positive' : 'amount-negative'
                        )}
                      >
                        {tx.type === 'income' ? '+' : '-'}
                        {formatCurrency(tx.amount, currency, locale)}
                      </p>

                      {/* Actions (hover) */}
                      <div className="hidden group-hover:flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 rounded-lg text-muted-foreground hover:text-destructive"
                          onClick={() => handleDelete(tx.id)}
                        >
                          <Trash2 size={13} />
                        </Button>
                      </div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      <TransactionModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={() => qc.invalidateQueries({ queryKey: ['transactions'] })}
        categories={categories}
        userId={userId}
      />
    </div>
  )
}
