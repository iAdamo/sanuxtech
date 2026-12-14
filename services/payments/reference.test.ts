import { describe, expect, it } from "vitest";
import { createReference, referenceKey, verifyReference } from "./reference.ts";

const key = referenceKey("sk_test_abc123");
const issuedAt = new Date("2026-12-14T10:00:00Z");

describe("signed references", () => {
  it("round-trips package and amount", () => {
    const ref = createReference({ packageSlug: "mvp-sprint", amountKobo: 900_000_000, issuedAt }, key, "a1b2c3d4e5");
    expect(ref).toMatch(/^snx\.mvp-sprint\.900000000\.[0-9a-z]+\.a1b2c3d4e5\.[a-f0-9]{32}$/);
    expect(verifyReference(ref, key)).toEqual({ packageSlug: "mvp-sprint", amountKobo: 900_000_000, issuedAt });
  });

  it("only uses characters Paystack allows in a reference", () => {
    const ref = createReference({ packageSlug: "landing-page", amountKobo: 1, issuedAt }, key);
    expect(ref).toMatch(/^[A-Za-z0-9.=-]+$/);
    expect(ref.length).toBeLessThanOrEqual(100);
  });

  it("gives every checkout a different reference", () => {
    const a = createReference({ packageSlug: "x", amountKobo: 1, issuedAt }, key);
    const b = createReference({ packageSlug: "x", amountKobo: 1, issuedAt }, key);
    expect(a).not.toBe(b);
  });

  it("rejects a changed amount (the attack this exists for)", () => {
    const ref = createReference({ packageSlug: "mvp-sprint", amountKobo: 900_000_000, issuedAt }, key);
    const forged = ref.replace(".900000000.", ".10000.");
    expect(verifyReference(forged, key)).toBeNull();
  });

  it("rejects a changed package", () => {
    const ref = createReference({ packageSlug: "landing-page", amountKobo: 5, issuedAt }, key);
    expect(verifyReference(ref.replace("landing-page", "mvp-sprint"), key)).toBeNull();
  });

  it("rejects a reference signed with another key", () => {
    const other = referenceKey("sk_test_someone_else");
    const ref = createReference({ packageSlug: "x", amountKobo: 5, issuedAt }, other);
    expect(verifyReference(ref, key)).toBeNull();
  });

  it("rejects malformed input without throwing", () => {
    for (const bad of [
      undefined,
      null,
      42,
      "",
      "snx",
      "abc.def",
      "snx.a.1.b.c.d.e",
      "snx.Bad_Slug.1.a.abcdef.0123456789abcdef0123456789abcdef",
      "snx.x.01.a.abcdef.0123456789abcdef0123456789abcdef",
      "snx.x.1.a.abcdef.0123456789ABCDEF0123456789ABCDEF",
      "snx.x.1.a.abcdef.0123",
      "x".repeat(500),
    ]) {
      expect(verifyReference(bad, key)).toBeNull();
    }
  });

  it("refuses to build a reference from bad input", () => {
    expect(() => createReference({ packageSlug: "Bad Slug", amountKobo: 1, issuedAt }, key)).toThrow();
    expect(() => createReference({ packageSlug: "x", amountKobo: 0, issuedAt }, key)).toThrow();
    expect(() => createReference({ packageSlug: "x", amountKobo: 1.5, issuedAt }, key)).toThrow();
    expect(() => createReference({ packageSlug: "x", amountKobo: 1, issuedAt }, key, "nothex!")).toThrow();
  });

  it("derives a purpose-bound key, not the raw secret", () => {
    expect(referenceKey("sk_test_abc123").equals(Buffer.from("sk_test_abc123"))).toBe(false);
    expect(() => referenceKey("")).toThrow();
  });
});
