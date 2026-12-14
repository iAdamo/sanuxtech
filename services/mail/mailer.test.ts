import { describe, expect, it, vi } from "vitest";
import { createMailer, MailNotConfiguredError, safeHeader } from "./mailer.ts";

const email = { to: "hello@sanuxtech.com", subject: "Hi\r\nBcc: x@example.com", text: "Body", replyTo: "ada@example.com" };

describe("createMailer", () => {
  it("posts to Resend with reply_to and a cleaned subject", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const m = createMailer({ RESEND_API_KEY: "re_test", MAIL_FROM: "Sanux <site@sanuxtech.com>", fetchImpl: fetchImpl as never });
    expect(m.transport).toBe("resend");
    await m.send(email);
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.resend.com/emails");
    expect((init.headers as Record<string, string>).authorization).toBe("Bearer re_test");
    expect(JSON.parse(String(init.body))).toEqual({
      from: "Sanux <site@sanuxtech.com>",
      to: ["hello@sanuxtech.com"],
      subject: "Hi Bcc: x@example.com",
      text: "Body",
      reply_to: "ada@example.com",
    });
  });

  it("throws when Resend refuses, so callers can report it", async () => {
    const fetchImpl = vi.fn(async () => new Response("bad from", { status: 422 }));
    const m = createMailer({ RESEND_API_KEY: "re_test", MAIL_FROM: "x@y.z", fetchImpl: fetchImpl as never });
    await expect(m.send(email)).rejects.toThrow(/422/);
  });

  it("prints instead of sending in development", async () => {
    const print = vi.fn();
    const m = createMailer({ NODE_ENV: "development", print });
    expect(m.transport).toBe("console");
    await m.send(email);
    expect(print.mock.calls[0]![0]).toContain("Reply-To: ada@example.com");
  });

  it("fails every send in production when not configured", async () => {
    const m = createMailer({ NODE_ENV: "production" });
    expect(m.transport).toBe("missing");
    await expect(m.send(email)).rejects.toBeInstanceOf(MailNotConfiguredError);
  });

  it("needs both the key and a sender to use Resend", () => {
    expect(createMailer({ RESEND_API_KEY: "re_test", NODE_ENV: "production" }).transport).toBe("missing");
  });
});

describe("safeHeader", () => {
  it("strips control characters and truncates", () => {
    expect(safeHeader("a\r\nb\u0000c\td")).toBe("a b c d");
    expect(safeHeader("x".repeat(500)).length).toBe(160);
  });
});
