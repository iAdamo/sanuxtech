import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end and accessibility checks against a production build.
 * Runs against whatever `pnpm build` produced. Drafts and the Lab are decided at
 * build time, so to cover them build with CONTENT_INCLUDE_DRAFTS=1 first.
 * CHROME_PATH lets you point at an installed Chrome instead of Playwright's download.
 */
const port = Number(process.env.PORT ?? 3100);
const executablePath = process.env.CHROME_PATH || undefined;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: `http://localhost:${port}`,
    trace: "retain-on-failure",
    launchOptions: executablePath ? { executablePath } : {},
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `pnpm start --port ${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
