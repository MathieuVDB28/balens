'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Plus, TrendingUp, TrendingDown, Wallet } from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { InvestmentModal } from './InvestmentModal'
import { formatCurrency, formatPercent, cn } from '@/lib/utils'
import type { Investment } from '@/types'

const TYPE_COLORS: Record<string, string> = {
  crypto:      '#F59E0B',
  stock:       '#3B82F6',
  real_estate: '#10B981',
  savings:     '#7C3AED',
  other:       '#6B7280',
}

interface InvestmentsClientProps {
  initialInvestments: Investment[]
  currency: string
  locale: string
  userId: string
}

export function InvestmentsClient({
  initialInvestments,
  currency,
  locale,
  userId,
}: InvestmentsClientProps) {
  const t = useTranslations('investments')
  const [investments, setInvestments] = useState(initialInvestments)
  const [modalOpen, setModalOpen] = useState(false)

  const totalValue = investments.reduce((s, i) => s + (i.current_value ?? 0), 0)
  const totalCost = investments.reduce(
    (s, i) => s + Number(i.purchase_price) * Number(i.quantity),
    0
  )
  const totalGain = totalValue - totalCost
  const totalGainPct = totalCost > 0 ? (totalGain / totalCost) * 100 : 0

  // Donut by type
  const byType = Object.entries(
    investments.reduce(
      (acc: Record<string, number>, inv) => {
        acc[inv.type] = (acc[inv.type] ?? 0) + (inv.current_value ?? 0)
        return acc
      },
      {}
    )
  ).map(([type, value]) => ({
    name: type,
    value,
    color: TYPE_COLORS[type] ?? '#6B7280',
  }))

  async function handleDelete(id: string) {
    if (!confirm('Delete this investment?')) return
    const res = await fetch(`/api/investments/${id}`, { method: 'DELETE' })
    if (res.ok) {
      setInvestments((prev) => prev.filter((i) => i.id !== id))
      toast.success('Investment deleted')
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{investments.length} positions</p>
        </div>
        <Button className="gradient-primary gap-1.5" onClick={() => setModalOpen(true)}>
          <Plus size={16} /> {t('add')}
        </Button>
      </div>

      {investments.length === 0 ? (
        <div className="glass-card rounded-2xl p-16 text-center space-y-3">
          <TrendingUp size={40} className="mx-auto text-muted-foreground" />
          <p className="font-medium">{t('noInvestments')}</p>
          <p className="text-sm text-muted-foreground">{t('addFirst')}</p>
          <Button className="gradient-primary gap-1.5" onClick={() => setModalOpen(true)}>
            <Plus size={16} /> {t('add')}
          </Button>
        </div>
      ) : (
        <>
          {/* Portfolio summary */}
          <div className="grid lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 glass-card rounded-2xl p-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{t('portfolio')}</p>
                  <p className="text-4xl font-bold tabular-nums mt-1">
                    {formatCurrency(totalValue, currency, locale)}
                  </p>
                  <div className="flex items-center gap-1.5 mt-2">
                    {totalGain >= 0 ? (
                      <TrendingUp size={14} className="amount-positive" />
                    ) : (
                      <TrendingDown size={14} className="amount-negative" />
                    )}
                    <span
                      className={cn(
                        'text-sm font-semibold tabular-nums',
                        totalGain >= 0 ? 'amount-positive' : 'amount-negative'
                      )}
                    >
                      {totalGain >= 0 ? '+' : ''}
                      {formatCurrency(totalGain, currency, locale)} (
                      {formatPercent(totalGainPct)})
                    </span>
                  </div>
                </div>
                <Wallet size={24} className="text-muted-foreground" />
              </div>
            </div>

            {/* Donut by type */}
            <div className="glass-card rounded-2xl p-5 flex flex-col gap-3">
              <p className="text-sm font-medium text-muted-foreground">Allocation</p>
              <div className="flex items-center gap-3 flex-1">
                <div className="h-[80px] w-[80px] shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={byType} cx="50%" cy="50%" innerRadius={24} outerRadius={38} strokeWidth={0} dataKey="value">
                        {byType.map((e, i) => <Cell key={i} fill={e.color} />)}
                      </Pie>
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1 flex-1 min-w-0">
                  {byType.map((e) => (
                    <div key={e.name} className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full shrink-0" style={{ background: e.color }} />
                      <span className="text-xs text-muted-foreground capitalize truncate">{e.name}</span>
                      <span className="text-xs font-medium ml-auto">
                        {((e.value / totalValue) * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Investment list */}
          <div className="space-y-2">
            <AnimatePresence>
              {investments.map((inv, i) => {
                const gainLoss = inv.gain_loss ?? 0
                const gainLossPct = inv.gain_loss_percent ?? 0
                return (
                  <motion.div
                    key={inv.id}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ delay: i * 0.04 }}
                    className="glass-card rounded-2xl p-4 flex items-center gap-4 group"
                  >
                    {/* Color dot + info */}
                    <div
                      className="h-11 w-11 rounded-xl flex items-center justify-center text-sm font-bold shrink-0"
                      style={{ background: `${TYPE_COLORS[inv.type]}20`, color: TYPE_COLORS[inv.type] }}
                    >
                      {inv.ticker?.slice(0, 3) ?? inv.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold truncate">{inv.name}</p>
                        <Badge variant="secondary" className="text-[10px] shrink-0 capitalize">
                          {inv.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {inv.quantity} × {formatCurrency(inv.current_price, currency, locale)}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-semibold tabular-nums">
                        {formatCurrency(inv.current_value ?? 0, currency, locale)}
                      </p>
                      <p
                        className={cn(
                          'text-xs font-medium tabular-nums',
                          gainLoss >= 0 ? 'amount-positive' : 'amount-negative'
                        )}
                      >
                        {gainLoss >= 0 ? '+' : ''}
                        {formatCurrency(gainLoss, currency, locale)} ({formatPercent(gainLossPct)})
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(inv.id)}
                      className="hidden group-hover:block text-xs text-muted-foreground hover:text-destructive ml-2 shrink-0"
                    >
                      ✕
                    </button>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
        </>
      )}

      <InvestmentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSaved={(inv) => {
          setInvestments((prev) => [inv, ...prev])
          setModalOpen(false)
        }}
        userId={userId}
        currency={currency}
      />
    </div>
  )
}
