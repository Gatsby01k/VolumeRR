import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  timeout: 45000,
  use: {
    baseURL: process.env.E2E_URL || "http://127.0.0.1:3000",
    // The home page draws all the time, so a trace of it is slow: only on demand.
    trace: process.env.E2E_TRACE ? "retain-on-failure" : "off",
    screenshot: "only-on-failure",
    browserName: "chromium",
    // E2E_CHANNEL=chrome runs in the installed browser.
    channel: process.env.E2E_CHANNEL,
    // On a Mac the graphics card draws the home page, not the processor.
    launchOptions: {
      args:
        process.platform === "darwin"
          ? ["--use-angle=metal", "--enable-gpu"]
          : [],
    },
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
