import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, formatDistanceToNow } from 'date-fns'
import { fr, enUS } from 'date-fns/locale'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// ── Currency formatting ──────────────────────────────────────────────
export function formatCurrency(
  amount: number,
  currency = 'EUR',
  locale = 'en'
): string {
  return new Intl.NumberFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatCurrencyCompact(
  amount: number,
  currency = 'EUR',
  locale = 'en'
): string {
  const abs = Math.abs(amount)
  if (abs >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)}M ${currency}`
  }
  if (abs >= 1_000) {
    return `${(amount / 1_000).toFixed(1)}K ${currency}`
  }
  return formatCurrency(amount, currency, locale)
}

// ── Date formatting ──────────────────────────────────────────────────
export function formatDate(date: string | Date, locale = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return format(d, 'PPP', { locale: locale === 'fr' ? fr : enUS })
}

export function formatDateShort(date: string | Date, locale = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return format(d, 'dd MMM', { locale: locale === 'fr' ? fr : enUS })
}

export function formatRelativeDate(date: string | Date, locale = 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return formatDistanceToNow(d, {
    addSuffix: true,
    locale: locale === 'fr' ? fr : enUS,
  })
}

// ── Number helpers ───────────────────────────────────────────────────
export function formatPercent(value: number, decimals = 1): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

// ── Color helpers ────────────────────────────────────────────────────
export function getAmountClass(amount: number): string {
  if (amount > 0) return 'amount-positive'
  if (amount < 0) return 'amount-negative'
  return 'amount-neutral'
}

export function getTransactionColor(type: 'income' | 'expense' | 'transfer'): string {
  switch (type) {
    case 'income':   return 'var(--income)'
    case 'expense':  return 'var(--expense)'
    case 'transfer': return 'var(--investment)'
  }
}

// ── Random invite code ───────────────────────────────────────────────
export function generateInviteCode(): string {
  return Math.random().toString(36).slice(2, 8).toUpperCase()
}

// ── Greeting ─────────────────────────────────────────────────────────
export function getGreetingTime(): 'morning' | 'afternoon' | 'evening' {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'afternoon'
  return 'evening'
}
