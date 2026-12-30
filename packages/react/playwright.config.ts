import { defineConfig, devices } from "@playwright/experimental-ct-react";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: "html",
  use: {
    trace: "on-first-retry",
    ctPort: 3101,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "webkit",
      use: { ...devices["Desktop Safari"] },
    },
    {
      // Firefox decides whether a press on a target presses its control
      // (GAP-523): Chromium's touch adjustment snaps a near press onto a
      // control, and WebKit has no :open to see a list open. It runs the
      // tap-target tests, which ask it, and the empty date's, whose words each
      // engine draws itself; the other specs were written for Chromium and
      // WebKit.
      name: "firefox",
      testMatch: ["TapTargets.spec.tsx", "EmptyTemporal.spec.tsx"],
      use: { ...devices["Desktop Firefox"] },
    },
  ],
});
