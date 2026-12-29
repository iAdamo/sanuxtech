import { test, type Page } from "@playwright/test";

/**
 * Visual record, not an assertion: full-page screenshots of the key pages in
 * both themes, saved to evals/results/shots/ (uploaded by CI as the "reports"
 * artifact). This is how the design gets looked at in a real browser on every PR.
 */
const PAGES = [
  ["home", "/"],
  ["products", "/products"],
  ["companiescenter", "/products/companiescenter"],
  ["rada", "/products/rada"],
  ["build", "/build"],
  ["company", "/company"],
] as const;

async function settled(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

for (const theme of ["light", "dark"] as const) {
  for (const [name, route] of PAGES) {
    test(`shot: ${name} (${theme})`, async ({ page }, info) => {
      test.skip(theme === "dark" && name !== "home" && name !== "rada", "dark shots for two pages are enough");
      await page.emulateMedia({ colorScheme: theme });
      await page.goto(route);
      await settled(page);
      await page.screenshot({ path: `evals/results/shots/${info.project.name}-${name}-${theme}.png`, fullPage: true });
    });
  }
}

test("shot: mobile menu open", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile", "phones only");
  await page.goto("/");
  await settled(page);
  await page.locator("summary", { hasText: "Menu" }).click();
  await page.screenshot({ path: `evals/results/shots/mobile-menu-open.png` });
});
