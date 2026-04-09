'use client'

import { motion } from 'framer-motion'
import { TrendingUp, TrendingDown } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

interface BalanceCardProps {
  balance: number
  monthlyIncome: number
  monthlyExpenses: number
  currency: string
  locale: string
  savingsRate: number
}

export function BalanceCard({
  balance,
  monthlyIncome,
  monthlyExpenses,
  currency,
  locale,
  savingsRate,
}: BalanceCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl p-6 lg:p-8"
      style={{
        background:
          'linear-gradient(135deg, oklch(0.56 0.24 290 / 0.25) 0%, oklch(0.56 0.24 290 / 0.05) 100%)',
        border: '1px solid oklch(0.56 0.24 290 / 0.3)',
      }}
    >
      {/* Glow */}
      <div
        className="absolute -top-16 -right-16 w-48 h-48 rounded-full opacity-20 blur-3xl pointer-events-none"
        style={{ background: 'oklch(0.56 0.24 290)' }}
      />
      {/* Grid lines */}
      <div
        className="absolute inset-0 opacity-5 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(oklch(0.95 0.005 260) 1px, transparent 1px), linear-gradient(90deg, oklch(0.95 0.005 260) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
        }}
      />

      <div className="relative">
        <p className="text-sm text-muted-foreground font-medium mb-2">Total balance</p>
        <motion.p
          className="text-4xl lg:text-5xl font-bold tabular-nums tracking-tight mb-1"
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, delay: 0.1 }}
        >
          {formatCurrency(balance, currency, locale)}
        </motion.p>
        <div className="flex items-center gap-1 mb-6">
          <span
            className={savingsRate >= 0 ? 'amount-positive' : 'amount-negative'}
            style={{ fontSize: '13px' }}
          >
            {savingsRate >= 0 ? '+' : ''}{savingsRate.toFixed(1)}% savings rate
          </span>
        </div>

        {/* Income / Expenses */}
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-background/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingUp size={14} className="amount-positive" />
              <span className="text-xs text-muted-foreground">Income</span>
            </div>
            <p className="text-lg font-bold tabular-nums amount-positive">
              {formatCurrency(monthlyIncome, currency, locale)}
            </p>
          </div>
          <div className="bg-background/30 rounded-2xl p-4">
            <div className="flex items-center gap-2 mb-1">
              <TrendingDown size={14} className="amount-negative" />
              <span className="text-xs text-muted-foreground">Expenses</span>
            </div>
            <p className="text-lg font-bold tabular-nums amount-negative">
              {formatCurrency(monthlyExpenses, currency, locale)}
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  )
}
