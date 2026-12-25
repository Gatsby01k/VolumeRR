import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  timeout: 30000,
  use: {
    baseURL: process.env.E2E_URL || "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    browserName: "chromium",
    // E2E_CHANNEL=chrome runs in the installed browser.
    channel: process.env.E2E_CHANNEL,
    viewport: { width: 1440, height: 1000 },
  },
  reporter: [["list"], ["html", { open: "never" }]],
  webServer: process.env.E2E_URL
    ? undefined
    : {
        command: "npm run dev",
        url: "http://127.0.0.1:3000",
        reuseExistingServer: true,
        timeout: 60000,
      },
});
