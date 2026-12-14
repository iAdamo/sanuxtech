import { startCheckout } from "@/services/payments/checkout";
import { serverEnv } from "@/services/config/env";
import { getRuntimeFixedPackages as getFixedPackages, getRuntimeSite as getSite } from "@/services/content/runtime";
import { logEvent } from "@/services/analytics/log";
import { createRateLimiter } from "@/services/inquiries/rate-limit";
import { BodyError, clientKey, json, readJson } from "@/services/http/request";
import { siteUrl } from "@/lib/site-url";

// Each attempt calls Paystack; cap it so the form can't be used to hammer the API.
const limiter = createRateLimiter({ limit: 10, windowMs: 10 * 60 * 1000 });

/** AC-07: start a guest checkout. The price comes from content, never from the request. */
export async function POST(req: Request): Promise<Response> {
  const key = clientKey(req);
  const limit = key ? limiter.check(key) : { allowed: true, retryAfterSeconds: 0 };
  if (!limit.allowed) {
    return json(
      { ok: false, error: `Too many attempts. Try again in ${limit.retryAfterSeconds} seconds.` },
      429,
      { "retry-after": String(limit.retryAfterSeconds) },
    );
  }

  let input: unknown;
  try {
    input = await readJson(req);
  } catch (e) {
    if (e instanceof BodyError) return json({ ok: false, error: e.message }, e.status);
    throw e;
  }

  const env = serverEnv();
  const result = await startCheckout(input, {
    packages: getFixedPackages(),
    usdToNgn: getSite().pricing.usdToNgn,
    ratePlaceholder: getSite().pricing.placeholder,
    secretKey: env.PAYSTACK_SECRET_KEY,
    siteUrl: env.SITE_URL ?? siteUrl(),
    log: logEvent,
  });
  return json(result.body, result.status);
}
