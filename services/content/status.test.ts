import { describe, expect, it } from "vitest";
import { PRODUCT_STATUSES } from "../../contracts/product.ts";
import { ctaFor, isShippable, STATUS_META } from "./status.ts";

describe("ctaFor (AC-04: the CTA follows the status)", () => {
  it("links live and beta products out to their own domain", () => {
    expect(ctaFor({ status: "live", domain: "companiescenter.com" })).toEqual({
      kind: "external",
      label: "Use it",
      href: "https://companiescenter.com",
    });
    expect(ctaFor({ status: "beta", domain: "workrant.com" })).toMatchObject({ kind: "external", label: "Try the beta" });
  });

  it("captures an email for coming-soon and building products", () => {
    expect(ctaFor({ status: "coming-soon", domain: "rada.sanuxtech.com" })).toEqual({ kind: "capture", label: "Join the waitlist", intent: "waitlist" });
    expect(ctaFor({ status: "building" })).toEqual({ kind: "capture", label: "Follow progress", intent: "updates" });
  });

  it("gives a concept no CTA at all (AC-05)", () => {
    expect(ctaFor({ status: "concept", domain: "x.com" })).toBeNull();
    expect(ctaFor({ status: "concept", cta: { label: "Go", href: "https://x.com" } })).toBeNull();
    expect(isShippable("concept")).toBe(false);
  });

  it("uses an override when content sets one (Q-02 hook)", () => {
    expect(ctaFor({ status: "beta", domain: "workrant.com", cta: { label: "Coming back soon", href: "/contact" } })).toEqual({
      kind: "internal",
      label: "Coming back soon",
      href: "/contact",
    });
  });

  it("has a label and description for every status", () => {
    for (const s of PRODUCT_STATUSES) {
      expect(STATUS_META[s].label.length).toBeGreaterThan(0);
      expect(STATUS_META[s].description.length).toBeGreaterThan(0);
    }
  });
});
