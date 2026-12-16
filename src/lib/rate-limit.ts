// Best effort rate limiting for the public form endpoints.
//
// Counters live in memory, so on serverless hosting each instance keeps
// its own tally and limits reset when instances recycle. That is enough
// to stop casual flooding and dumb bots, which is the goal here. The
// admin API is never rate limited through this helper; it is protected
// by the admin secret instead.

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();

export function clientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') || 'unknown';
}

/** Returns true when the request is allowed, false when over the limit. */
export function checkRateLimit(
  key: string,
  max: number,
  windowMs: number,
): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= max;
}

/**
 * Honeypot check. The public forms carry a hidden "website" field that
 * people never see or fill in. Anything submitted with it filled is a
 * bot. Callers should answer as if the submission succeeded and save
 * nothing.
 */
export function honeypotTripped(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}
