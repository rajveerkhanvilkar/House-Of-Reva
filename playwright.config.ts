import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL || "http://127.0.0.1:3199";
const useExternalServer = process.env.E2E_EXTERNAL_SERVER === "1";

export default defineConfig({
  testDir: "./tests/e2e",
  reporter: [["list"]],
  fullyParallel: false,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  ...(useExternalServer
    ? {}
    : {
        webServer: {
          command: "node node_modules/next/dist/bin/next start -H 127.0.0.1 -p 3199",
          url: baseURL,
          reuseExistingServer: true,
          timeout: 60_000,
        },
      }),
  projects: [
    {
      name: "chrome-desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
    {
      name: "chrome-mobile-touch",
      use: { ...devices["Pixel 7"], channel: "chrome", hasTouch: true },
    },
  ],
});
