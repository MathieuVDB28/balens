/**
 * Display helpers. Deliberately free of any Prisma import so client components
 * can use them without dragging the query engine into the browser bundle.
 */

const eur = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
})

/** 1 234,56 € — the symbol, its position, the separators and the comma. */
export function formatEur(value: number): string {
  return eur.format(value)
}

/** Formats the magnitude; the caller renders the sign, so it reads "− 12,00 €". */
export function formatEurAbs(value: number): string {
  return eur.format(Math.abs(value))
}

const percent = new Intl.NumberFormat("fr-FR", {
  style: "percent",
  maximumFractionDigits: 0,
})

export function formatPercent(ratio: number): string {
  return percent.format(ratio)
}
