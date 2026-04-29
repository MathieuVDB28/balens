// ── User & Auth ──────────────────────────────────────────────────────
export interface UserProfile {
  id: string
  email: string
  name: string | null
  avatar_url: string | null
  currency: string
  locale: string
  onboarding_completed: boolean
  household_id: string | null
  created_at: string
  updated_at: string
}

// ── Household ────────────────────────────────────────────────────────
export interface Household {
  id: string
  name: string
  created_by: string
  invite_code: string
  created_at: string
}

export interface HouseholdMember {
  id: string
  household_id: string
  user_id: string
  role: 'owner' | 'member'
  joined_at: string
  profile: UserProfile
}

// ── Categories ───────────────────────────────────────────────────────
export type CategoryType = 'income' | 'expense'

export interface Category {
  id: string
  user_id: string | null  // null = system category
  name: string
  icon: string
  color: string
  type: CategoryType
  is_system: boolean
}

// ── Transactions ─────────────────────────────────────────────────────
export type TransactionType = 'income' | 'expense' | 'transfer'

export interface Transaction {
  id: string
  user_id: string
  household_id: string | null
  category_id: string
  type: TransactionType
  amount: number
  currency: string
  description: string
  date: string
  is_recurring: boolean
  recurring_id: string | null
  notes: string | null
  tags: string[]
  created_at: string
  updated_at: string
  category?: Category
}

export interface RecurringTransaction {
  id: string
  user_id: string
  category_id: string
  type: TransactionType
  amount: number
  currency: string
  description: string
  frequency: 'daily' | 'weekly' | 'biweekly' | 'monthly' | 'yearly'
  start_date: string
  end_date: string | null
  next_date: string
  is_active: boolean
  created_at: string
  category?: Category
}

// ── Budgets ──────────────────────────────────────────────────────────
export interface Budget {
  id: string
  user_id: string
  household_id: string | null
  category_id: string
  name: string
  amount: number
  currency: string
  period: 'weekly' | 'monthly' | 'yearly'
  start_date: string
  color: string
  alert_threshold: number  // percentage (0-100)
  created_at: string
  updated_at: string
  category?: Category
  spent?: number
  remaining?: number
  percentage?: number
}

// ── Investments ──────────────────────────────────────────────────────
export type InvestmentType = 'crypto' | 'stock' | 'real_estate' | 'savings' | 'other'

export interface Investment {
  id: string
  user_id: string
  name: string
  ticker: string | null
  type: InvestmentType
  quantity: number
  purchase_price: number
  current_price: number
  currency: string
  purchase_date: string
  notes: string | null
  color: string
  created_at: string
  updated_at: string
  current_value?: number
  gain_loss?: number
  gain_loss_percent?: number
}

// ── Reports ──────────────────────────────────────────────────────────
export interface MonthlySummary {
  month: string
  total_income: number
  total_expenses: number
  balance: number
  savings_rate: number
  top_categories: { category: Category; amount: number }[]
  transactions_count: number
}

// ── Dashboard ────────────────────────────────────────────────────────
export interface DashboardStats {
  balance: number
  monthly_income: number
  monthly_expenses: number
  savings_rate: number
  budget_health: number  // 0-100
  portfolio_value: number
  portfolio_change: number  // %
}

export interface SpendingByCategory {
  category: Category
  amount: number
  percentage: number
  trend: number  // % change from last month
}

// ── Currency ─────────────────────────────────────────────────────────
export interface CurrencyOption {
  code: string
  symbol: string
  name: string
}

export const CURRENCIES: CurrencyOption[] = [
  { code: 'EUR', symbol: '€', name: 'Euro' },
  { code: 'USD', symbol: '$', name: 'US Dollar' },
  { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc' },
  { code: 'GBP', symbol: '£', name: 'British Pound' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar' },
]

// ── Alerts ───────────────────────────────────────────────────────────
export interface Alert {
  id: string
  user_id: string
  budget_id: string
  type: 'warning' | 'exceeded'
  message: string
  is_read: boolean
  created_at: string
  budget?: Budget
}

// ── Trips (vacation budget) ──────────────────────────────────────────
export interface Trip {
  id: string
  name: string
  description: string | null
  emoji: string
  start_date: string | null
  end_date: string | null
  created_by: string
  invite_code: string
  currency: string
  status: 'active' | 'archived'
  created_at: string
}

export interface TripMember {
  id: string
  trip_id: string
  user_id: string | null
  display_name: string
  color: string
  added_by: string
  joined_at: string
}

export interface TripExpense {
  id: string
  trip_id: string
  paid_by: string
  description: string
  amount: number
  currency: string
  category: string
  date: string
  notes: string | null
  created_by: string
  created_at: string
  splits?: TripSplit[]
}

export interface TripSplit {
  id: string
  expense_id: string
  trip_id: string
  member_id: string
  amount: number
}

export interface TripSettlement {
  id: string
  trip_id: string
  from_member: string
  to_member: string
  amount: number
  date: string
  note: string | null
  created_by: string
  created_at: string
}

// ── Onboarding ───────────────────────────────────────────────────────
export interface OnboardingData {
  name: string
  currency: string
  monthly_income: number
  household_type: 'solo' | 'create' | 'join'
  household_name?: string
  invite_code?: string
}
