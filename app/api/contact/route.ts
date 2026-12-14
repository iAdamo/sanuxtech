import { handleContact } from "@/services/inquiries/handle";
import { createRateLimiter } from "@/services/inquiries/rate-limit";
import { createMailer } from "@/services/mail/mailer";
import { serverEnv } from "@/services/config/env";
import { getRuntimeShippableProducts as getShippableProducts, getRuntimeSite as getSite } from "@/services/content/runtime";
import { logEvent } from "@/services/analytics/log";
import { BodyError, clientKey, json, readJson } from "@/services/http/request";

// 5 messages per connection per 10 minutes, per server instance.
const limiter = createRateLimiter({ limit: 5, windowMs: 10 * 60 * 1000 });

export async function POST(req: Request): Promise<Response> {
  let input: unknown;
  try {
    input = await readJson(req);
  } catch (e) {
    if (e instanceof BodyError) return json({ ok: false, error: e.message }, e.status);
    throw e;
  }

  const env = serverEnv();
  const site = getSite();
  // Only coming-soon and building products take sign-ups.
  const productNames = Object.fromEntries(
    getShippableProducts()
      .filter((p) => p.status === "coming-soon" || p.status === "building")
      .map((p) => [p.slug, p.name]),
  );

  const result = await handleContact(input, {
    mailer: createMailer({ RESEND_API_KEY: env.RESEND_API_KEY, MAIL_FROM: env.MAIL_FROM, NODE_ENV: env.NODE_ENV }),
    inbox: env.MAIL_TO ?? site.contactEmail,
    limiter,
    clientKey: clientKey(req),
    productNames,
    log: logEvent,
  });
  return json(result.body, result.status, result.headers);
}
