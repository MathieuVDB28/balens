'use client'

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface StatsCardProps {
  title: string
  value: string
  change?: string
  changePositive?: boolean
  icon: React.ReactNode
  gradient?: string
  delay?: number
}

export function StatsCard({
  title,
  value,
  change,
  changePositive,
  icon,
  gradient,
  delay = 0,
}: StatsCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay }}
      className="glass-card rounded-2xl p-5 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted-foreground font-medium">{title}</p>
        <div
          className={cn(
            'h-9 w-9 rounded-xl flex items-center justify-center',
            gradient ?? 'bg-primary/10'
          )}
        >
          {icon}
        </div>
      </div>
      <div>
        <p className="text-2xl font-bold tabular-nums tracking-tight">{value}</p>
        {change && (
          <p
            className={cn(
              'text-xs font-medium mt-0.5',
              changePositive ? 'amount-positive' : 'amount-negative'
            )}
          >
            {change} vs last month
          </p>
        )}
      </div>
    </motion.div>
  )
}
