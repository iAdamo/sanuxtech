/**
 * Start a guest checkout for a fixed-scope package (AC-07).
 *
 * The browser sends which package and who is buying. It never sends a
 * price: the server looks the price up in content and converts it at the
 * configured rate. A tampered request can only choose a package, not what
 * it costs.
 */
import { CheckoutRequest, fieldErrorsFrom, type CheckoutResponse } from "../../contracts/api.ts";
import type { FixedPackage } from "../../contracts/service.ts";
import { createReference, referenceKey } from "./reference.ts";
import { usdToKobo } from "./pricing.ts";
import { initializeTransaction, PaystackError } from "./paystack.ts";

export type CheckoutDeps = {
  packages: FixedPackage[];
  usdToNgn: number;
  /** true while the naira rate is unconfirmed (Q-04). */
  ratePlaceholder?: boolean;
  secretKey: string | undefined;
  siteUrl: string;
  now?: () => Date;
  fetchImpl?: typeof fetch;
  log?: (event: string, fields: Record<string, unknown>) => void;
};

export type HandlerResult<T> = { status: number; body: T };

export async function startCheckout(input: unknown, deps: CheckoutDeps): Promise<HandlerResult<CheckoutResponse>> {
  const log = deps.log ?? (() => {});
  const parsed = CheckoutRequest.safeParse(input);
  if (!parsed.success) {
    return {
      status: 400,
      body: { ok: false, error: "Check the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error) },
    };
  }
  const req = parsed.data;

  // Honeypot: pretend success shape is not possible here (we'd need a URL), so reject quietly.
  if (req.website) {
    log("checkout.spam", { package: req.packageSlug });
    return { status: 400, body: { ok: false, error: "We couldn't start this payment." } };
  }

  const pkg = deps.packages.find((p) => p.slug === req.packageSlug);
  if (!pkg) return { status: 404, body: { ok: false, error: "That package isn't available." } };

  if (!deps.secretKey) {
    log("checkout.unconfigured", { package: pkg.slug });
    return {
      status: 503,
      body: { ok: false, error: "Online payment isn't switched on yet. Send a brief instead and we'll invoice you." },
    };
  }

  // With a live key, never charge a price or rate nobody has confirmed (Q-03, Q-04).
  if (deps.secretKey.startsWith("sk_live_") && (pkg.placeholder || deps.ratePlaceholder)) {
    log("checkout.placeholder_blocked", { package: pkg.slug });
    return {
      status: 503,
      body: { ok: false, error: "Online payment for this package isn't open yet. Send a brief instead and we'll invoice you." },
    };
  }

  const amountKobo = usdToKobo(pkg.priceUsd, deps.usdToNgn);
  const issuedAt = (deps.now ?? (() => new Date()))();
  const reference = createReference({ packageSlug: pkg.slug, amountKobo, issuedAt }, referenceKey(deps.secretKey));

  try {
    const { authorizationUrl } = await initializeTransaction(
      {
        email: req.email,
        amountKobo,
        reference,
        callbackUrl: new URL("/build/thanks", deps.siteUrl).toString(),
        metadata: {
          package: pkg.slug,
          package_name: pkg.name,
          price_usd: pkg.priceUsd,
          usd_to_ngn: deps.usdToNgn,
          customer_name: req.name,
          brief: req.brief,
        },
      },
      { secretKey: deps.secretKey, fetchImpl: deps.fetchImpl },
    );
    log("checkout.started", { package: pkg.slug, reference, priceUsd: pkg.priceUsd });
    return { status: 200, body: { ok: true, authorizationUrl, reference } };
  } catch (e) {
    const status = e instanceof PaystackError ? e.status : undefined;
    log("checkout.failed", { package: pkg.slug, reason: (e as Error).message, paystackStatus: status });
    return {
      status: 502,
      body: { ok: false, error: "We couldn't reach the payment provider. Try again in a minute, or send a brief instead." },
    };
  }
}
