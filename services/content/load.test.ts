import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ContentError, loadLabPosts, loadPackages, loadProducts, loadSectors, loadSite, readingMinutes } from "./load.ts";

let dir: string;

const SECTORS = "- slug: work\n  name: Work\n  description: Work things.\n";
function product(fields: Record<string, string | undefined>, body = "Body text.") {
  const fm = {
    name: "Thing",
    slug: "thing",
    tagline: "A thing.",
    status: "live",
    sector: "work",
    domain: "thing.com",
    brand: '\n  color: "#102343"\n  onColor: "#FFFFFF"',
    ...fields,
  };
  return `---\n${Object.entries(fm)
    .filter(([, v]) => v !== undefined)
    .map(([k, v]) => `${k}: ${v}`)
    .join("\n")}\n---\n\n${body}\n`;
}
function write(rel: string, text: string) {
  const file = path.join(dir, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), "snx-content-"));
  write("sectors.yaml", SECTORS);
});
afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe("loadProducts", () => {
  it("loads valid products sorted by order, then name (AC-11: a file is all it takes)", () => {
    write("products/b.mdx", product({ name: "B", slug: "b", order: "2" }));
    write("products/a.mdx", product({ name: "A", slug: "a", order: "2" }));
    write("products/z.mdx", product({ name: "Z", slug: "z", order: "1" }));
    write("products/_template.mdx", "ignored");
    expect(loadProducts(dir).map((p) => p.slug)).toEqual(["z", "a", "b"]);
  });

  it("names the file and field for every problem at once", () => {
    write("products/bad.mdx", product({ slug: "bad", status: "released", brand: '\n  color: "red"\n  onColor: "#FFFFFF"' }));
    try {
      loadProducts(dir);
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ContentError);
      const msg = (e as Error).message;
      expect(msg).toContain("products/bad.mdx: status");
      expect(msg).toContain("products/bad.mdx: brand.color");
    }
  });

  it("requires a domain for live and beta products", () => {
    write("products/thing.mdx", product({ domain: undefined }));
    expect(() => loadProducts(dir)).toThrow(/needs a domain/);
  });

  it("rejects a URL in the domain field", () => {
    write("products/thing.mdx", product({ domain: "https://thing.com" }));
    expect(() => loadProducts(dir)).toThrow(/bare domain/);
  });

  it("rejects a slug that doesn't match the file name", () => {
    write("products/other.mdx", product({}));
    expect(() => loadProducts(dir)).toThrow(/must match the file name/);
  });

  it("rejects duplicate slugs", () => {
    write("products/thing.mdx", product({}));
    write("products/thing.md", product({}));
    expect(() => loadProducts(dir)).toThrow(/already used/);
  });

  it("rejects an unknown sector", () => {
    write("products/thing.mdx", product({ sector: "space" }));
    expect(() => loadProducts(dir)).toThrow(/sector "space" is not defined/);
  });

  it("reports broken YAML instead of crashing", () => {
    write("products/thing.mdx", "---\nname: [unclosed\n---\n");
    expect(() => loadProducts(dir)).toThrow(/not valid YAML/);
  });

  it("returns an empty list when the folder doesn't exist", () => {
    expect(loadProducts(dir)).toEqual([]);
  });
});

describe("loadLabPosts", () => {
  const post = (slug: string, date: string, draft = false) =>
    `---\ntitle: ${slug}\nslug: ${slug}\nsummary: S.\nauthor: Adam\ndate: ${date}\ndraft: ${draft}\n---\n\n${"word ".repeat(500)}`;

  it("hides drafts unless asked, newest first, with reading time", () => {
    write("lab/old.mdx", post("old", "2026-01-01"));
    write("lab/new.mdx", post("new", "2026-06-01"));
    write("lab/wip.mdx", post("wip", "2026-12-01", true));
    expect(loadLabPosts({ includeDrafts: false }, dir).map((p) => p.slug)).toEqual(["new", "old"]);
    const all = loadLabPosts({ includeDrafts: true }, dir);
    expect(all.map((p) => p.slug)).toEqual(["wip", "new", "old"]);
    expect(all[0]!.readingMinutes).toBe(3);
  });

  it("keeps an unquoted YAML date as YYYY-MM-DD", () => {
    write("lab/a.mdx", post("a", "2026-02-03"));
    expect(loadLabPosts({ includeDrafts: true }, dir)[0]!.date).toBe("2026-02-03");
  });
});

describe("readingMinutes", () => {
  it("never returns zero", () => {
    expect(readingMinutes("")).toBe(1);
    expect(readingMinutes("a ".repeat(221))).toBe(2);
  });
});

describe("the real content in /content", () => {
  it("is valid", () => {
    expect(() => loadSite()).not.toThrow();
    expect(() => loadSectors()).not.toThrow();
    expect(() => loadPackages()).not.toThrow();
    expect(() => loadLabPosts({ includeDrafts: true })).not.toThrow();
  });

  // Rada moved from coming soon to beta on 29 December 2026 (Adam), at rada.sanuxtech.com.
  it("has the four PRD products with their current statuses, plus ResultLens as a concept", () => {
    const status = Object.fromEntries(loadProducts().map((p) => [p.slug, p.status]));
    expect(status).toEqual({
      companiescenter: "live",
      workrant: "beta",
      rada: "beta",
      spotryte: "building",
      resultlens: "concept",
    });
  });

  it("offers fixed packages with a price and a custom option without one", () => {
    const pkgs = loadPackages();
    expect(pkgs.some((p) => p.kind === "custom")).toBe(true);
    for (const p of pkgs) if (p.kind === "fixed") expect(p.priceUsd).toBeGreaterThan(0);
  });
});

describe("front matter safety", () => {
  it("refuses JavaScript front matter instead of running it", () => {
    write("products/thing.mdx", '---js\n{ name: (globalThis.__ran = true, "x") }\n---\n');
    expect(() => loadProducts(dir)).toThrow(/not allowed/);
    expect((globalThis as { __ran?: boolean }).__ran).toBeUndefined();
  });
});
