import { describe, expect, it } from "vitest";
import { formatKoboAsNgn, formatUsd, rateToHundredths, usdToKobo } from "./pricing.ts";

describe("usdToKobo", () => {
  it("converts whole dollars at a whole-naira rate", () => {
    // $1,200 at ₦1,500/$ = ₦1,800,000 = 180,000,000 kobo
    expect(usdToKobo(1200, 1500)).toBe(180_000_000);
  });

  it("handles a rate with kobo precision without float drift", () => {
    // 0.1 + 0.2 style traps: 1532.17 * 100 is 153216.99999... in floats
    expect(usdToKobo(3, 1532.17)).toBe(459_651);
    expect(rateToHundredths(1532.17)).toBe(153_217);
  });

  it("rounds a rate beyond two decimals to the nearest kobo per dollar", () => {
    expect(rateToHundredths(1500.006)).toBe(150_001);
  });

  it("rejects fractional dollars, zero and negatives", () => {
    expect(() => usdToKobo(10.5, 1500)).toThrow(RangeError);
    expect(() => usdToKobo(0, 1500)).toThrow(RangeError);
    expect(() => usdToKobo(-5, 1500)).toThrow(RangeError);
  });

  it("rejects a bad rate", () => {
    expect(() => usdToKobo(10, 0)).toThrow(RangeError);
    expect(() => usdToKobo(10, Number.NaN)).toThrow(RangeError);
  });

  it("refuses amounts too large to be exact", () => {
    expect(() => usdToKobo(Number.MAX_SAFE_INTEGER, 2)).toThrow(RangeError);
  });
});

describe("formatting", () => {
  it("formats USD with no cents", () => {
    expect(formatUsd(1200)).toBe("$1,200");
    expect(formatUsd(6000)).toBe("$6,000");
  });

  it("formats kobo as NGN for internal emails", () => {
    expect(formatKoboAsNgn(180_000_000)).toBe("NGN 1,800,000.00");
  });
});
