/**
 * Small helpers shared by the route handlers. Framework-free (plain Request),
 * so they're unit-tested without Next.js.
 */

export class BodyError extends Error {
  readonly status: 400 | 413 | 415;
  constructor(status: 400 | 413 | 415, message: string) {
    super(message);
    this.name = "BodyError";
    this.status = status;
  }
}

/**
 * Read a request body as text, refusing anything larger than maxBytes.
 * Reads the stream and stops at the cap, so a chunked body with no
 * Content-Length can't make the server buffer gigabytes.
 */
export async function readText(req: Request, maxBytes: number): Promise<string> {
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > maxBytes) throw new BodyError(413, "Request body is too large.");
  if (!req.body) return "";
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBytes) {
      await reader.cancel().catch(() => {});
      throw new BodyError(413, "Request body is too large.");
    }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let at = 0;
  for (const c of chunks) {
    all.set(c, at);
    at += c.byteLength;
  }
  return new TextDecoder().decode(all);
}

/** Read a JSON body with a size cap and a content-type check. */
export async function readJson(req: Request, maxBytes = 32 * 1024): Promise<unknown> {
  const type = req.headers.get("content-type") ?? "";
  if (!type.toLowerCase().startsWith("application/json")) throw new BodyError(415, "Send JSON.");
  const text = await readText(req, maxBytes);
  try {
    return JSON.parse(text);
  } catch {
    throw new BodyError(400, "That wasn't valid JSON.");
  }
}

/**
 * Rate-limit key. X-Real-IP first (Vercel sets it to the connecting client and
 * overwrites any value the client sent), then the first X-Forwarded-For hop.
 * IPv6 addresses are grouped by /64, since one client usually owns a whole /64.
 * Returns null when there's no address: callers skip the limit rather than
 * putting every visitor in one shared bucket.
 */
export function clientKey(req: Request): string | null {
  const ip = req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) return null;
  if (ip.includes(":")) {
    const groups = ip.split(":").slice(0, 4);
    return `${groups.join(":")}::/64`;
  }
  return ip;
}

export function json(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers },
  });
}
