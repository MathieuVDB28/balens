'use client'

import { motion } from 'framer-motion'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface CategoryData {
  name: string
  amount: number
  color: string
  icon: string
}

interface CategoryDonutProps {
  data: CategoryData[]
  currency: string
  locale: string
  total: number
}

export function CategoryDonut({ data, currency, locale, total }: CategoryDonutProps) {
  if (!data.length) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.3 }}
      className="glass-card rounded-2xl p-5 lg:p-6"
    >
      <div className="mb-4">
        <h3 className="font-semibold">Spending by category</h3>
        <p className="text-xs text-muted-foreground mt-0.5">This month</p>
      </div>
      <div className="flex items-center gap-4">
        {/* Donut */}
        <div className="relative h-[140px] w-[140px] shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={42}
                outerRadius={64}
                strokeWidth={0}
                dataKey="amount"
              >
                {data.map((entry, i) => (
                  <Cell key={i} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload?.[0]) return null
                  const d = payload[0].payload as CategoryData
                  return (
                    <div className="glass-card rounded-xl px-3 py-2 text-xs">
                      <p className="font-medium">{d.icon} {d.name}</p>
                      <p className="text-muted-foreground">
                        {formatCurrency(d.amount, currency, locale)}
                      </p>
                    </div>
                  )
                }}
              />
            </PieChart>
          </ResponsiveContainer>
          {/* Center text */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="text-center">
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-sm font-bold tabular-nums">
                {formatCurrency(total, currency, locale)}
              </p>
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex-1 space-y-2 min-w-0">
          {data.slice(0, 5).map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ background: item.color }}
              />
              <span className="text-xs text-muted-foreground truncate flex-1">{item.name}</span>
              <span className="text-xs font-semibold tabular-nums shrink-0">
                {((item.amount / total) * 100).toFixed(0)}%
              </span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  )
}
