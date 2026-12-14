import { z } from "zod";

/**
 * Request and response shapes for the site's three route handlers.
 * Imported by both the browser forms and the server handlers, so the two
 * sides can't drift.
 */

const email = z.string({ error: "Enter a valid email address" }).trim().toLowerCase().email("Enter a valid email address").max(254);
const name = z.string({ error: "Enter your name" }).trim().min(1, "Enter your name").max(120);

/**
 * Honeypot: a field hidden from people. Bots fill it; people don't.
 * Any non-empty value marks the request as spam.
 */
const honeypot = z.string().max(500).optional();

export const ContactRequest = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("contact"),
    name,
    email,
    topic: z.enum(["general", "partnership", "press", "hiring"]).default("general"),
    message: z.string({ error: "Write a message" }).trim().min(10, "Tell us a little more (10 characters at least)").max(5000),
    website: honeypot,
  }),
  z.object({
    kind: z.literal("brief"),
    name,
    email,
    company: z.string().trim().max(160).optional(),
    budget: z.enum(["under-5k", "5k-15k", "15k-50k", "over-50k", "not-sure"]).default("not-sure"),
    timeline: z.enum(["asap", "1-3-months", "3-6-months", "flexible"]).default("flexible"),
    brief: z.string({ error: "Describe the project in a few sentences" }).trim().min(30, "Describe the project in a few sentences (30 characters at least)").max(8000),
    website: honeypot,
  }),
  z.object({
    /** "Join the waitlist" (coming soon) and "Follow progress" (building). */
    kind: z.enum(["waitlist", "updates"]),
    email,
    product: z.string().regex(/^[a-z0-9-]+$/).max(60),
    website: honeypot,
  }),
]);
export type ContactRequest = z.infer<typeof ContactRequest>;

export const CheckoutRequest = z.object({
  packageSlug: z.string().regex(/^[a-z0-9-]+$/).max(60),
  name,
  email,
  brief: z.string().trim().max(2000).default(""),
  website: honeypot,
});
export type CheckoutRequest = z.infer<typeof CheckoutRequest>;

export type ApiError = { ok: false; error: string; fieldErrors?: Record<string, string> };
export type ContactResponse = { ok: true } | ApiError;
export type CheckoutResponse = { ok: true; authorizationUrl: string; reference: string } | ApiError;

/** Flatten zod issues into one message per field for the form to show. */
export function fieldErrorsFrom(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_";
    if (!(key in out)) out[key] = issue.message;
  }
  return out;
}
