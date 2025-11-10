import { defineConfig, devices } from "@playwright/test";

/**
 * PocketBase Configuration
 *
 * By default, uses the test database (port 8091) for E2E tests.
 * To run smoke tests against the dev database (port 8090), set PB_MODE=dev:
 *
 *   PB_MODE=dev npx playwright test --project=smoke
 *
 * Note: The VITE_PB_URL environment variable is set when starting the dev server
 * to ensure the frontend connects to the correct PocketBase instance.
 */
const PB_MODE = process.env.PB_MODE || "test";
const PB_PORT = PB_MODE === "test" ? "8091" : "8090";
const PB_URL = `http://127.0.0.1:${PB_PORT}`;
const PB_COMMAND = PB_MODE === "test" ? "bun run pb:test" : "bun run pb";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    baseURL: "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [
    // E2E tests using test database (default)
    // Run with: bunx playwright test
    {
      name: "e2e",
      use: { ...devices["Desktop Chrome"] },
    },
    // Smoke tests using dev database
    // Run with: PB_MODE=dev bunxx playwright test --project=smoke
    {
      name: "smoke",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: PB_COMMAND,
      url: PB_URL,
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `VITE_PB_URL=${PB_URL} bun run dev`,
      url: "http://localhost:3000",
      reuseExistingServer: !process.env.CI,
    },
  ],
});
