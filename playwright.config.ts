import { defineConfig, devices } from "@playwright/test";
import { testDatabaseUrl } from "./tests/helpers/test-db";

// A separate port keeps E2E runs away from the demo server on :3000.
const port = Number(process.env.E2E_PORT ?? 3100);
// Uses the installed Google Chrome, so no browser download is needed.
// On a machine without Chrome: `npx playwright install chromium`, then run with PW_CHANNEL=chromium.
const channel = process.env.PW_CHANNEL ?? "chrome";

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${port}`,
    timezoneId: "Asia/Kolkata",
    locale: "en-IN",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"], channel } }],
  webServer: {
    command: `npx tsx tests/helpers/prepare-e2e.ts && npm run dev -- --port ${port}`,
    env: { DATABASE_URL: testDatabaseUrl("e2e") },
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
