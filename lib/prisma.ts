import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

/**
 * Prisma's unique-constraint violation. Checked structurally rather than with
 * `instanceof PrismaClientKnownRequestError`, which fails across the several
 * copies of the client a bundler can end up with.
 *
 * Letting the constraint decide, instead of a findFirst followed by a create,
 * is what closes the window where two concurrent requests both see "no row"
 * and the second one crashes with a 500.
 */
export function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === "P2002"
  )
}
