/**
 * Server-only environment. Importing this from a client component fails the
 * build ("server-only"), which is how NFR-09 (secrets never reach the
 * browser) is enforced by the compiler, not by convention.
 *
 * Every variable is optional so the site builds and runs with none set:
 * - no PAYSTACK_SECRET_KEY: checkout answers 503 "payment isn't switched on yet"
 * - no RESEND_API_KEY: emails print to the console in dev, fail loudly in prod
 */
import "server-only";
import { z } from "zod";

const ServerEnv = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  /** Public site origin, e.g. https://sanuxtech.com. Defaults to content/site.yaml url. */
  SITE_URL: z.string().url().optional(),
  PAYSTACK_SECRET_KEY: z
    .string()
    .regex(/^sk_(test|live)_[A-Za-z0-9]+$/, "PAYSTACK_SECRET_KEY must look like sk_test_... or sk_live_...")
    .optional(),
  /** Paystack webhook signing secret (whsec_...). When set, only the timestamped Paystack-Signature header is accepted. */
  PAYSTACK_WEBHOOK_SECRET: z.string().startsWith("whsec_").optional(),
  RESEND_API_KEY: z.string().startsWith("re_").optional(),
  /** Verified sender, e.g. "Sanux <site@sanuxtech.com>". */
  MAIL_FROM: z.string().min(3).optional(),
  /** Where form submissions and paid-order notices go. Defaults to content/site.yaml contactEmail. */
  MAIL_TO: z.string().email().optional(),
});
export type ServerEnv = z.infer<typeof ServerEnv>;

/** Treat empty strings as unset, so `KEY=` in a .env file means "not configured". */
function clean(env: NodeJS.ProcessEnv): Record<string, string> {
  // Trim too: a key pasted with a trailing newline should still work.
  return Object.fromEntries(
    Object.entries(env)
      .map(([k, v]) => [k, typeof v === "string" ? v.trim() : v] as const)
      .filter((e): e is [string, string] => typeof e[1] === "string" && e[1] !== ""),
  );
}

export function serverEnv(): ServerEnv {
  const parsed = ServerEnv.safeParse(clean(process.env));
  if (!parsed.success) {
    const msg = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid server environment: ${msg}`);
  }
  return parsed.data;
}
