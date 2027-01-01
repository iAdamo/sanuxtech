import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { imageSize } from "./image-size.ts";
import { loadProducts } from "./load.ts";

/** Smallest valid headers for each format, built by hand. */
function png(w: number, h: number) {
  const b = new Uint8Array(24);
  b.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const v = new DataView(b.buffer);
  v.setUint32(16, w);
  v.setUint32(20, h);
  return b;
}

function webpLossy(w: number, h: number) {
  const b = new Uint8Array(30);
  b.set(
    [..."RIFF"].map((c) => c.charCodeAt(0)),
    0,
  );
  b.set(
    [..."WEBPVP8 "].map((c) => c.charCodeAt(0)),
    8,
  );
  const v = new DataView(b.buffer);
  v.setUint16(26, w, true);
  v.setUint16(28, h, true);
  return b;
}

function jpeg(w: number, h: number) {
  // SOI, an APP0 segment of length 4, then SOF0 with the frame size.
  const b = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x04, 0x00, 0x00, 0xff, 0xc0, 0x00, 0x11, 0x08, 0, 0, 0, 0, 0x03]);
  const v = new DataView(b.buffer);
  v.setUint16(13, h);
  v.setUint16(15, w);
  return b;
}

describe("imageSize", () => {
  it("reads PNG, lossy WebP and JPEG headers", () => {
    expect(imageSize(png(1062, 2263))).toEqual({ width: 1062, height: 2263 });
    expect(imageSize(webpLossy(600, 1279))).toEqual({ width: 600, height: 1279 });
    expect(imageSize(jpeg(1170, 2532))).toEqual({ width: 1170, height: 2532 });
  });

  it("returns null for anything else", () => {
    expect(imageSize(new TextEncoder().encode("not an image at all, just text"))).toBeNull();
    expect(imageSize(new Uint8Array(0))).toBeNull();
  });
});

describe("product media in /content", () => {
  for (const p of loadProducts()) {
    for (const m of p.media) {
      it(`${p.slug}: ${m.src} exists and matches its declared ${m.width}x${m.height}`, () => {
        const file = path.join(process.cwd(), "public", m.src);
        expect(fs.existsSync(file), `${file} is missing`).toBe(true);
        expect(imageSize(fs.readFileSync(file))).toEqual({ width: m.width, height: m.height });
      });
    }
  }

  it("gives Rada and CompaniesCenter a real phone screenshot", () => {
    const bySlug = Object.fromEntries(loadProducts().map((p) => [p.slug, p]));
    for (const slug of ["rada", "companiescenter"]) {
      expect(
        bySlug[slug]!.media.some((m) => m.height > m.width),
        slug,
      ).toBe(true);
    }
  });
});
