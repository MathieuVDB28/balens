-- ╔══════════════════════════════════════════════════════════════════╗
-- ║  Balens — Initial database schema                               ║
-- ╚══════════════════════════════════════════════════════════════════╝

-- Enable pgcrypto for UUID generation
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ── NextAuth required tables ─────────────────────────────────────────
-- (used by @auth/supabase-adapter)

CREATE TABLE IF NOT EXISTS accounts (
  id                   TEXT NOT NULL,
  "userId"             TEXT NOT NULL,
  type                 TEXT NOT NULL,
  provider             TEXT NOT NULL,
  "providerAccountId"  TEXT NOT NULL,
  refresh_token        TEXT,
  access_token         TEXT,
  expires_at           INTEGER,
  token_type           TEXT,
  scope                TEXT,
  id_token             TEXT,
  session_state        TEXT,
  PRIMARY KEY (provider, "providerAccountId")
);

CREATE TABLE IF NOT EXISTS sessions (
  id             TEXT NOT NULL PRIMARY KEY,
  "sessionToken" TEXT NOT NULL UNIQUE,
  "userId"       TEXT NOT NULL,
  expires        TIMESTAMPTZ NOT NULL
);

CREATE TABLE IF NOT EXISTS users (
  id             TEXT NOT NULL PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  name           TEXT,
  email          TEXT UNIQUE,
  "emailVerified" TIMESTAMPTZ,
  image          TEXT,
  password_hash  TEXT,
  created_at     TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS verification_tokens (
  identifier TEXT NOT NULL,
  token      TEXT NOT NULL,
  expires    TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (identifier, token)
);

-- ── Profiles ─────────────────────────────────────────────────────────
-- Extends the users table with app-specific data

CREATE TABLE IF NOT EXISTS profiles (
  id                    TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  currency              TEXT NOT NULL DEFAULT 'EUR',
  locale                TEXT NOT NULL DEFAULT 'en',
  onboarding_completed  BOOLEAN NOT NULL DEFAULT false,
  household_id          UUID,
  updated_at            TIMESTAMPTZ DEFAULT now()
);

-- ── Households ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS households (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  created_by   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invite_code  TEXT NOT NULL UNIQUE DEFAULT upper(substring(gen_random_uuid()::TEXT from 1 for 6)),
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- Add FK for profile → household
ALTER TABLE profiles
  ADD CONSTRAINT profiles_household_id_fkey
  FOREIGN KEY (household_id) REFERENCES households(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS household_members (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role         TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'member')),
  joined_at    TIMESTAMPTZ DEFAULT now(),
  UNIQUE(household_id, user_id)
);

-- ── Categories ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS categories (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT REFERENCES users(id) ON DELETE CASCADE,  -- NULL = system
  name        TEXT NOT NULL,
  icon        TEXT NOT NULL DEFAULT '💰',
  color       TEXT NOT NULL DEFAULT '#7C3AED',
  type        TEXT NOT NULL CHECK (type IN ('income', 'expense')),
  is_system   BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- System categories (income)
INSERT INTO categories (user_id, name, icon, color, type, is_system) VALUES
  (NULL, 'Salary',        '💼', '#10B981', 'income',  true),
  (NULL, 'Freelance',     '🖥️',  '#10B981', 'income',  true),
  (NULL, 'Investments',   '📈', '#3B82F6', 'income',  true),
  (NULL, 'Rental income', '🏠', '#10B981', 'income',  true),
  (NULL, 'Gifts',         '🎁', '#F59E0B', 'income',  true),
  (NULL, 'Other income',  '➕', '#6B7280', 'income',  true),
-- System categories (expense)
  (NULL, 'Housing',       '🏠', '#F43F5E', 'expense', true),
  (NULL, 'Food & dining', '🍽️',  '#F59E0B', 'expense', true),
  (NULL, 'Transport',     '🚗', '#3B82F6', 'expense', true),
  (NULL, 'Shopping',      '🛍️',  '#EC4899', 'expense', true),
  (NULL, 'Entertainment', '🎬', '#8B5CF6', 'expense', true),
  (NULL, 'Health',        '🏥', '#10B981', 'expense', true),
  (NULL, 'Education',     '📚', '#F59E0B', 'expense', true),
  (NULL, 'Travel',        '✈️',  '#06B6D4', 'expense', true),
  (NULL, 'Subscriptions', '📱', '#7C3AED', 'expense', true),
  (NULL, 'Insurance',     '🛡️',  '#64748B', 'expense', true),
  (NULL, 'Savings',       '🏦', '#10B981', 'expense', true),
  (NULL, 'Other',         '📋', '#6B7280', 'expense', true)
ON CONFLICT DO NOTHING;

-- ── Transactions ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS transactions (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id        TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  household_id   UUID REFERENCES households(id) ON DELETE SET NULL,
  category_id    UUID NOT NULL REFERENCES categories(id),
  type           TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount         NUMERIC(12, 2) NOT NULL,
  currency       TEXT NOT NULL DEFAULT 'EUR',
  description    TEXT NOT NULL,
  date           DATE NOT NULL DEFAULT CURRENT_DATE,
  is_recurring   BOOLEAN NOT NULL DEFAULT false,
  recurring_id   UUID,
  notes          TEXT,
  tags           TEXT[] DEFAULT '{}',
  created_at     TIMESTAMPTZ DEFAULT now(),
  updated_at     TIMESTAMPTZ DEFAULT now()
);

CREATE INDEX idx_transactions_user_date ON transactions(user_id, date DESC);
CREATE INDEX idx_transactions_household  ON transactions(household_id, date DESC);

-- ── Recurring transactions ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS recurring_transactions (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category_id  UUID NOT NULL REFERENCES categories(id),
  type         TEXT NOT NULL CHECK (type IN ('income', 'expense', 'transfer')),
  amount       NUMERIC(12, 2) NOT NULL,
  currency     TEXT NOT NULL DEFAULT 'EUR',
  description  TEXT NOT NULL,
  frequency    TEXT NOT NULL CHECK (frequency IN ('daily', 'weekly', 'biweekly', 'monthly', 'yearly')),
  start_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date     DATE,
  next_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  is_active    BOOLEAN NOT NULL DEFAULT true,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ── Budgets ──────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS budgets (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  household_id     UUID REFERENCES households(id) ON DELETE SET NULL,
  category_id      UUID REFERENCES categories(id) ON DELETE SET NULL,
  name             TEXT NOT NULL,
  amount           NUMERIC(12, 2) NOT NULL,
  currency         TEXT NOT NULL DEFAULT 'EUR',
  period           TEXT NOT NULL DEFAULT 'monthly' CHECK (period IN ('weekly', 'monthly', 'yearly')),
  start_date       DATE NOT NULL DEFAULT date_trunc('month', CURRENT_DATE),
  color            TEXT NOT NULL DEFAULT '#7C3AED',
  alert_threshold  INTEGER NOT NULL DEFAULT 80 CHECK (alert_threshold BETWEEN 0 AND 100),
  created_at       TIMESTAMPTZ DEFAULT now(),
  updated_at       TIMESTAMPTZ DEFAULT now()
);

-- ── Investments ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS investments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  ticker          TEXT,
  type            TEXT NOT NULL DEFAULT 'other' CHECK (type IN ('crypto', 'stock', 'real_estate', 'savings', 'other')),
  quantity        NUMERIC(18, 8) NOT NULL DEFAULT 1,
  purchase_price  NUMERIC(12, 2) NOT NULL,
  current_price   NUMERIC(12, 2) NOT NULL,
  currency        TEXT NOT NULL DEFAULT 'EUR',
  purchase_date   DATE NOT NULL DEFAULT CURRENT_DATE,
  notes           TEXT,
  color           TEXT NOT NULL DEFAULT '#3B82F6',
  created_at      TIMESTAMPTZ DEFAULT now(),
  updated_at      TIMESTAMPTZ DEFAULT now()
);

-- ── Alerts ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alerts (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  budget_id   UUID NOT NULL REFERENCES budgets(id) ON DELETE CASCADE,
  type        TEXT NOT NULL CHECK (type IN ('warning', 'exceeded')),
  message     TEXT NOT NULL,
  is_read     BOOLEAN NOT NULL DEFAULT false,
  created_at  TIMESTAMPTZ DEFAULT now()
);

-- ── Useful views ─────────────────────────────────────────────────────

-- Monthly spending by category
CREATE OR REPLACE VIEW monthly_category_spending AS
SELECT
  t.user_id,
  c.id   AS category_id,
  c.name AS category_name,
  c.icon AS category_icon,
  c.color AS category_color,
  date_trunc('month', t.date) AS month,
  SUM(t.amount) AS total_amount,
  COUNT(*) AS transaction_count
FROM transactions t
JOIN categories c ON t.category_id = c.id
WHERE t.type = 'expense'
GROUP BY t.user_id, c.id, c.name, c.icon, c.color, date_trunc('month', t.date);

-- Budget spending (current period)
CREATE OR REPLACE VIEW budget_spending AS
SELECT
  b.id AS budget_id,
  b.user_id,
  b.name,
  b.amount AS budget_amount,
  b.currency,
  b.period,
  b.alert_threshold,
  b.color,
  COALESCE(SUM(t.amount), 0) AS spent,
  b.amount - COALESCE(SUM(t.amount), 0) AS remaining,
  ROUND(COALESCE(SUM(t.amount), 0) / NULLIF(b.amount, 0) * 100, 1) AS percentage
FROM budgets b
LEFT JOIN transactions t ON
  t.user_id = b.user_id
  AND (b.category_id IS NULL OR t.category_id = b.category_id)
  AND t.type = 'expense'
  AND CASE
    WHEN b.period = 'monthly' THEN date_trunc('month', t.date) = date_trunc('month', CURRENT_DATE)
    WHEN b.period = 'weekly'  THEN date_trunc('week', t.date)  = date_trunc('week', CURRENT_DATE)
    WHEN b.period = 'yearly'  THEN date_trunc('year', t.date)  = date_trunc('year', CURRENT_DATE)
  END
GROUP BY b.id, b.user_id, b.name, b.amount, b.currency, b.period, b.alert_threshold, b.color;

-- ── Row Level Security ───────────────────────────────────────────────
-- (Enable RLS on all user data tables)

ALTER TABLE profiles             ENABLE ROW LEVEL SECURITY;
ALTER TABLE households           ENABLE ROW LEVEL SECURITY;
ALTER TABLE household_members    ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories           ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions         ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets              ENABLE ROW LEVEL SECURITY;
ALTER TABLE investments          ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts               ENABLE ROW LEVEL SECURITY;

-- Note: RLS policies use auth.uid() when using Supabase Auth directly.
-- Since we use NextAuth with service role key for the adapter,
-- data access goes through the server-side Supabase client with the service role,
-- bypassing RLS for server operations. RLS still protects direct DB access.

-- ── Updated_at trigger ───────────────────────────────────────────────
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_transactions_updated_at
  BEFORE UPDATE ON transactions
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_budgets_updated_at
  BEFORE UPDATE ON budgets
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_investments_updated_at
  BEFORE UPDATE ON investments
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();
