import { describe, expect, it } from "vitest";
import { paidOrderEmail, reviewEmail } from "./notify.ts";

const order = {
  mode: "live" as const,
  reference: "snx.mvp-sprint.900000000.abc.def.0123",
  packageSlug: "mvp-sprint",
  packageName: "MVP sprint",
  priceUsd: 6000,
  amountKobo: 900_000_000,
  customerEmail: "ada@example.com",
  customerName: "Ada",
  brief: "An app",
  paidAt: "2026-12-14T10:01:00.000Z",
};

describe("payment emails", () => {
  it("tells Sanux what was bought, in USD and the NGN charged, with Reply-To set to the client", () => {
    const e = paidOrderEmail(order, "hello@sanuxtech.com");
    expect(e.to).toBe("hello@sanuxtech.com");
    expect(e.replyTo).toBe("ada@example.com");
    expect(e.subject).toBe("[sanuxtech] Paid: MVP sprint by Ada");
    expect(e.text).toContain("Price shown: $6,000");
    expect(e.text).toContain("Charged: NGN 9,000,000.00");
    expect(e.text).toContain("book the kickoff");
  });

  it("marks a test-mode payment loudly so nobody books a kickoff on it", () => {
    const e = paidOrderEmail({ ...order, mode: "test" }, "x@y.z");
    expect(e.subject).toContain("[TEST MODE, NO MONEY]");
    expect(e.text.startsWith("TEST MODE")).toBe(true);
    expect(paidOrderEmail(order, "x@y.z").subject).not.toContain("TEST");
  });

  it("copes with missing details", () => {
    const e = paidOrderEmail({ ...order, packageName: null, priceUsd: null, customerEmail: null, customerName: null, brief: null }, "x@y.z");
    expect(e.subject).toBe("[sanuxtech] Paid: mvp-sprint by a client");
    expect(e.replyTo).toBeUndefined();
    expect(e.text).toContain("(none)");
  });

  it("asks for a manual check on a review", () => {
    const e = reviewEmail({ reason: "amount mismatch", reference: "r1" }, "x@y.z");
    expect(e.text).toContain("Reason: amount mismatch");
    expect(e.text).toContain("Paystack dashboard");
  });
});
