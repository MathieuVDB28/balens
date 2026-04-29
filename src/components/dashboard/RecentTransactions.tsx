'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, ArrowDownLeft, ArrowRight } from 'lucide-react'
import { Link } from '@/i18n/navigation'
import { formatCurrency, formatDateShort } from '@/lib/utils'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import type { Transaction } from '@/types'

interface RecentTransactionsProps {
  transactions: Transaction[]
  currency: string
  locale: string
}

export function RecentTransactions({ transactions, currency, locale }: RecentTransactionsProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
      className="glass-card rounded-2xl p-5 lg:p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-semibold">Recent transactions</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Latest activity</p>
        </div>
        <Link
          href="/transactions"
          className="flex items-center gap-1 text-xs text-primary hover:underline font-medium"
        >
          See all <ArrowRight size={12} />
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <p className="text-muted-foreground text-sm">No transactions yet</p>
        </div>
      ) : (
        <div className="space-y-1">
          {transactions.map((tx, i) => (
            <motion.div
              key={tx.id}
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 + i * 0.05 }}
              className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-surface-2 transition-colors"
            >
              {/* Icon */}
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
                <div className="flex items-center gap-1.5">
                  <p className="text-sm font-medium truncate">{tx.description}</p>
                  {tx.household_id && (
                    <Badge variant="secondary" className="text-[10px] px-1.5 h-4 shrink-0">Foyer</Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  {tx.category?.name} · {formatDateShort(tx.date, locale)}
                </p>
              </div>

              {/* Amount */}
              <div className="text-right shrink-0">
                <p
                  className={cn(
                    'text-sm font-semibold tabular-nums',
                    tx.type === 'income' ? 'amount-positive' : 'amount-negative'
                  )}
                >
                  {tx.type === 'income' ? '+' : '-'}
                  {formatCurrency(tx.amount, currency, locale)}
                </p>
                <div className="flex items-center justify-end gap-0.5">
                  {tx.type === 'income' ? (
                    <ArrowDownLeft size={10} className="amount-positive" />
                  ) : (
                    <ArrowUpRight size={10} className="amount-negative" />
                  )}
                  <span className="text-[10px] text-muted-foreground capitalize">{tx.type}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  )
}
