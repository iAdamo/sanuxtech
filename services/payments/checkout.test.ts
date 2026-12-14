import { describe, expect, it, vi } from "vitest";
import { FIXED } from "../../tests/fixtures/packages.ts";
import { startCheckout, type CheckoutDeps } from "./checkout.ts";
import { referenceKey, verifyReference } from "./reference.ts";

const secretKey = "sk_test_checkout_suite";
const valid = { packageSlug: "mvp-sprint", name: "Ada", email: "ADA@Example.com ", brief: "An app" };

function paystackOk() {
  return vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
    const sent = JSON.parse(String(init?.body));
    return new Response(
      JSON.stringify({
        status: true,
        message: "Authorization URL created",
        data: { authorization_url: "https://checkout.paystack.com/abc", access_code: "abc", reference: sent.reference },
      }),
      { status: 200, headers: { "content-type": "application/json" } },
    );
  });
}

function deps(over: Partial<CheckoutDeps> = {}): CheckoutDeps {
  return {
    packages: FIXED,
    usdToNgn: 1500,
    secretKey,
    siteUrl: "https://sanuxtech.com",
    now: () => new Date("2026-12-14T10:00:00Z"),
    fetchImpl: paystackOk() as unknown as typeof fetch,
    ...over,
  };
}

describe("startCheckout", () => {
  it("charges the server's price in kobo, never a client price", async () => {
    const fetchImpl = paystackOk();
    const res = await startCheckout({ ...valid, amount: 1, priceUsd: 1 }, deps({ fetchImpl: fetchImpl as never }));
    expect(res.status).toBe(200);
    const [url, init] = fetchImpl.mock.calls[0]!;
    expect(String(url)).toBe("https://api.paystack.co/transaction/initialize");
    const sent = JSON.parse(String(init!.body));
    expect(sent.amount).toBe(String(6000 * 1500 * 100));
    expect(sent.currency).toBe("NGN");
    expect(sent.email).toBe("ada@example.com");
    expect(sent.callback_url).toBe("https://sanuxtech.com/build/thanks");
    expect((init!.headers as Record<string, string>).authorization).toBe(`Bearer ${secretKey}`);
    expect(verifyReference(sent.reference, referenceKey(secretKey))).toMatchObject({
      packageSlug: "mvp-sprint",
      amountKobo: 900_000_000,
    });
    expect(res.body).toEqual({ ok: true, authorizationUrl: "https://checkout.paystack.com/abc", reference: sent.reference });
  });

  it("returns field errors for a bad request", async () => {
    const res = await startCheckout({ packageSlug: "mvp-sprint", name: "", email: "nope" }, deps());
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ ok: false, fieldErrors: { name: expect.any(String), email: expect.any(String) } });
  });

  it("rejects the honeypot without calling Paystack", async () => {
    const fetchImpl = paystackOk();
    const res = await startCheckout({ ...valid, website: "spam.example" }, deps({ fetchImpl: fetchImpl as never }));
    expect(res.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("returns 404 for an unknown package", async () => {
    const res = await startCheckout({ ...valid, packageSlug: "custom" }, deps());
    expect(res.status).toBe(404);
  });

  it("returns 503 with a brief fallback when no Paystack key is set", async () => {
    const res = await startCheckout(valid, deps({ secretKey: undefined }));
    expect(res.status).toBe(503);
    expect(res.body).toMatchObject({ ok: false, error: expect.stringContaining("brief") });
  });

  it("returns 502 when Paystack refuses, is unreachable or answers oddly", async () => {
    const refusing = vi.fn(async () => new Response(JSON.stringify({ status: false, message: "Invalid key" }), { status: 401 }));
    const down = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    const odd = vi.fn(async () => new Response(JSON.stringify({ status: true, data: {} }), { status: 200 }));
    const wrongRef = vi.fn(async () =>
      new Response(
        JSON.stringify({ status: true, message: "ok", data: { authorization_url: "https://checkout.paystack.com/x", access_code: "x", reference: "other" } }),
        { status: 200 },
      ),
    );
    for (const f of [refusing, down, odd, wrongRef]) {
      const log = vi.fn();
      const res = await startCheckout(valid, deps({ fetchImpl: f as never, log }));
      expect(res.status).toBe(502);
      expect(log).toHaveBeenCalledWith("checkout.failed", expect.any(Object));
    }
  });

  it("refuses placeholder prices or rate with a live key, allows them in test mode", async () => {
    const live = "sk_live_checkout_suite";
    expect((await startCheckout(valid, deps({ secretKey: live }))).status).toBe(503); // fixture packages are placeholders
    const confirmed = FIXED.map((p) => ({ ...p, placeholder: false }));
    expect((await startCheckout(valid, deps({ secretKey: live, packages: confirmed, ratePlaceholder: true }))).status).toBe(503);
    expect((await startCheckout(valid, deps({ secretKey: live, packages: confirmed, ratePlaceholder: false }))).status).toBe(200);
    expect((await startCheckout(valid, deps({ ratePlaceholder: true }))).status).toBe(200);
  });

  it("refuses a redirect that isn't Paystack's checkout", async () => {
    for (const url of ["javascript:alert(1)", "https://evil.example/pay", "https://checkout.paystack.com.evil.example/x"]) {
      const f = vi.fn(async (_u: string | URL | Request, init?: RequestInit) =>
        new Response(
          JSON.stringify({ status: true, message: "ok", data: { authorization_url: url, access_code: "x", reference: JSON.parse(String(init?.body)).reference } }),
          { status: 200 },
        ),
      );
      expect((await startCheckout(valid, deps({ fetchImpl: f as never }))).status).toBe(502);
    }
  });

  it("never puts the secret key in the response or logs", async () => {
    const log = vi.fn();
    const res = await startCheckout(valid, deps({ log }));
    expect(JSON.stringify(res)).not.toContain(secretKey);
    expect(JSON.stringify(log.mock.calls)).not.toContain(secretKey);
  });
});
