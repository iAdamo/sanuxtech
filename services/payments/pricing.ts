/**
 * USD display, NGN settlement (PRD section 07).
 *
 * Prices are whole US dollars in content. Paystack takes amounts in the
 * currency's subunit: kobo for NGN (100 kobo = 1 naira).
 *
 *   kobo = priceUsd * usdToNgn * 100
 *
 * Done in integer cents to avoid float drift: priceUsd * 100 is exact for
 * whole dollars, and the rate is rounded to 2 decimal places first, so
 * rate * 100 is an integer and the product is exact below 2^53.
 */

export function rateToHundredths(usdToNgn: number): number {
  if (!Number.isFinite(usdToNgn) || usdToNgn <= 0) {
    throw new RangeError(`usdToNgn must be a positive number, got ${usdToNgn}`);
  }
  return Math.round(usdToNgn * 100);
}

export function usdToKobo(priceUsd: number, usdToNgn: number): number {
  if (!Number.isInteger(priceUsd) || priceUsd <= 0) {
    throw new RangeError(`priceUsd must be a positive whole number of dollars, got ${priceUsd}`);
  }
  // priceUsd [USD] * (rateHundredths / 100) [NGN/USD] * 100 [kobo/NGN] = priceUsd * rateHundredths
  const kobo = priceUsd * rateToHundredths(usdToNgn);
  if (!Number.isSafeInteger(kobo)) throw new RangeError("amount is too large to charge safely");
  return kobo;
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** "$1,200". The only currency format the site ever renders. */
export function formatUsd(priceUsd: number): string {
  return usd.format(priceUsd);
}

/** For internal emails only. Never rendered on the site. */
export function formatKoboAsNgn(kobo: number): string {
  return `NGN ${(kobo / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
