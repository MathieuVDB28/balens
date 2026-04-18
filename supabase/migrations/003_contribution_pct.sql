ALTER TABLE household_members
  ADD COLUMN IF NOT EXISTS contribution_pct NUMERIC(5,2);
