/**
 * Best-effort in-memory rate limiter for public endpoints.
 *
 * Note: serverless instances don't share memory, so this is a per-instance
 * limiter — it raises the cost of scripted abuse but is NOT a hard global cap.
 * The real bot defense on the booking form is the Turnstile CAPTCHA
 * (see turnstile.ts); this limiter is defense-in-depth on top of it. For a hard
 * distributed limit, swap the Map for Upstash Redis (@upstash/ratelimit).
 */

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

// Opportunistic cleanup so the Map can't grow unbounded.
function sweep(now: number) {
  if (buckets.size < 5000) return;
  for (const [key, b] of buckets) {
    if (b.resetAt <= now) buckets.delete(key);
  }
}

export type RateLimitResult = { ok: boolean; retryAfterSeconds: number };

/**
 * Fixed-window limit. Returns ok=false once `limit` is exceeded within
 * `windowMs` for a given key (e.g. "booking:1.2.3.4").
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  sweep(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  if (existing.count > limit) {
    return {
      ok: false,
      retryAfterSeconds: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }
  return { ok: true, retryAfterSeconds: 0 };
}

/** Extract the best-guess client IP from a request (Vercel/Cloudflare aware). */
export function clientIp(request: Request): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("cf-connecting-ip") ||
    "unknown"
  );
}
