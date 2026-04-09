'use client'

import { motion } from 'framer-motion'
import { ArrowRight, AlertTriangle } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { formatCurrency } from '@/lib/utils'
import { cn } from '@/lib/utils'
import type { Budget } from '@/types'

interface BudgetOverviewProps {
  budgets: Budget[]
  currency: string
  locale: string
}

export function BudgetOverview({ budgets, currency, locale }: BudgetOverviewProps) {
  if (budgets.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.35 }}
      className="glass-card rounded-2xl p-5 lg:p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold">Budget health</h3>
          <p className="text-xs text-muted-foreground mt-0.5">This month</p>
        </div>
        <Link
          href="/budgets"
          className="flex items-center gap-1 text-xs text-primary hover:underline font-medium"
        >
          Manage <ArrowRight size={12} />
        </Link>
      </div>
      <div className="space-y-3">
        {budgets.slice(0, 4).map((budget) => {
          const pct = budget.percentage ?? 0
          const isWarning = pct >= budget.alert_threshold
          const isExceeded = pct >= 100

          return (
            <div key={budget.id} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-medium">{budget.name}</span>
                  {isWarning && (
                    <AlertTriangle
                      size={12}
                      className={isExceeded ? 'text-destructive' : 'text-warning'}
                    />
                  )}
                </div>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {formatCurrency(budget.spent ?? 0, currency, locale)} /{' '}
                  {formatCurrency(budget.amount, currency, locale)}
                </span>
              </div>
              <div className="h-1.5 bg-border/60 rounded-full overflow-hidden">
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
                  transition={{ duration: 0.8, delay: 0.4, ease: 'easeOut' }}
                />
              </div>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
