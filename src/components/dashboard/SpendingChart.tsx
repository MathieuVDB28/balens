'use client'

import { motion } from 'framer-motion'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import { formatCurrency } from '@/lib/utils'

interface ChartDataPoint {
  month: string
  income: number
  expenses: number
}

interface SpendingChartProps {
  data: ChartDataPoint[]
  currency: string
  locale: string
}

function CustomTooltip({
  active,
  payload,
  label,
  currency,
  locale,
}: {
  active?: boolean
  payload?: { value: number; name: string; color: string }[]
  label?: string
  currency: string
  locale: string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="glass-card rounded-xl px-4 py-3 text-sm shadow-xl">
      <p className="text-muted-foreground text-xs mb-2 font-medium">{label}</p>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span
            className="w-2 h-2 rounded-full inline-block"
            style={{ background: p.color }}
          />
          <span className="text-muted-foreground capitalize">{p.name}:</span>
          <span className="font-semibold tabular-nums">
            {formatCurrency(p.value, currency, locale)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function SpendingChart({ data, currency, locale }: SpendingChartProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.2 }}
      className="glass-card rounded-2xl p-5 lg:p-6"
    >
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="font-semibold">Cash flow</h3>
          <p className="text-xs text-muted-foreground mt-0.5">Last 6 months</p>
        </div>
        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'oklch(0.70 0.17 162)' }} />
            Income
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm" style={{ background: 'oklch(0.64 0.22 16)' }} />
            Expenses
          </span>
        </div>
      </div>
      <div className="h-[200px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 4, right: 0, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.70 0.17 162)" stopOpacity={0.25} />
                <stop offset="95%" stopColor="oklch(0.70 0.17 162)" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="oklch(0.64 0.22 16)" stopOpacity={0.2} />
                <stop offset="95%" stopColor="oklch(0.64 0.22 16)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid
              strokeDasharray="3 3"
              stroke="oklch(0.22 0.018 260)"
              vertical={false}
            />
            <XAxis
              dataKey="month"
              tick={{ fill: 'oklch(0.6 0.02 260)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: 'oklch(0.6 0.02 260)', fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={50}
              tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
            />
            <Tooltip content={<CustomTooltip currency={currency} locale={locale} />} />
            <Area
              type="monotone"
              dataKey="income"
              stroke="oklch(0.70 0.17 162)"
              strokeWidth={2}
              fill="url(#incomeGrad)"
              dot={false}
              activeDot={{ r: 4, fill: 'oklch(0.70 0.17 162)' }}
            />
            <Area
              type="monotone"
              dataKey="expenses"
              stroke="oklch(0.64 0.22 16)"
              strokeWidth={2}
              fill="url(#expenseGrad)"
              dot={false}
              activeDot={{ r: 4, fill: 'oklch(0.64 0.22 16)' }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  )
}
