/**
 * Content check. Runs in CI and before every launch.
 *
 *   pnpm content:check   every file parses and matches its contract (the build would fail otherwise)
 *   pnpm launch:check    also fails on anything still marked as a placeholder or draft
 *
 * Exit code 0 is pass. Every problem is printed with the file it came from.
 */
import { loadLabPosts, loadPackages, loadProducts, loadSectors, loadSite, ContentError } from "../services/content/load.ts";
import { contrastRatio, AA_TEXT } from "../services/design/contrast.ts";
import { phoneShot } from "../lib/media.ts";
import { imageSize } from "../services/content/image-size.ts";
import fs from "node:fs";
import path from "node:path";

const launch = process.argv.includes("--launch");
const problems: string[] = [];
const warnings: string[] = [];

try {
  const site = loadSite();
  loadSectors();
  const products = loadProducts();
  const packages = loadPackages();
  const posts = loadLabPosts({ includeDrafts: true });

  // Brand colour pairs are text on a button: they must pass AA in any build.
  for (const p of products) {
    const ratio = contrastRatio(p.brand.color, p.brand.onColor);
    if (ratio < AA_TEXT) {
      problems.push(`content/products/${p.slug}.mdx: brand.onColor on brand.color is ${ratio.toFixed(2)}:1, needs ${AA_TEXT}:1`);
    }
  }

  // Every product image must exist in public/ at the size its frontmatter declares.
  for (const p of products) {
    for (const m of p.media) {
      const file = path.join(process.cwd(), "public", m.src);
      if (!fs.existsSync(file)) {
        problems.push(`content/products/${p.slug}.mdx: media ${m.src} is not in public/`);
        continue;
      }
      const size = imageSize(fs.readFileSync(file));
      if (!size || size.width !== m.width || size.height !== m.height) {
        problems.push(
          `content/products/${p.slug}.mdx: ${m.src} is ${size ? `${size.width}x${size.height}` : "unreadable"}, frontmatter says ${m.width}x${m.height}`,
        );
      }
    }
  }

  const gate = (msg: string) => (launch ? problems : warnings).push(msg);

  if (site.contactEmailPlaceholder) gate("content/site.yaml: contactEmail is a placeholder");
  if (site.pricing.placeholder) gate("content/site.yaml: pricing.usdToNgn is a placeholder rate (Q-04)");
  for (const p of products) {
    if (p.brand.placeholder) gate(`content/products/${p.slug}.mdx: brand colour is a placeholder`);
    if (p.draftCopy) gate(`content/products/${p.slug}.mdx: copy not signed off (draftCopy: true)`);
    if (p.status === "live" && p.media.length === 0) gate(`content/products/${p.slug}.mdx: live product has no screenshots (PRD: real UI for live products)`);
    if ((p.status === "live" || p.status === "beta") && !phoneShot(p.media)) {
      gate(`content/products/${p.slug}.mdx: no portrait phone screenshot in media, so its phone shows a drawn screen`);
    }
  }
  for (const pkg of packages) {
    if (pkg.placeholder) gate(`content/packages/${pkg.slug}.md: package or price is a placeholder (Q-03)`);
  }
  const published = posts.filter((p) => !p.draft);
  if (published.length < site.lab.minPublishedPosts) {
    warnings.push(`Lab stays hidden: ${published.length} published post(s), needs ${site.lab.minPublishedPosts} (Q-06)`);
  }

  console.log(
    `content: ${products.length} products, ${packages.length} packages, ${posts.length} lab posts (${published.length} published)`,
  );
} catch (e) {
  if (e instanceof ContentError) problems.push(...e.problems);
  else throw e;
}

for (const w of warnings) console.log(`  warn  ${w}`);
for (const p of problems) console.error(`  FAIL  ${p}`);
if (problems.length) {
  console.error(`\n${problems.length} problem(s).${launch ? " Not ready to launch." : ""}`);
  process.exit(1);
}
console.log(launch ? "Ready to launch." : "Content is valid.");
