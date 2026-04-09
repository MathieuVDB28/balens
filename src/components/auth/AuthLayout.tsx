'use client'

import { motion } from 'framer-motion'
import { BalensLogo } from '@/components/brand/BalensLogo'

interface AuthLayoutProps {
  children: React.ReactNode
  title: string
  subtitle?: string
}

export function AuthLayout({ children, title, subtitle }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-background flex">
      {/* Left panel — decorative */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden flex-col justify-between p-12">
        {/* Background gradient blobs */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse at 20% 50%, oklch(0.56 0.24 290 / 0.15) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, oklch(0.70 0.17 162 / 0.1) 0%, transparent 50%)',
          }}
        />
        <div className="relative z-10">
          <BalensLogo size="lg" />
        </div>
        <div className="relative z-10 space-y-6">
          <blockquote className="text-3xl font-semibold leading-snug text-foreground">
            "The balance of your life starts with the balance of your finances."
          </blockquote>
          {/* Floating stat cards */}
          <div className="flex gap-4">
            <motion.div
              className="glass-card rounded-2xl px-5 py-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <p className="text-xs text-muted-foreground mb-1">Monthly savings</p>
              <p className="text-2xl font-bold tabular-nums amount-positive">+€840</p>
            </motion.div>
            <motion.div
              className="glass-card rounded-2xl px-5 py-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <p className="text-xs text-muted-foreground mb-1">Budget health</p>
              <p className="text-2xl font-bold tabular-nums text-primary">94%</p>
            </motion.div>
          </div>
        </div>
        {/* Grid decoration */}
        <div
          className="absolute inset-0 opacity-5"
          style={{
            backgroundImage:
              'linear-gradient(oklch(0.95 0.005 260) 1px, transparent 1px), linear-gradient(90deg, oklch(0.95 0.005 260) 1px, transparent 1px)',
            backgroundSize: '40px 40px',
          }}
        />
      </div>

      {/* Right panel — form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <motion.div
          className="w-full max-w-[400px] space-y-8"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <div className="lg:hidden mb-8">
            <BalensLogo size="md" />
          </div>
          <div className="space-y-2">
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="text-muted-foreground">{subtitle}</p>}
          </div>
          {children}
        </motion.div>
      </div>
    </div>
  )
}
