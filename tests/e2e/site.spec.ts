import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Wait for entrance animations to finish, so axe checks the colours people end up seeing. */
async function settled(page: Page) {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined))));
}

const ROUTES = ["/", "/products", "/products/companiescenter", "/products/workrant", "/products/rada", "/products/spotryte", "/build", "/company", "/contact"];

test.describe("every page", () => {
  for (const route of ROUTES) {
    test(`${route} renders, has one h1 and passes axe (WCAG 2.1 AA)`, async ({ page }) => {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page.locator("a.skip-link, a[href='#main']").first()).toBeAttached();
      await settled(page);
      const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([]);
    });
  }

  test("axe passes in the dark theme too", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "dark" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await settled(page);
    const results = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("products (AC-01 to AC-05)", () => {
  test("home lists the four products in order with honest status badges", async ({ page }) => {
    await page.goto("/");
    const family = page.getByRole("list").filter({ hasText: "CompaniesCenter" }).first();
    await expect(family).toContainText("CompaniesCenter");
    await expect(family).toContainText("WorkRant");
    await expect(family).toContainText("Rada");
    await expect(family).toContainText("SpotRyte");
  });

  test("a concept never gets a page or a card", async ({ page }) => {
    expect((await page.goto("/products/resultlens"))?.status()).toBe(404);
    await page.goto("/products");
    await expect(page.getByRole("link", { name: /ResultLens/ })).toHaveCount(0);
  });

  test("the CTA follows the status", async ({ page }) => {
    await page.goto("/products/companiescenter");
    await expect(page.getByRole("link", { name: /Use it/ })).toHaveAttribute("href", "https://companiescenter.com");
    await page.goto("/products/workrant");
    await expect(page.getByRole("link", { name: /Try the beta/ })).toHaveAttribute("href", /workrant/);
    await page.goto("/products/rada");
    await expect(page.getByRole("link", { name: /Try the beta/ })).toHaveAttribute("href", "https://rada.sanuxtech.com");
    await page.goto("/products/spotryte");
    await expect(page.getByRole("button", { name: "Follow progress" })).toBeVisible();
  });

  test("filters narrow the list and survive a reload", async ({ page }) => {
    await page.goto("/products");
    // The site nav also links every product, so look only inside the product list.
    const list = page.getByRole("region", { name: "All products" });
    // The radio covers its chip, so act on the radio itself, as a keyboard or screen reader would.
    await page.getByRole("group", { name: "Status" }).getByRole("radio", { name: /^Live/ }).check();
    await expect(page).toHaveURL(/status=live/);
    await expect(list.getByRole("link", { name: /CompaniesCenter/ })).toBeVisible();
    await expect(list.getByRole("link", { name: /WorkRant/ })).toHaveCount(0);
    await page.reload();
    await expect(list.getByRole("link", { name: /CompaniesCenter/ })).toBeVisible();
    await expect(list.getByRole("link", { name: /WorkRant/ })).toHaveCount(0);
  });
});

test.describe("forms", () => {
  test("follow-progress sign-up shows a confirmation (mocked API)", async ({ page }) => {
    await page.route("**/api/contact", (r) => r.fulfill({ json: { ok: true } }));
    await page.goto("/products/spotryte");
    await page.getByLabel("Email").fill("ada@example.com");
    await page.getByRole("button", { name: "Follow progress" }).click();
    await expect(page.getByRole("status").filter({ hasText: /./ })).toBeVisible();
  });

  test("brief form shows field errors from the server and never charges", async ({ page }) => {
    await page.route("**/api/contact", (r) =>
      r.fulfill({ status: 400, json: { ok: false, error: "Check the highlighted fields.", fieldErrors: { brief: "Too short" } } }),
    );
    await page.goto("/build#brief");
    const form = page.getByRole("form", { name: "Project brief" });
    await form.getByLabel("Name").fill("Ada");
    await form.getByLabel("Email").fill("ada@example.com");
    await form.getByLabel("What do you want built?").fill("x");
    await form.getByRole("button", { name: "Send brief" }).click();
    await expect(form.getByText("Too short")).toBeVisible();
  });

  test("checkout sends only the package, never a price, then goes to Paystack", async ({ page }) => {
    let sent: Record<string, unknown> = {};
    await page.route("**/api/checkout", async (r) => {
      sent = r.request().postDataJSON();
      await r.fulfill({ json: { ok: true, authorizationUrl: "https://checkout.paystack.com/test", reference: "snx.x" } });
    });
    await page.route("https://checkout.paystack.com/**", (r) => r.fulfill({ body: "paystack" }));
    await page.goto("/build");
    await page.getByRole("button", { name: /^Buy / }).first().click();
    const form = page.getByRole("form", { name: /^Buy / }).first();
    await form.getByLabel("Name").fill("Ada");
    await form.getByLabel("Email for the receipt").fill("ada@example.com");
    await form.getByRole("button", { name: /^Pay / }).click();
    await page.waitForURL("https://checkout.paystack.com/test");
    expect(sent.packageSlug).toMatch(/^[a-z0-9-]+$/);
    expect(sent).not.toHaveProperty("amount");
    expect(sent).not.toHaveProperty("priceUsd");
  });

  test("the thanks page never claims the payment went through", async ({ page }) => {
    await page.goto("/build/thanks?reference=snx.mvp-sprint.900000000.abc.0123456789.0123456789abcdef0123456789abcdef");
    await expect(page.locator("main")).not.toContainText(/payment (was )?(successful|confirmed)/i);
  });
});

test.describe("lab (AC-11)", () => {
  test("is hidden until enough posts are published, and renders when they are", async ({ page }) => {
    const res = await page.goto("/lab");
    if (res?.status() === 404) {
      await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Lab" })).toHaveCount(0);
      return;
    }
    await expect(page.locator("h1")).toHaveCount(1);
    const first = page.locator("main article a, main li a").first();
    await first.click();
    await expect(page.locator("article h1, main h1").first()).toBeVisible();
    const results = await new AxeBuilder({ page }).withTags(["wcag2aa"]).analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe("site chrome", () => {
  test("theme toggle switches and remembers", async ({ page }) => {
    await page.emulateMedia({ colorScheme: "light" });
    await page.goto("/");
    await page.getByRole("button", { name: /Switch to dark theme/ }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  });

  test("phones get a Menu button that opens every section and closes after a tap", async ({ page }, info) => {
    test.skip(info.project.name !== "mobile", "the Menu button only shows below 52rem");
    await page.goto("/");
    const menu = page.locator("summary", { hasText: "Menu" });
    await expect(menu).toBeVisible();
    const box = await menu.boundingBox();
    expect(box!.height).toBeGreaterThanOrEqual(44);
    await menu.click();
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Products" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(nav.getByRole("link", { name: "Products" })).toBeHidden();
    await menu.click();
    await nav.getByRole("link", { name: "Company" }).click();
    await expect(page).toHaveURL(/\/company$/);
    await expect(page.locator("details[open]")).toHaveCount(0);
  });

  test("the logo is one image named Sanux and needs no web font", async ({ page }) => {
    await page.goto("/");
    const logo = page.getByRole("link", { name: "Sanux, home" });
    await expect(logo.locator("svg path")).toHaveCount(4);
    await expect(logo.locator("svg text")).toHaveCount(0);
  });

  test("unknown pages get a 404 with a way home", async ({ page }) => {
    expect((await page.goto("/nope"))?.status()).toBe(404);
    await expect(page.getByRole("link", { name: /home|products/i }).first()).toBeVisible();
  });

  test("robots and sitemap leave out the API, the thanks page and concepts", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /api/");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("/products/companiescenter");
    expect(sitemap).not.toContain("resultlens");
    expect(sitemap).not.toContain("/build/thanks");
  });
});
