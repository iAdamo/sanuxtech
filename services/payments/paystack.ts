/**
 * Minimal Paystack client: the one call v1 needs.
 * POST https://api.paystack.co/transaction/initialize
 * (https://paystack.com/docs/api/transaction/, read 2026-12-14)
 *
 * No SDK: one fetch call is less code than an SDK's surface, and the
 * response is validated with zod so a Paystack change fails loudly here
 * rather than as `undefined` in the browser.
 */
import { z } from "zod";

export const PAYSTACK_API = "https://api.paystack.co";
export const PAYSTACK_CHECKOUT_ORIGIN = "https://checkout.paystack.com";

const InitializeResponse = z.object({
  status: z.literal(true),
  message: z.string(),
  data: z.object({
    // Only ever send a buyer to Paystack's own checkout. zod's .url() alone accepts javascript: URLs.
    authorization_url: z.string().refine((u) => u.startsWith(PAYSTACK_CHECKOUT_ORIGIN + "/"), "not a Paystack checkout URL"),
    access_code: z.string(),
    reference: z.string(),
  }),
});

export type InitializeParams = {
  email: string;
  amountKobo: number;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, unknown>;
};

export class PaystackError extends Error {
  readonly status: number | undefined;
  constructor(message: string, status?: number) {
    super(message);
    this.name = "PaystackError";
    this.status = status;
  }
}

export async function initializeTransaction(
  params: InitializeParams,
  { secretKey, fetchImpl = fetch, timeoutMs = 10_000 }: { secretKey: string; fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<{ authorizationUrl: string; reference: string }> {
  const res = await fetchImpl(`${PAYSTACK_API}/transaction/initialize`, {
    method: "POST",
    headers: { authorization: `Bearer ${secretKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      email: params.email,
      amount: String(params.amountKobo),
      currency: "NGN",
      reference: params.reference,
      callback_url: params.callbackUrl,
      metadata: JSON.stringify(params.metadata),
    }),
    signal: AbortSignal.timeout(timeoutMs),
  }).catch((e: unknown) => {
    throw new PaystackError(`could not reach Paystack: ${(e as Error).message}`);
  });

  const json: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (json as { message?: unknown } | null)?.message;
    throw new PaystackError(`Paystack refused initialize: ${typeof msg === "string" ? msg : res.statusText}`, res.status);
  }
  const parsed = InitializeResponse.safeParse(json);
  if (!parsed.success) throw new PaystackError("Paystack returned an unexpected initialize response", res.status);
  if (parsed.data.data.reference !== params.reference) {
    throw new PaystackError("Paystack returned a different reference than we sent");
  }
  return { authorizationUrl: parsed.data.data.authorization_url, reference: parsed.data.data.reference };
}
