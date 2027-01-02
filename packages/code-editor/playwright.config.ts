import { defineConfig, devices } from "@playwright/test";

const engines = {
  chromium: devices["Desktop Chrome"],
  firefox: devices["Desktop Firefox"],
  webkit: devices["Desktop Safari"],
};
const names = Object.keys(engines) as (keyof typeof engines)[];
/** One engine, as the repository's other browser checks are asked for one; or all three. */
const asked = names.filter((name) => name === process.env.ADAPTIVE_BROWSER);
// Each engine has its own port, so three runs can stand side by side.
const port = Number(
  process.env.CODE_EDITOR_PORT ??
    3131 + (asked.length ? names.indexOf(asked[0]) : 3),
);

/** The drawn editor in the three engines, on the page in `e2e/page`. */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: "list",
  use: { baseURL: `http://localhost:${port}`, trace: "on-first-retry" },
  webServer: {
    command: `vite e2e/page --port ${port} --strictPort --mode test-${port}`,
    url: `http://localhost:${port}`,
    reuseExistingServer: false,
  },
  projects: (asked.length ? asked : names).map((name) => ({
    name,
    use: { ...engines[name] },
  })),
});
