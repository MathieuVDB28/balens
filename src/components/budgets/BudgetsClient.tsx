'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Plus, AlertTriangle, CheckCircle, Target } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { BudgetModal } from './BudgetModal'
import { formatCurrency, cn } from '@/lib/utils'
import type { Budget, Category } from '@/types'

interface BudgetsClientProps {
  initialBudgets: Budget[]
  categories: Category[]
  currency: string
  locale: string
  userId: string
}

export function BudgetsClient({
  initialBudgets,
  categories,
  currency,
  locale,
  userId,
}: BudgetsClientProps) {
  const t = useTranslations('budgets')
  const qc = useQueryClient()
  const [budgets, setBudgets] = useState(initialBudgets)
  const [modalOpen, setModalOpen] = useState(false)

  const overallHealth =
    budgets.length > 0
      ? Math.round(
          (budgets.filter((b) => (b.percentage ?? 0) < 80).length / budgets.length) * 100
        )
      : 100

  async function handleDelete(id: string) {
    if (!confirm('Delete this budget?')) return
    const res = await fetch(`/api/budgets/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setBudgets((prev) => prev.filter((b) => b.id !== id))
      toast.success('Budget deleted')
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{budgets.length} budgets active</p>
        </div>
        <Button className="gradient-primary gap-1.5" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> {t('add')}
        </Button>
      </div>

      {/* Health card */}
      {budgets.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card rounded-2xl p-5 flex items-center gap-5"
        >
          <div
            className="relative h-20 w-20 shrink-0"
            style={{
              background: `conic-gradient(oklch(0.56 0.24 290) ${overallHealth * 3.6}deg, oklch(0.22 0.018 260) 0deg)`,
              borderRadius: '50%',
            }}
          >
            <div className="absolute inset-1.5 bg-background rounded-full flex items-center justify-center">
              <span className="text-lg font-bold tabular-nums">{overallHealth}%</span>
            </div>
          </div>
          <div>
            <p className="font-semibold text-lg">{t('health')}</p>
            <p className="text-sm text-muted-foreground mt-0.5">
              {budgets.filter((b) => (b.percentage ?? 0) < 80).length} of {budgets.length} budgets on track
            </p>
          </div>
        </motion.div>
      )}

      {/* Budget cards */}
      {budgets.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center space-y-3">
          <Target size={40} className="mx-auto text-muted-foreground" />
          <p className="font-medium">{t('noBudgets')}</p>
          <p className="text-sm text-muted-foreground">{t('addFirst')}</p>
          <Button className="gradient-primary gap-1.5" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> {t('add')}
          </Button>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          <AnimatePresence>
            {budgets.map((budget, i) => {
              const pct = budget.percentage ?? 0
              const isWarning = pct >= budget.alert_threshold
              const isExceeded = pct >= 100

              return (
                <motion.div
                  key={budget.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.05 }}
                  className="glass-card rounded-2xl p-5 space-y-4 group"
                >
                  {/* Header */}
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <div
                        className="h-3 w-3 rounded-full shrink-0"
                        style={{ background: budget.color }}
                      />
                      <p className="font-semibold">{budget.name}</p>
                    </div>
                    {isExceeded ? (
                      <AlertTriangle size={16} className="text-destructive" />
                    ) : isWarning ? (
                      <AlertTriangle size={16} className="text-warning" />
                    ) : (
                      <CheckCircle size={16} className="text-income" />
                    )}
                  </div>

                  {/* Amounts */}
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-2xl font-bold tabular-nums">
                        {formatCurrency(budget.spent ?? 0, currency, locale)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {t('of')} {formatCurrency(budget.amount, currency, locale)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p
                        className={cn(
                          'text-sm font-semibold tabular-nums',
                          isExceeded ? 'amount-negative' : 'amount-positive'
                        )}
                      >
                        {isExceeded ? '-' : ''}
                        {formatCurrency(Math.abs(budget.remaining ?? 0), currency, locale)}
                      </p>
                      <p className="text-xs text-muted-foreground">{t('remaining')}</p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div className="h-2 bg-border/50 rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      style={{
                        background: isExceeded
                          ? 'oklch(0.64 0.22 16)'
                          : isWarning
                          ? 'oklch(0.74 0.17 65)'
                          : budget.color,
                      }}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(pct, 100)}%` }}
                      transition={{ duration: 0.8, ease: 'easeOut' }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="capitalize">{budget.period}</span>
                    <span>{pct.toFixed(0)}% used</span>
                  </div>

                  {/* Delete (hover) */}
                  <button
                    onClick={() => handleDelete(budget.id)}
                    className="hidden group-hover:block w-full text-xs text-center text-muted-foreground hover:text-destructive transition-colors"
                  >
                    Delete budget
                  </button>
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      )}

      <BudgetModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(newBudget) => {
          setBudgets((prev) => [newBudget, ...prev])
          setModalOpen(false)
        }}
        categories={categories}
        userId={userId}
        currency={currency}
      />
    </div>
  )
}
