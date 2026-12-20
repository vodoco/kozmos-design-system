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
      // Firefox decides whether a press on a ColorPicker target presses its
      // control (GAP-523): Chromium's touch adjustment snaps a near press
      // onto a control, and WebKit has no :open to see a list open. Its
      // ColorPicker tests only: the other parts' were measured in Chromium
      // and WebKit, and Firefox reads their step-by-step reach a pixel short.
      name: "firefox",
      testMatch: ["TapTargets.spec.tsx"],
      grep: /ColorPicker/,
      use: { ...devices["Desktop Firefox"] },
    },
  ],
});
