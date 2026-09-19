/**
 * One password policy, applied everywhere a password is set: signup and the
 * profile's change-password form. It lived inline in the signup route, which
 * is exactly how the two drift apart.
 */

export const MIN_PASSWORD_LENGTH = 8

// bcrypt only hashes the first 72 bytes; anything past that is silently
// ignored, so reject it rather than pretend it counted.
export const MAX_PASSWORD_BYTES = 72

// 12 is the current baseline. Used for real hashes and for the decoy the login
// compares against, so the two cost the same time.
export const BCRYPT_COST = 12

/**
 * Returns the sentence to show the user, or null when the password passes.
 * The message names the rule instead of just refusing — "too short" doesn't
 * tell anyone what to do next.
 */
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return `Choose a password with at least ${MIN_PASSWORD_LENGTH} characters.`
  }

  if (new TextEncoder().encode(password).length > MAX_PASSWORD_BYTES) {
    return "Choose a password shorter than 72 characters."
  }

  return null
}
