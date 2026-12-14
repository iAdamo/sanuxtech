/**
 * Content loader: reads content/ from disk and validates every file against
 * the contracts. Pure Node, no Next.js imports, so the same code runs in the
 * site build, the unit tests and scripts/check-content.ts.
 *
 * Failure mode by design: one bad file fails the whole build with the file
 * path and the field that is wrong. A typo in frontmatter must never ship a
 * half-rendered product page.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import YAML from "yaml";
import type { z } from "zod";
import { ProductFrontmatter, Sector, type Product, type Sector as SectorT } from "../../contracts/product.ts";
import { ServicePackageFrontmatter, type ServicePackage } from "../../contracts/service.ts";
import { LabPostFrontmatter, type LabPost } from "../../contracts/lab.ts";
import { SiteSettings } from "../../contracts/site.ts";

export class ContentError extends Error {
  readonly problems: string[];
  constructor(problems: string[]) {
    super(`Content is invalid:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    this.name = "ContentError";
    this.problems = problems;
  }
}

export const DEFAULT_CONTENT_DIR = path.join(process.cwd(), "content");

/** gray-matter would eval front matter that starts with ---js. Content is data, never code. */
const refuse = () => {
  throw new Error("JavaScript front matter is not allowed");
};
const NO_JS_FRONTMATTER = { js: refuse, javascript: refuse } as const;

function listFiles(dir: string, exts: string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => exts.includes(path.extname(f)) && !f.startsWith("_") && !f.startsWith("."))
    .sort()
    .map((f) => path.join(dir, f));
}

function describe(file: string, error: z.ZodError): string[] {
  return error.issues.map((i) => `${file}: ${i.path.join(".") || "(root)"}: ${i.message}`);
}

/** gray-matter turns YAML dates into Date objects; keep them as YYYY-MM-DD strings. */
function normaliseDates(data: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = v instanceof Date ? v.toISOString().slice(0, 10) : v;
  }
  return out;
}

function parseFrontmatterFiles<T extends z.ZodTypeAny>(
  files: string[],
  schema: T,
  contentDir: string,
): { file: string; data: z.infer<T>; body: string }[] {
  const problems: string[] = [];
  const out: { file: string; data: z.infer<T>; body: string }[] = [];
  for (const file of files) {
    const rel = path.relative(contentDir, file);
    let parsed: matter.GrayMatterFile<string>;
    try {
      // Pass a fresh options object: gray-matter caches by content otherwise,
      // which hides edits in long-running dev servers.
      parsed = matter(fs.readFileSync(file, "utf8"), { engines: NO_JS_FRONTMATTER });
    } catch (e) {
      problems.push(`${rel}: frontmatter is not valid YAML (${(e as Error).message})`);
      continue;
    }
    const result = schema.safeParse(normaliseDates(parsed.data));
    if (!result.success) {
      problems.push(...describe(rel, result.error));
      continue;
    }
    out.push({ file: rel, data: result.data, body: parsed.content.trim() });
  }
  if (problems.length) throw new ContentError(problems);
  return out;
}

function assertUnique(items: { file: string; slug: string }[], kind: string) {
  const seen = new Map<string, string>();
  const problems: string[] = [];
  for (const { file, slug } of items) {
    const prev = seen.get(slug);
    if (prev) problems.push(`${file}: ${kind} slug "${slug}" is already used by ${prev}`);
    seen.set(slug, file);
  }
  if (problems.length) throw new ContentError(problems);
}

function assertSlugMatchesFilename(items: { file: string; slug: string }[]) {
  const problems = items
    .filter(({ file, slug }) => path.basename(file, path.extname(file)) !== slug)
    .map(({ file, slug }) => `${file}: slug "${slug}" must match the file name`);
  if (problems.length) throw new ContentError(problems);
}

export function loadSite(contentDir = DEFAULT_CONTENT_DIR) {
  const file = path.join(contentDir, "site.yaml");
  const result = SiteSettings.safeParse(YAML.parse(fs.readFileSync(file, "utf8")));
  if (!result.success) throw new ContentError(describe("site.yaml", result.error));
  return result.data;
}

export function loadSectors(contentDir = DEFAULT_CONTENT_DIR): SectorT[] {
  const raw = YAML.parse(fs.readFileSync(path.join(contentDir, "sectors.yaml"), "utf8"));
  const result = Sector.array().safeParse(raw);
  if (!result.success) throw new ContentError(describe("sectors.yaml", result.error));
  assertUnique(
    result.data.map((s) => ({ file: "sectors.yaml", slug: s.slug })),
    "sector",
  );
  return result.data;
}

export function loadProducts(contentDir = DEFAULT_CONTENT_DIR): Product[] {
  const files = listFiles(path.join(contentDir, "products"), [".md", ".mdx"]);
  const parsed = parseFrontmatterFiles(files, ProductFrontmatter, contentDir);
  const keyed = parsed.map((p) => ({ file: p.file, slug: p.data.slug }));
  assertUnique(keyed, "product");
  assertSlugMatchesFilename(keyed);

  const sectors = new Set(loadSectors(contentDir).map((s) => s.slug));
  const problems = parsed
    .filter((p) => !sectors.has(p.data.sector))
    .map((p) => `${p.file}: sector "${p.data.sector}" is not defined in sectors.yaml`);
  if (problems.length) throw new ContentError(problems);

  return parsed
    .map((p) => ({ ...p.data, body: p.body }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

export function loadPackages(contentDir = DEFAULT_CONTENT_DIR): ServicePackage[] {
  const files = listFiles(path.join(contentDir, "packages"), [".md", ".mdx"]);
  const parsed = parseFrontmatterFiles(files, ServicePackageFrontmatter, contentDir);
  const keyed = parsed.map((p) => ({ file: p.file, slug: p.data.slug }));
  assertUnique(keyed, "package");
  assertSlugMatchesFilename(keyed);
  return parsed
    .map((p) => ({ ...p.data, body: p.body }))
    .sort((a, b) => a.order - b.order || a.name.localeCompare(b.name));
}

/** ~220 words a minute, rounded up, minimum 1. Code fences count like prose. */
export function readingMinutes(body: string): number {
  const words = body.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 220));
}

export function loadLabPosts(
  { includeDrafts }: { includeDrafts: boolean },
  contentDir = DEFAULT_CONTENT_DIR,
): LabPost[] {
  const files = listFiles(path.join(contentDir, "lab"), [".md", ".mdx"]);
  const parsed = parseFrontmatterFiles(files, LabPostFrontmatter, contentDir);
  const keyed = parsed.map((p) => ({ file: p.file, slug: p.data.slug }));
  assertUnique(keyed, "lab post");
  assertSlugMatchesFilename(keyed);
  return parsed
    .filter((p) => includeDrafts || !p.data.draft)
    .map((p) => ({ ...p.data, body: p.body, readingMinutes: readingMinutes(p.body) }))
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}
