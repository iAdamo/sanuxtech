import { describe, expect, it } from "vitest";
import { BodyError, clientKey, json, readJson, readText } from "./request.ts";

const post = (body: string, headers: Record<string, string> = { "content-type": "application/json" }) =>
  new Request("https://sanuxtech.com/api/x", { method: "POST", body, headers });

describe("readJson", () => {
  it("parses a JSON body", async () => {
    expect(await readJson(post('{"a":1}'))).toEqual({ a: 1 });
  });

  it("refuses other content types with 415", async () => {
    await expect(readJson(post("a=1", { "content-type": "application/x-www-form-urlencoded" }))).rejects.toMatchObject({ status: 415 });
  });

  it("refuses malformed JSON with 400", async () => {
    await expect(readJson(post("{nope"))).rejects.toMatchObject({ status: 400 });
  });

  it("refuses bodies over the cap with 413, whatever content-length claims", async () => {
    await expect(readJson(post(JSON.stringify({ x: "y".repeat(100) })), 50)).rejects.toBeInstanceOf(BodyError);
    await expect(readText(post("x", { "content-length": "999999" }), 10)).rejects.toMatchObject({ status: 413 });
  });

  it("stops reading a streamed body with no length at the cap", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(c) {
        pulled += 1;
        c.enqueue(new Uint8Array(1024));
        if (pulled > 10_000) c.close();
      },
    });
    const req = new Request("https://x", { method: "POST", body: stream, duplex: "half" } as RequestInit);
    await expect(readText(req, 4096)).rejects.toMatchObject({ status: 413 });
    expect(pulled).toBeLessThan(20);
  });
});

describe("clientKey", () => {
  it("uses the first forwarded hop, then x-real-ip", () => {
    expect(clientKey(new Request("https://x", { headers: { "x-forwarded-for": "9.9.9.9, 10.0.0.1" } }))).toBe("9.9.9.9");
    expect(clientKey(new Request("https://x", { headers: { "x-real-ip": "8.8.8.8", "x-forwarded-for": "1.1.1.1" } }))).toBe("8.8.8.8");
  });

  it("groups IPv6 by /64 and returns null with no address", () => {
    const a = clientKey(new Request("https://x", { headers: { "x-real-ip": "2001:db8:1:2:aaaa::1" } }));
    const b = clientKey(new Request("https://x", { headers: { "x-real-ip": "2001:db8:1:2:bbbb::9" } }));
    expect(a).toBe("2001:db8:1:2::/64");
    expect(b).toBe(a);
    expect(clientKey(new Request("https://x"))).toBeNull();
  });
});

describe("json", () => {
  it("sets status, type and no-store", async () => {
    const res = json({ ok: true }, 201, { "retry-after": "5" });
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("retry-after")).toBe("5");
    expect(await res.json()).toEqual({ ok: true });
  });
});
