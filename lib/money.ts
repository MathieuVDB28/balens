import { Prisma } from "@prisma/client"

/**
 * Server-side money handling. Amounts are Decimal in the database and stay
 * there for every sum. They cross the wire as plain numbers because by then
 * they are display values: a single amount round-trips exactly through a
 * float, it is the *accumulation* of them that drifts — and that now happens
 * in Postgres.
 *
 * Formatting lives in lib/format.ts so the client can import it on its own.
 */

export function toAmount(value: Prisma.Decimal | null | undefined): number {
  return value ? value.toNumber() : 0
}

/** Parses a client-supplied amount into an exact Decimal, or null if unusable. */
export function parseAmount(input: unknown): Prisma.Decimal | null {
  if (typeof input !== "number" || !Number.isFinite(input) || input <= 0) {
    return null
  }
  // Decimal(12, 2) — anything past two places is the client's rounding error.
  const value = new Prisma.Decimal(input.toFixed(2))
  return value.greaterThan(0) && value.lessThan(10_000_000_000) ? value : null
}
