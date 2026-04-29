-- ╔══════════════════════════════════════════════════════════════════╗
-- ║  Balens — Trips / Vacation budget (Tricount-style)              ║
-- ╚══════════════════════════════════════════════════════════════════╝

-- ── Trips ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trips (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name         TEXT NOT NULL,
  description  TEXT,
  emoji        TEXT NOT NULL DEFAULT '✈️',
  start_date   DATE,
  end_date     DATE,
  created_by   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  invite_code  TEXT NOT NULL UNIQUE DEFAULT upper(substring(gen_random_uuid()::TEXT from 1 for 6)),
  currency     TEXT NOT NULL DEFAULT 'EUR',
  status       TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'archived')),
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ── Trip members ──────────────────────────────────────────────────────
-- user_id is NULL for guest participants (no Balens account required)
CREATE TABLE IF NOT EXISTS trip_members (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id      UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  user_id      TEXT REFERENCES users(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  color        TEXT NOT NULL DEFAULT '#7C3AED',
  added_by     TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at    TIMESTAMPTZ DEFAULT now()
);

-- ── Trip expenses ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS trip_expenses (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id      UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  paid_by      UUID NOT NULL REFERENCES trip_members(id) ON DELETE CASCADE,
  description  TEXT NOT NULL,
  amount       NUMERIC(12, 2) NOT NULL,
  currency     TEXT NOT NULL DEFAULT 'EUR',
  category     TEXT NOT NULL DEFAULT 'other',
  date         DATE NOT NULL DEFAULT CURRENT_DATE,
  notes        TEXT,
  created_by   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT now()
);

-- ── Trip splits ───────────────────────────────────────────────────────
-- One row per (expense, member) — includes the payer's own share so
-- the balance formula is simply: paid − sum(splits) per member.
CREATE TABLE IF NOT EXISTS trip_splits (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id  UUID NOT NULL REFERENCES trip_expenses(id) ON DELETE CASCADE,
  trip_id     UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  member_id   UUID NOT NULL REFERENCES trip_members(id) ON DELETE CASCADE,
  amount      NUMERIC(12, 2) NOT NULL,
  UNIQUE(expense_id, member_id)
);

-- ── Trip settlements ──────────────────────────────────────────────────
-- Explicit repayments between members recorded after the fact.
CREATE TABLE IF NOT EXISTS trip_settlements (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id      UUID NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  from_member  UUID NOT NULL REFERENCES trip_members(id) ON DELETE CASCADE,
  to_member    UUID NOT NULL REFERENCES trip_members(id) ON DELETE CASCADE,
  amount       NUMERIC(12, 2) NOT NULL,
  date         DATE NOT NULL DEFAULT CURRENT_DATE,
  note         TEXT,
  created_by   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ DEFAULT now(),
  CONSTRAINT no_self_settlement CHECK (from_member <> to_member)
);

CREATE INDEX idx_trips_created_by      ON trips(created_by);
CREATE INDEX idx_trip_members_trip     ON trip_members(trip_id);
CREATE INDEX idx_trip_members_user     ON trip_members(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_trip_expenses_trip    ON trip_expenses(trip_id, date DESC);
CREATE INDEX idx_trip_splits_expense   ON trip_splits(expense_id);
CREATE INDEX idx_trip_splits_trip      ON trip_splits(trip_id);
CREATE INDEX idx_trip_settlements_trip ON trip_settlements(trip_id);

ALTER TABLE trips             ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_members      ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_expenses     ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_splits       ENABLE ROW LEVEL SECURITY;
ALTER TABLE trip_settlements  ENABLE ROW LEVEL SECURITY;
