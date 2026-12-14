import { describe, expect, it, vi } from "vitest";
import { MailNotConfiguredError, type Email, type Mailer } from "../mail/mailer.ts";
import { composeEmail, handleContact, type ContactDeps } from "./handle.ts";
import { createRateLimiter } from "./rate-limit.ts";

function capture(): Mailer & { sent: Email[] } {
  const sent: Email[] = [];
  return { transport: "console", sent, send: async (e) => void sent.push(e) };
}

function deps(over: Partial<ContactDeps> = {}): ContactDeps {
  return {
    mailer: capture(),
    inbox: "hello@sanuxtech.com",
    limiter: createRateLimiter({ limit: 5, windowMs: 600_000 }),
    clientKey: "1.2.3.4",
    productNames: { rada: "Rada", spotryte: "SpotRyte" },
    ...over,
  };
}

const brief = {
  kind: "brief",
  name: "Ada Obi",
  email: "ada@example.com",
  company: "Obi Foods",
  budget: "5k-15k",
  timeline: "1-3-months",
  brief: "We need an ordering site for three bakery branches in Lagos.",
};

describe("handleContact", () => {
  it("sends a brief to Sanux's inbox with the visitor as Reply-To, and takes no payment (AC-09)", async () => {
    const d = deps();
    const res = await handleContact(brief, d);
    expect(res).toEqual({ status: 200, body: { ok: true } });
    const [mail] = (d.mailer as ReturnType<typeof capture>).sent;
    expect(mail).toMatchObject({ to: "hello@sanuxtech.com", replyTo: "ada@example.com" });
    expect(mail!.subject).toBe("[sanuxtech] Project brief from Ada Obi (Obi Foods)");
    expect(mail!.text).toContain("Budget: $5k to $15k");
    expect(mail!.text).toContain("Timeline: 1 to 3 months");
    expect(mail!.text).toContain("No payment was taken.");
  });

  it("never sends to an address typed into the form", async () => {
    const d = deps();
    await handleContact({ ...brief, email: "victim@example.com" }, d);
    expect((d.mailer as ReturnType<typeof capture>).sent[0]!.to).toBe("hello@sanuxtech.com");
  });

  it("sends contact messages and waitlist sign-ups", async () => {
    const d = deps();
    await handleContact({ kind: "contact", name: "B", email: "b@example.com", topic: "press", message: "Hello there, a press question." }, d);
    await handleContact({ kind: "waitlist", email: "c@example.com", product: "rada" }, d);
    await handleContact({ kind: "updates", email: "d@example.com", product: "spotryte" }, d);
    const subjects = (d.mailer as ReturnType<typeof capture>).sent.map((m) => m.subject);
    expect(subjects).toEqual([
      "[sanuxtech] press enquiry from B",
      "[sanuxtech] Rada: c@example.com joined the waitlist",
      "[sanuxtech] SpotRyte: d@example.com asked for progress updates",
    ]);
  });

  it("refuses sign-ups for a product that doesn't take them", async () => {
    const res = await handleContact({ kind: "waitlist", email: "c@example.com", product: "companiescenter" }, deps());
    expect(res.status).toBe(400);
  });

  it("returns field errors for invalid input", async () => {
    const res = await handleContact({ ...brief, email: "nope", brief: "short" }, deps());
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ fieldErrors: { email: expect.any(String), brief: expect.any(String) } });
  });

  it("answers a filled honeypot like a success and sends nothing", async () => {
    const d = deps();
    const res = await handleContact({ ...brief, website: "http://spam.example" }, d);
    expect(res.status).toBe(200);
    expect((d.mailer as ReturnType<typeof capture>).sent).toHaveLength(0);
  });

  it("rate limits one client and tells it when to retry", async () => {
    const d = deps({ limiter: createRateLimiter({ limit: 2, windowMs: 60_000 }) });
    await handleContact(brief, d);
    await handleContact(brief, d);
    const res = await handleContact(brief, d);
    expect(res.status).toBe(429);
    expect(Number(res.headers?.["retry-after"])).toBeGreaterThan(0);
    // A different client is unaffected.
    expect((await handleContact(brief, { ...d, clientKey: "5.6.7.8" })).status).toBe(200);
  });

  it("reports a failed send instead of pretending it worked", async () => {
    const failing: Mailer = { transport: "resend", send: vi.fn(async () => { throw new Error("resend 500"); }) };
    const missing: Mailer = { transport: "missing", send: vi.fn(async () => { throw new MailNotConfiguredError(); }) };
    expect((await handleContact(brief, deps({ mailer: failing }))).status).toBe(502);
    expect((await handleContact(brief, deps({ mailer: missing }))).status).toBe(503);
  });

  it("keeps header injection out of the subject", () => {
    const mail = composeEmail(
      { kind: "contact", name: "Eve\r\nBcc: all@example.com", email: "e@example.com", topic: "general", message: "x".repeat(20) },
      {},
    );
    expect(mail.subject).not.toMatch(/[\r\n]/);
    expect(mail.text.split("\n")[0]).toBe("From: Eve Bcc: all@example.com <e@example.com>");
  });
});

describe("createRateLimiter", () => {
  it("resets after the window", () => {
    const l = createRateLimiter({ limit: 1, windowMs: 1000 });
    expect(l.check("k", 0).allowed).toBe(true);
    expect(l.check("k", 500)).toEqual({ allowed: false, retryAfterSeconds: 1 });
    expect(l.check("k", 1000).allowed).toBe(true);
  });
});

describe("missing fields", () => {
  it("get a plain message, not a schema error", async () => {
    const res = await handleContact({ kind: "brief" }, deps());
    expect(res.body).toMatchObject({
      fieldErrors: {
        name: "Enter your name",
        email: "Enter a valid email address",
        brief: "Describe the project in a few sentences",
      },
    });
  });
});
