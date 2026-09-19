/**
 * Fixed-window rate limiter, in process memory.
 *
 * Scope: this counts per server instance. On a single server it is exact; on a
 * serverless platform that runs several instances, the effective limit is
 * `limit * instances`. That is enough to make credential stuffing and bulk
 * signup impractical, but it is NOT a durable limiter — move the buckets to
 * Redis (Upstash) before relying on it as a security control.
 */

type Bucket = { count: number; resetAt: number }

const buckets = new Map<string, Bucket>()

// Keep the map from growing without bound on a long-lived instance.
function sweep(now: number) {
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key)
  }
}

let lastSweep = 0

export type RateLimitResult =
  | { ok: true }
  | { ok: false; retryAfter: number }

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number
): RateLimitResult {
  const now = Date.now()

  if (now - lastSweep > 60_000) {
    sweep(now)
    lastSweep = now
  }

  const bucket = buckets.get(key)

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true }
  }

  if (bucket.count >= limit) {
    return { ok: false, retryAfter: Math.ceil((bucket.resetAt - now) / 1000) }
  }

  bucket.count += 1
  return { ok: true }
}

/**
 * Best-effort client identity. `x-forwarded-for` is only trustworthy behind a
 * proxy that overwrites it — which is the case on Vercel.
 */
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")
  if (forwarded) return forwarded.split(",")[0].trim()
  return headers.get("x-real-ip") ?? "unknown"
}

/** 429 with the header clients and crawlers actually honour. */
export function tooManyRequests(retryAfter: number, message: string) {
  return Response.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(retryAfter) } }
  )
}
