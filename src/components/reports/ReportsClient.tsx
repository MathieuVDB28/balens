'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { useTranslations } from 'next-intl'
import { toast } from 'sonner'
import { Download, TrendingUp, TrendingDown, Wallet } from 'lucide-react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Line,
  ComposedChart,
  Area,
} from 'recharts'
import { Button } from '@/components/ui/button'
import { formatCurrency, cn } from '@/lib/utils'

interface MonthlyData {
  month: string
  fullMonth: string
  income: number
  expenses: number
  balance: number
  savingsRate: number
}

interface ReportsClientProps {
  monthlyData: MonthlyData[]
  currency: string
  locale: string
  userId: string
  userName: string
}

export function ReportsClient({
  monthlyData,
  currency,
  locale,
  userId,
  userName,
}: ReportsClientProps) {
  const t = useTranslations('reports')
  const [exporting, setExporting] = useState(false)

  const totalIncome = monthlyData.reduce((s, m) => s + m.income, 0)
  const totalExpenses = monthlyData.reduce((s, m) => s + m.expenses, 0)
  const avgSavings =
    monthlyData.length > 0
      ? monthlyData.reduce((s, m) => s + m.savingsRate, 0) / monthlyData.length
      : 0

  async function exportPDF() {
    setExporting(true)
    try {
      // Dynamic import to avoid SSR issues
      const jsPDF = (await import('jspdf')).default

      const doc = new jsPDF({ unit: 'mm', format: 'a4' })
      const pageW = 210
      const margin = 20

      // Header
      doc.setFillColor(13, 15, 20)
      doc.rect(0, 0, pageW, 40, 'F')
      doc.setTextColor(241, 242, 247)
      doc.setFontSize(24)
      doc.setFont('helvetica', 'bold')
      doc.text('balens', margin, 22)
      doc.setFontSize(11)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor(139, 143, 168)
      doc.text('Financial Report — ' + new Date().getFullYear(), margin, 32)

      // Subtitle
      doc.setTextColor(241, 242, 247)
      doc.setFontSize(10)
      doc.text(`Generated for ${userName} • ${new Date().toLocaleDateString()}`, pageW - margin, 32, { align: 'right' })

      let y = 55

      // Summary section
      doc.setTextColor(241, 242, 247)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('12-Month Summary', margin, y)
      y += 10

      const summaryItems = [
        { label: 'Total Income', value: formatCurrency(totalIncome, currency, locale), color: [16, 185, 129] as [number, number, number] },
        { label: 'Total Expenses', value: formatCurrency(totalExpenses, currency, locale), color: [244, 63, 94] as [number, number, number] },
        { label: 'Net Balance', value: formatCurrency(totalIncome - totalExpenses, currency, locale), color: [124, 58, 237] as [number, number, number] },
        { label: 'Avg. Savings Rate', value: `${avgSavings.toFixed(1)}%`, color: [59, 130, 246] as [number, number, number] },
      ]

      summaryItems.forEach((item, i) => {
        const x = margin + (i % 2) * 85
        const rowY = y + Math.floor(i / 2) * 20
        doc.setFillColor(22, 24, 32)
        doc.roundedRect(x, rowY, 80, 16, 2, 2, 'F')
        doc.setFontSize(8)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(139, 143, 168)
        doc.text(item.label, x + 4, rowY + 6)
        doc.setFontSize(11)
        doc.setFont('helvetica', 'bold')
        doc.setTextColor(...item.color)
        doc.text(item.value, x + 4, rowY + 13)
      })

      y += 50

      // Monthly breakdown table
      doc.setTextColor(241, 242, 247)
      doc.setFontSize(14)
      doc.setFont('helvetica', 'bold')
      doc.text('Monthly Breakdown', margin, y)
      y += 8

      // Table header
      doc.setFillColor(30, 32, 41)
      doc.rect(margin, y, pageW - margin * 2, 8, 'F')
      doc.setFontSize(9)
      doc.setFont('helvetica', 'bold')
      doc.setTextColor(139, 143, 168)
      doc.text('Month', margin + 3, y + 5.5)
      doc.text('Income', margin + 40, y + 5.5)
      doc.text('Expenses', margin + 80, y + 5.5)
      doc.text('Balance', margin + 120, y + 5.5)
      doc.text('Savings %', margin + 150, y + 5.5)
      y += 8

      monthlyData.slice(-12).forEach((row, i) => {
        if (i % 2 === 0) {
          doc.setFillColor(22, 24, 32)
          doc.rect(margin, y, pageW - margin * 2, 7, 'F')
        }
        doc.setFontSize(8.5)
        doc.setFont('helvetica', 'normal')
        doc.setTextColor(241, 242, 247)
        doc.text(row.fullMonth, margin + 3, y + 5)
        doc.setTextColor(16, 185, 129)
        doc.text(formatCurrency(row.income, currency, locale), margin + 40, y + 5)
        doc.setTextColor(244, 63, 94)
        doc.text(formatCurrency(row.expenses, currency, locale), margin + 80, y + 5)
        doc.setTextColor(row.balance >= 0 ? 16 : 244, row.balance >= 0 ? 185 : 63, row.balance >= 0 ? 129 : 94)
        doc.text(formatCurrency(row.balance, currency, locale), margin + 120, y + 5)
        doc.setTextColor(124, 58, 237)
        doc.text(`${row.savingsRate.toFixed(1)}%`, margin + 150, y + 5)
        y += 7
      })

      // Footer
      doc.setFontSize(8)
      doc.setTextColor(139, 143, 168)
      doc.text('balens — Smart budget management', margin, 287)
      doc.text(`Page 1`, pageW - margin, 287, { align: 'right' })

      doc.save(`balens-report-${new Date().getFullYear()}.pdf`)
      toast.success('Report exported!')
    } catch (err) {
      console.error(err)
      toast.error('Export failed')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('title')}</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Last 12 months</p>
        </div>
        <Button
          className="gradient-primary gap-1.5"
          onClick={exportPDF}
          disabled={exporting}
        >
          <Download size={16} />
          {exporting ? t('exporting') : t('export')}
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: t('income'), value: formatCurrency(totalIncome, currency, locale), icon: TrendingUp, positive: true },
          { label: t('expenses'), value: formatCurrency(totalExpenses, currency, locale), icon: TrendingDown, positive: false },
          { label: t('balance'), value: formatCurrency(totalIncome - totalExpenses, currency, locale), icon: Wallet, positive: totalIncome >= totalExpenses },
          { label: t('savingsRate'), value: `${avgSavings.toFixed(1)}%`, icon: TrendingUp, positive: avgSavings > 0 },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="glass-card rounded-2xl p-4"
          >
            <p className="text-xs text-muted-foreground">{stat.label}</p>
            <p className={cn('text-xl font-bold tabular-nums mt-1', stat.positive ? 'amount-positive' : 'amount-negative')}>
              {stat.value}
            </p>
          </motion.div>
        ))}
      </div>

      {/* Bar chart — Income vs Expenses */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card rounded-2xl p-5 lg:p-6"
      >
        <h3 className="font-semibold mb-5">Monthly overview</h3>
        <div className="h-[240px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData} barCategoryGap="30%" barGap={4}>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.018 260)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: 'oklch(0.6 0.02 260)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'oklch(0.6 0.02 260)', fontSize: 11 }} axisLine={false} tickLine={false} width={50} tickFormatter={(v) => `${(v/1000).toFixed(0)}k`} />
              <Tooltip
                cursor={{ fill: 'oklch(0.22 0.018 260 / 0.5)' }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null
                  return (
                    <div className="glass-card rounded-xl px-4 py-3 text-sm shadow-xl">
                      <p className="text-muted-foreground text-xs mb-2 font-medium">{label}</p>
                      {payload.map((p) => (
                        <div key={String(p.dataKey)} className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-sm inline-block" style={{ background: p.fill }} />
                          <span className="text-muted-foreground capitalize">{p.dataKey as string}:</span>
                          <span className="font-semibold">{formatCurrency(p.value as number, currency, locale)}</span>
                        </div>
                      ))}
                    </div>
                  )
                }}
              />
              <Bar dataKey="income" fill="oklch(0.70 0.17 162)" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" fill="oklch(0.64 0.22 16 / 0.8)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </motion.div>

      {/* Savings rate trend */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="glass-card rounded-2xl p-5 lg:p-6"
      >
        <h3 className="font-semibold mb-5">Savings rate trend</h3>
        <div className="h-[160px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={monthlyData}>
              <defs>
                <linearGradient id="savingsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="oklch(0.56 0.24 290)" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="oklch(0.56 0.24 290)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="oklch(0.22 0.018 260)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: 'oklch(0.6 0.02 260)', fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fill: 'oklch(0.6 0.02 260)', fontSize: 11 }} axisLine={false} tickLine={false} unit="%" width={40} />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.[0]) return null
                  return (
                    <div className="glass-card rounded-xl px-3 py-2 text-sm">
                      <p className="text-xs text-muted-foreground">{label}</p>
                      <p className="font-semibold text-primary">{(payload[0].value as number).toFixed(1)}%</p>
                    </div>
                  )
                }}
              />
              <Area type="monotone" dataKey="savingsRate" fill="url(#savingsGrad)" stroke="oklch(0.56 0.24 290)" strokeWidth={2} dot={false} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </motion.div>
    </div>
  )
}
