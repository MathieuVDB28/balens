-- ── Transaction splits (shared expenses) ────────────────────────────
CREATE TABLE IF NOT EXISTS transaction_splits (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_id UUID NOT NULL REFERENCES transactions(id) ON DELETE CASCADE,
  household_id   UUID NOT NULL REFERENCES households(id) ON DELETE CASCADE,
  payer_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  debtor_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount         NUMERIC(12, 2) NOT NULL,
  is_settled     BOOLEAN NOT NULL DEFAULT false,
  settled_at     TIMESTAMPTZ,
  created_at     TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT no_self_debt CHECK (payer_id <> debtor_id),
  UNIQUE(transaction_id, debtor_id)
);

CREATE INDEX idx_splits_household ON transaction_splits(household_id, is_settled);
CREATE INDEX idx_splits_payer     ON transaction_splits(payer_id);
CREATE INDEX idx_splits_debtor    ON transaction_splits(debtor_id);

ALTER TABLE transaction_splits ENABLE ROW LEVEL SECURITY;

-- ── Update budget_spending view to support household budgets ─────────
DROP VIEW IF EXISTS budget_spending;
CREATE VIEW budget_spending AS
SELECT
  b.id AS budget_id,
  b.user_id,
  b.household_id,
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
  t.type = 'expense'
  AND (b.category_id IS NULL OR t.category_id = b.category_id)
  AND (
    -- personal budget: match by user
    (b.household_id IS NULL AND t.user_id = b.user_id)
    OR
    -- household budget: match by household
    (b.household_id IS NOT NULL AND t.household_id = b.household_id)
  )
  AND CASE
    WHEN b.period = 'monthly' THEN date_trunc('month', t.date) = date_trunc('month', CURRENT_DATE)
    WHEN b.period = 'weekly'  THEN date_trunc('week',  t.date) = date_trunc('week',  CURRENT_DATE)
    WHEN b.period = 'yearly'  THEN date_trunc('year',  t.date) = date_trunc('year',  CURRENT_DATE)
  END
GROUP BY b.id, b.user_id, b.household_id, b.name, b.amount, b.currency,
         b.period, b.alert_threshold, b.color;
