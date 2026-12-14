/**
 * Fixed-window rate limit, in memory.
 *
 * Honest limits: on serverless hosting each instance has its own memory, so
 * this slows a single noisy client hitting a warm instance; it does not stop
 * a distributed flood. The honeypot and Resend's own limits are the other
 * layers. A shared store (Upstash, Vercel KV) is the upgrade if spam shows up.
 */
export type RateLimiter = { check(key: string, now?: number): { allowed: boolean; retryAfterSeconds: number } };

export function createRateLimiter({ limit, windowMs }: { limit: number; windowMs: number }): RateLimiter {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return {
    check(key, now = Date.now()) {
      // Opportunistic cleanup keeps the map from growing without bound.
      if (hits.size > 5000) {
        for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
      }
      const entry = hits.get(key);
      if (!entry || entry.resetAt <= now) {
        hits.set(key, { count: 1, resetAt: now + windowMs });
        return { allowed: true, retryAfterSeconds: 0 };
      }
      entry.count += 1;
      if (entry.count > limit) {
        return { allowed: false, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
      }
      return { allowed: true, retryAfterSeconds: 0 };
    },
  };
}
