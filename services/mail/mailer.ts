/**
 * Outbound email. One interface, three transports:
 *
 * - resend:  RESEND_API_KEY is set. POST https://api.resend.com/emails.
 * - console: no key, not production. Prints the email so local dev works with zero setup.
 * - missing: no key in production. Every send throws, so a form returns an
 *            error instead of pretending a message was delivered.
 *
 * Plain text only. Every message goes to Sanux's own inbox, never to an
 * address typed into a form (that would make the forms a spam relay).
 * The visitor's address goes in reply_to, so hitting Reply starts the
 * email conversation AC-09 asks for.
 */

export type Email = {
  to: string;
  subject: string;
  text: string;
  replyTo?: string;
};

export type Mailer = { transport: "resend" | "console" | "missing"; send(email: Email): Promise<void> };

export class MailNotConfiguredError extends Error {
  constructor() {
    super("Email is not configured: set RESEND_API_KEY and MAIL_FROM");
    this.name = "MailNotConfiguredError";
  }
}

/** Strips CR/LF and control chars so user input can't add mail headers via the subject. */
export function safeHeader(value: string, max = 160): string {
  return value.replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

export function createMailer(env: {
  RESEND_API_KEY?: string;
  MAIL_FROM?: string;
  NODE_ENV?: string;
  fetchImpl?: typeof fetch;
  print?: (s: string) => void;
}): Mailer {
  if (env.RESEND_API_KEY && env.MAIL_FROM) {
    const key = env.RESEND_API_KEY;
    const from = env.MAIL_FROM;
    const doFetch = env.fetchImpl ?? fetch;
    return {
      transport: "resend",
      async send(email) {
        const res = await doFetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
          body: JSON.stringify({
            from,
            to: [email.to],
            subject: safeHeader(email.subject),
            text: email.text,
            ...(email.replyTo ? { reply_to: safeHeader(email.replyTo, 254) } : {}),
          }),
          signal: AbortSignal.timeout(10_000),
        });
        if (!res.ok) {
          const detail = await res.text().catch(() => "");
          throw new Error(`Resend refused the email (${res.status}): ${detail.slice(0, 300)}`);
        }
      },
    };
  }

  if (env.NODE_ENV !== "production") {
    const print = env.print ?? ((s: string) => console.info(s));
    return {
      transport: "console",
      async send(email) {
        print(
          [
            "──── email (console transport, not sent) ────",
            `To: ${email.to}`,
            email.replyTo ? `Reply-To: ${email.replyTo}` : null,
            `Subject: ${safeHeader(email.subject)}`,
            "",
            email.text,
            "─────────────────────────────────────────────",
          ]
            .filter((l) => l !== null)
            .join("\n"),
        );
      },
    };
  }

  return {
    transport: "missing",
    async send() {
      throw new MailNotConfiguredError();
    },
  };
}
