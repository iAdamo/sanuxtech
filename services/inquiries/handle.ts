/**
 * Contact, project brief, waitlist and follow-progress submissions.
 * All four go through one route handler (/api/contact) and land in Sanux's
 * inbox as one plain-text email each, with Reply-To set to the visitor.
 */
import { ContactRequest, fieldErrorsFrom, type ContactResponse } from "../../contracts/api.ts";
import { MailNotConfiguredError, safeHeader, type Mailer } from "../mail/mailer.ts";
import type { RateLimiter } from "./rate-limit.ts";

export type ContactDeps = {
  mailer: Mailer;
  inbox: string;
  limiter: RateLimiter;
  /** null when the request carries no address: the limit is skipped. */
  clientKey: string | null;
  productNames: Record<string, string>;
  log?: (event: string, fields: Record<string, unknown>) => void;
};

const BUDGET: Record<string, string> = {
  "under-5k": "Under $5k",
  "5k-15k": "$5k to $15k",
  "15k-50k": "$15k to $50k",
  "over-50k": "Over $50k",
  "not-sure": "Not sure yet",
};
const TIMELINE: Record<string, string> = {
  asap: "As soon as possible",
  "1-3-months": "1 to 3 months",
  "3-6-months": "3 to 6 months",
  flexible: "Flexible",
};

export function composeEmail(req: ContactRequest, productNames: Record<string, string>) {
  switch (req.kind) {
    case "contact":
      return {
        subject: `[sanuxtech] ${req.topic} enquiry from ${safeHeader(req.name, 80)}`,
        text: [`From: ${safeHeader(req.name)} <${req.email}>`, `Topic: ${req.topic}`, "", req.message].join("\n"),
        replyTo: req.email,
      };
    case "brief":
      return {
        subject: `[sanuxtech] Project brief from ${safeHeader(req.name, 80)}${req.company ? ` (${safeHeader(req.company, 60)})` : ""}`,
        text: [
          // Single-line fields stay single-line, so they can't fake extra lines in the email.
          `From: ${safeHeader(req.name)} <${req.email}>`,
          req.company ? `Company: ${safeHeader(req.company)}` : null,
          `Budget: ${BUDGET[req.budget]}`,
          `Timeline: ${TIMELINE[req.timeline]}`,
          "",
          req.brief,
          "",
          "Reply to this email to start the conversation. No payment was taken.",
        ]
          .filter((l) => l !== null)
          .join("\n"),
        replyTo: req.email,
      };
    case "waitlist":
    case "updates": {
      const product = productNames[req.product] ?? req.product;
      const what = req.kind === "waitlist" ? "joined the waitlist" : "asked for progress updates";
      return {
        subject: `[sanuxtech] ${product}: ${req.email} ${what}`,
        text: `${req.email} ${what} for ${product}.`,
        replyTo: req.email,
      };
    }
  }
}

export async function handleContact(input: unknown, deps: ContactDeps): Promise<{ status: number; body: ContactResponse; headers?: Record<string, string> }> {
  const log = deps.log ?? (() => {});
  const limit = deps.clientKey ? deps.limiter.check(deps.clientKey) : { allowed: true, retryAfterSeconds: 0 };
  if (!limit.allowed) {
    log("inquiry.rate_limited", {});
    return {
      status: 429,
      body: { ok: false, error: `Too many messages from this connection. Try again in ${limit.retryAfterSeconds} seconds.` },
      headers: { "retry-after": String(limit.retryAfterSeconds) },
    };
  }

  const parsed = ContactRequest.safeParse(input);
  if (!parsed.success) {
    return { status: 400, body: { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) } };
  }
  const req = parsed.data;

  if ("product" in req && !(req.product in deps.productNames)) {
    return { status: 400, body: { ok: false, error: "That product doesn't take sign-ups." } };
  }

  // Honeypot filled: answer exactly like a success so bots learn nothing, send nothing.
  if (req.website) {
    log("inquiry.spam", { kind: req.kind });
    return { status: 200, body: { ok: true } };
  }

  const email = composeEmail(req, deps.productNames);
  try {
    await deps.mailer.send({ to: deps.inbox, ...email });
  } catch (e) {
    const unconfigured = e instanceof MailNotConfiguredError;
    log("inquiry.send_failed", { kind: req.kind, reason: (e as Error).message });
    return {
      status: unconfigured ? 503 : 502,
      body: { ok: false, error: "Your message didn't send. Email us directly instead." },
    };
  }
  log("inquiry.sent", { kind: req.kind, ...("product" in req ? { product: req.product } : {}) });
  return { status: 200, body: { ok: true } };
}
