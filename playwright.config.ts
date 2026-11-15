import { defineConfig, devices } from "@playwright/test";

// Loopback only: the test server must not be reachable from other machines.
const HOST = "127.0.0.1";
const PORT = 3100;

/**
 * E2E runs against the production build (`npm run build` first).
 * Two projects: with JavaScript, and with JavaScript disabled â€” core content
 * must be readable without JS (M1 criterion 11).
 */
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  // The 3D world renders with software WebGL in headless runs; more parallel browsers starve each other.
  workers: 2,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://${HOST}:${PORT}` },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-no-js", use: { ...devices["Desktop Chrome"], javaScriptEnabled: false } },
  ],
  webServer: {
    command: `npx next start -H ${HOST} --port ${PORT}`,
    url: `http://${HOST}:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
