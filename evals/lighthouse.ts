/**
 * Lighthouse eval (NFR-01, NFR-02, NFR-03, AC-13): mobile, throttled, against
 * a running production build. Writes JSON to evals/results/ and exits 1 if
 * any page misses a threshold.
 *
 *   pnpm build && pnpm start --port 3100 &
 *   BASE_URL=http://localhost:3100 pnpm eval
 *
 * Needs Chrome. Set CHROME_PATH if it isn't found on its own.
 */
import fs from "node:fs";
import path from "node:path";
import * as chromeLauncher from "chrome-launcher";
import lighthouse from "lighthouse";

const BASE = process.env.BASE_URL ?? "http://localhost:3100";
const PAGES = ["/", "/products", "/products/companiescenter", "/build", "/company", "/contact"];
const MIN = { performance: 0.9, accessibility: 1, "best-practices": 0.95, seo: 1 } as const;
const MAX_LCP_MS = 2500;
const MAX_CLS = 0.1;

const outDir = path.join(process.cwd(), "evals/results");
fs.mkdirSync(outDir, { recursive: true });

const chrome = await chromeLauncher.launch({
  chromeFlags: ["--headless=new", "--no-sandbox"],
  chromePath: process.env.CHROME_PATH || undefined,
});
const failures: string[] = [];
const rows: Record<string, unknown>[] = [];
try {
  for (const route of PAGES) {
    const result = await lighthouse(`${BASE}${route}`, {
      port: chrome.port,
      output: "json",
      formFactor: "mobile",
      throttlingMethod: "simulate",
      onlyCategories: Object.keys(MIN),
    });
    if (!result) throw new Error(`no result for ${route}`);
    const { categories, audits } = result.lhr;
    const row: Record<string, unknown> = { route };
    for (const [cat, min] of Object.entries(MIN)) {
      const score = categories[cat]?.score ?? 0;
      row[cat] = score;
      if (score < min) failures.push(`${route}: ${cat} ${score} < ${min}`);
    }
    const lcp = audits["largest-contentful-paint"]?.numericValue ?? Infinity;
    const cls = audits["cumulative-layout-shift"]?.numericValue ?? Infinity;
    row.lcpMs = Math.round(lcp);
    row.cls = cls;
    if (lcp > MAX_LCP_MS) failures.push(`${route}: LCP ${Math.round(lcp)}ms > ${MAX_LCP_MS}ms`);
    if (cls > MAX_CLS) failures.push(`${route}: CLS ${cls} > ${MAX_CLS}`);
    rows.push(row);
    const slug = route === "/" ? "home" : route.slice(1).replaceAll("/", "_");
    fs.writeFileSync(path.join(outDir, `${slug}.json`), result.report as string);
  }
} finally {
  await chrome.kill();
}

console.table(rows);
fs.writeFileSync(path.join(outDir, "summary.json"), JSON.stringify({ base: BASE, at: new Date().toISOString(), rows, failures }, null, 2));
if (failures.length) {
  console.error(`\n${failures.length} threshold(s) missed:\n  ${failures.join("\n  ")}`);
  process.exit(1);
}
console.info("\nAll pages meet the thresholds.");
