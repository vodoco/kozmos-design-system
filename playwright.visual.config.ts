import path from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Kozmos's own visual review: every story, in both themes, compared with a
// baseline committed beside the code that draws it. It replaces Chromatic,
// which stopped comparing when its free quota ran out (#60 onwards).
// docs/visual-review.md says how to read a difference and how to accept one.
//
// Run it inside the Playwright image (`pnpm test:visual`), never on a bare
// Mac: the baselines are drawn by that image's Chromium and fonts, which is
// what CI uses, and a Mac draws text differently.

const port = Number(process.env.VISUAL_PORT ?? 6199);
// The Vue Storybook (apps/docs/storybook-internal/vue), on a port of its own.
const vuePort = Number(process.env.VISUAL_VUE_PORT ?? 6198);

export default defineConfig({
  testDir: "./tests/visual",
  testMatch: "*.visual.ts",
  // One baseline per story and theme, shared by CI and a local run in the
  // image: no platform suffix, because only one platform ever draws them.
  snapshotPathTemplate: "{testDir}/baselines/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A difference is an answer, not bad luck. A story that draws differently
  // twice in a row is a bug in the story or the suite, to be fixed.
  retries: 0,
  // Four, as CI runs, on a Mac too: Playwright's default there is half the
  // cores, 12 on a 24-core Mac, and twelve emulated amd64 Chromiums fill
  // Docker Desktop's default memory (5.8 GiB measured 8 Dec 2026, 93.6%), so
  // stories that draw in 4 seconds took 45 to 110 and 459 timed out at 60.
  // `--workers=<n>` after the script still overrides it.
  workers: 4,
  timeout: 60_000,
  reporter: [
    ["list"],
    ["html", { open: "never", outputFolder: "visual-report" }],
    ["json", { outputFile: "visual-report/results.json" }],
  ],
  outputDir: "visual-results",
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      caret: "hide",
      scale: "css",
      // Colours to within rounding. Playwright's default tolerance (0.2 in
      // pixelmatch's YIQ space, a delta of 1,409) passed the Skeleton's move
      // from background/100 to /200 (#E3E4E8 to #C7CAD1, a delta of 351) as
      // unchanged: a whole token step, the change a design system most needs
      // to see. Exact (0) failed on noise instead: the image redraws a few
      // anti-aliased edge pixels one unit off in one channel from run to run
      // (an OTP field's border, measured), a delta under 1. 0.02 allows a
      // delta of 14: rounding passes, a token step fails 25 times over.
      threshold: 0.02,
    },
  },
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${port}`,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    locale: "en-GB",
    timezoneId: "UTC",
    contextOptions: {
      // Components that move rest under this preference (GAP-50), so what
      // is drawn is their still state. A context option: Playwright has no
      // `use.reducedMotion`, and the one this file once set was ignored.
      reducedMotion: "reduce",
    },
    launchOptions: {
      // The review's own font (tests/visual/fonts): the image's system face
      // has no bold, so a lost weight drew the same as a kept one.
      env: {
        ...process.env,
        FONTCONFIG_FILE: path.join(__dirname, "tests/visual/fonts/fonts.conf"),
      },
    },
  },
  // React's Storybook, and Vue's (Vue 3 Phase 0, P0.5): the same capture
  // (tests/visual/capture.ts), each project reading its own build from its
  // own server. Both draw into tests/visual/baselines; Vue's story ids start
  // `vue-`, so no name is shared.
  projects: [
    {
      name: "chromium",
      testMatch: [
        "stories.visual.ts",
        "stillness.visual.ts",
        "environment.visual.ts",
      ],
    },
    {
      name: "vue",
      testMatch: "vue-stories.visual.ts",
      use: { baseURL: `http://127.0.0.1:${vuePort}` },
    },
  ],
  // This suite's own servers for this checkout's static Storybooks, on ports
  // of their own: never whatever another worktree has listening on 6006.
  webServer: [
    {
      command: `node scripts/visual/serve-storybook.mjs ${port}`,
      url: `http://127.0.0.1:${port}/index.json`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: `node scripts/visual/serve-storybook.mjs ${vuePort} apps/docs/storybook-internal/vue`,
      url: `http://127.0.0.1:${vuePort}/index.json`,
      reuseExistingServer: false,
      timeout: 30_000,
    },
  ],
});
