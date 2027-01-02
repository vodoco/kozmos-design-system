import fs from "node:fs";
import { createServer } from "node:http";
import path from "node:path";
import { devices } from "playwright";
import {
  launchFixtureBrowser,
  settleLayout,
} from "../lib/built-react-fixture.mjs";
import { VUE_STORIES, coverageProblems } from "./coverage.mjs";
import { inPart, partOf, SPLIT_SUITES } from "./part.mjs";
import { installVueProbes } from "./in-page.mjs";

/**
 * What the Vue browser suites share: the built Vue Storybook's stories, held
 * to the register in ./coverage.mjs before anything is drawn, and a story
 * opened at a theme and a density with nothing from outside the Storybook.
 *
 * The Storybook is this checkout's build, served by the suite itself on a
 * port the system picks, so no suite reads whatever another worktree has
 * listening, and none needs a port of its own:
 *
 *   pnpm --filter @kozmos-ds/docs build-storybook:vue
 *   ADAPTIVE_BROWSER=chromium|firefox|webkit node scripts/check-vue-<suite>.mjs
 *
 * VUE_STORYBOOK_URL points a suite at a Storybook served elsewhere instead.
 *
 * ADAPTIVE_DEVICE=phone draws every story on a phone instead of a desktop:
 * Playwright's emulation of an iPhone in WebKit and of a Pixel in Chromium
 * (PHONES: its viewport, pixel ratio, mobile user agent, isMobile and
 * touch), so the suites read what a phone lays out. The interaction suite
 * presses by touch there, and checks its tap targets; the theme suite
 * checks the page does not scroll sideways. Firefox has no mobile emulation
 * in Playwright, so phone mode refuses it. ADAPTIVE_DEVICE unset, or
 * `desktop`, is the desktop every suite drew before.
 *
 *   ADAPTIVE_BROWSER=webkit|chromium ADAPTIVE_DEVICE=phone \
 *     node scripts/check-vue-<suite>.mjs
 *
 * VUE_PART=1/2 draws one part of the stories, as CI's shards do for the
 * interaction suite, on the desktop and on a phone. The register is held to
 * every story first, whatever the part. The other suites refuse it (part.mjs
 * says why).
 */
const BUILD = "apps/docs/storybook-internal/vue";

/**
 * The phone each engine emulates in phone mode, by its name in Playwright's
 * device list (playwright-core's lib/server/deviceDescriptorsSource.json,
 * at the Playwright the repo pins).
 */
const PHONES = { webkit: "iPhone 15", chromium: "Pixel 7", chrome: "Pixel 7" };

/**
 * The device the suites draw on: `null` for the desktop, or a phone's name
 * and Playwright's context options for it. A device that is not `phone` or
 * `desktop`, or a phone in an engine Playwright cannot make one of, exits
 * before any browser starts.
 */
export function device() {
  const asked = process.env.ADAPTIVE_DEVICE ?? "desktop";
  if (asked === "desktop") return null;
  if (asked !== "phone") {
    console.error(
      `Unsupported ADAPTIVE_DEVICE: ${asked} (the devices: desktop, phone)`,
    );
    process.exit(1);
  }
  const engine = process.env.ADAPTIVE_BROWSER ?? "chromium";
  if (engine === "firefox") {
    console.error(
      "ADAPTIVE_DEVICE=phone has no Firefox: Playwright emulates no mobile Firefox (it supports no isMobile there), so run phone mode with ADAPTIVE_BROWSER=webkit (an iPhone) or chromium (a Pixel)",
    );
    process.exit(1);
  }
  const name = PHONES[engine];
  if (!name || !devices[name]) {
    console.error(
      `ADAPTIVE_DEVICE=phone has no phone for ADAPTIVE_BROWSER=${engine}${name ? ` (Playwright has no "${name}")` : ""}`,
    );
    process.exit(1);
  }
  // The engine is ADAPTIVE_BROWSER's: the descriptor's own is not an option.
  const options = { ...devices[name] };
  delete options.defaultBrowserType;
  return { name, options };
}

/** The engine and, on a phone, the phone: what a suite's result names. */
export function drawnOn() {
  const browser = process.env.ADAPTIVE_BROWSER ?? "chromium";
  const phone = device();
  return phone ? `${browser}, ${phone.name}` : browser;
}

const TYPES = {
  ".css": "text/css",
  ".html": "text/html",
  ".js": "text/javascript",
  ".json": "application/json",
  ".map": "application/json",
  ".mjs": "text/javascript",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

/**
 * Serves a built Storybook on 127.0.0.1, at a port the system picks: Vue's,
 * or the one in `build`, which the docs package's `script` builds.
 */
export async function serveBuild(
  build = BUILD,
  script = "build-storybook:vue",
) {
  const root = path.resolve(build);
  if (!fs.existsSync(path.join(root, "index.json"))) {
    console.error(
      `No Storybook in ${build}: build it with pnpm --filter @kozmos-ds/docs ${script}`,
    );
    process.exit(1);
  }
  const server = createServer((request, response) => {
    let file = path.resolve(
      path.join(
        root,
        decodeURIComponent(new URL(request.url ?? "/", "http://x").pathname),
      ),
    );
    if (file !== root && !file.startsWith(root + path.sep)) {
      response.writeHead(403).end();
      return;
    }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory())
      file = path.join(file, "index.html");
    fs.readFile(file, (error, body) => {
      if (error) response.writeHead(404).end();
      else
        response
          .writeHead(200, {
            "content-type":
              TYPES[path.extname(file)] ?? "application/octet-stream",
          })
          .end(body);
    });
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  server.unref();
  return `http://127.0.0.1:${server.address().port}`;
}

/**
 * The stories a suite draws (`covered`; for the interaction suite, those
 * with an interaction, though it scans all of `ids` with axe). Exits before
 * any browser starts when the register and the build disagree: a story
 * nothing covers fails every suite.
 */
export async function storiesFor(suite) {
  device();
  let part;
  try {
    part = partOf(process.env.VUE_PART);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
  if (part && !SPLIT_SUITES.includes(suite)) {
    console.error(
      `VUE_PART is for ${SPLIT_SUITES.join(" and ")}: ${suite} also fails an allowance no story needs, so it reads every story`,
    );
    process.exit(1);
  }
  const base = process.env.VUE_STORYBOOK_URL ?? (await serveBuild());
  let index;
  try {
    const response = await fetch(`${base}/index.json`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    index = await response.json();
  } catch (error) {
    console.error(
      `No Vue Storybook at ${base} (${error.message}): build it with pnpm --filter @kozmos-ds/docs build-storybook:vue`,
    );
    process.exit(1);
  }
  const every = Object.values(index.entries)
    .filter((entry) => entry.type === "story")
    .map((entry) => entry.id);
  const problems = every.length
    ? coverageProblems(every)
    : ["the Vue Storybook indexes no stories"];
  if (problems.length) {
    for (const problem of problems) console.error(`FAIL coverage: ${problem}`);
    console.error(
      `Vue ${suite}: the register (scripts/vue/coverage.mjs) and the built Storybook disagree`,
    );
    process.exit(1);
  }
  const ids = inPart(every, part);
  const reasonFor = (id) =>
    suite === "interactions" && !VUE_STORIES[id].interaction
      ? VUE_STORIES[id].exempt.interactions
      : VUE_STORIES[id].exempt?.[suite];
  const covered = ids.filter((id) => !reasonFor(id));
  console.log(
    `Vue ${suite}: ${covered.length} of ${ids.length} stories${part ? `, part ${part.number} of ${part.count} of the ${every.length}` : ""}, from ${base}`,
  );
  if (!covered.length) {
    console.error(`FAIL Vue ${suite}: this run has no story to draw`);
    process.exit(1);
  }
  for (const id of ids.filter(reasonFor))
    console.log(
      suite === "interactions"
        ? `  no interaction, an axe scan only: ${id} (${reasonFor(id)})`
        : `  not drawn by this suite: ${id} (${reasonFor(id)})`,
    );
  return { base, ids, covered };
}

// One grey pixel for any image from outside the Storybook: the suites depend
// on no CDN. Whole, checksums and all: Firefox paints no other
// (in-page.test.mjs draws it in each engine).
export const outsideImage = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNoaGj4DwAFhAKAU5N0NgAAAABJRU5ErkJggg==",
  "base64",
);

/** A browser for the suite: ADAPTIVE_BROWSER's engine, as React's suites take it. */
export async function launch(options) {
  const phone = device();
  const browser = await launchFixtureBrowser(options);
  if (phone)
    console.log(
      `Device: ${phone.name} (${phone.options.viewport.width}×${phone.options.viewport.height} at ${phone.options.deviceScaleFactor}x, touch, mobile)`,
    );
  return browser;
}

/**
 * A page that refuses everything from outside the Storybook, records its
 * errors, and carries the in-page readings (./in-page.mjs).
 */
export async function newStoryPage(browser, base, contextOptions = {}) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
    ...device()?.options,
    ...contextOptions,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/*", (route) => {
    const request = route.request();
    if (request.url().startsWith(base)) return route.continue();
    if (request.resourceType() === "image")
      return route.fulfill({ contentType: "image/png", body: outsideImage });
    return route.abort();
  });
  await page.addInitScript(installVueProbes);
  return { context, page, errors };
}

/**
 * Opens a story at the toolbar's theme and density (the Vue Storybook's
 * decorator gives every story a provider with both), and waits until it
 * has drawn: Storybook shows it, the fonts are in, every finite animation
 * has finished, and the React parts the bridge mounts have rendered (their
 * roots render after Vue's, so the DOM is read until it stops changing).
 */
export async function openStory(
  page,
  base,
  id,
  { theme = "light", density = "touch" } = {},
) {
  await page.goto(
    `${base}/iframe.html?id=${id}&viewMode=story&globals=theme:${theme};density:${density}`,
  );
  const shown = await page.waitForFunction(() => {
    const state = document.body.classList;
    if (state.contains("sb-show-errordisplay")) return "the error display";
    if (state.contains("sb-show-nopreview")) return "no preview";
    return state.contains("sb-show-main") &&
      !state.contains("sb-show-preparing-story")
      ? "the story"
      : false;
  });
  const what = await shown.jsonValue();
  if (what !== "the story")
    throw new Error(`${id} did not render: Storybook showed ${what}`);
  await page.waitForFunction(
    () =>
      new Promise((resolve) => {
        const read = () =>
          document.querySelector("#storybook-root")?.innerHTML.length +
          [...document.querySelectorAll("[data-kozmos-portal]")]
            .map((portal) => portal.innerHTML.length)
            .join();
        let last = read();
        let still = 0;
        const tick = () => {
          const now = read();
          still = now === last ? still + 1 : 0;
          last = now;
          if (still >= 3) resolve(true);
          else setTimeout(tick, 50);
        };
        setTimeout(tick, 50);
      }),
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    );
  });
  await settleLayout(page);
}

/** The density tokens' values, touch and compact, as the token build wrote them. */
export function densityTokens() {
  const css = fs.readFileSync(
    "packages/tokens/dist/css/variables-density.css",
    "utf8",
  );
  const blocks = {};
  for (const [, selector, body] of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const density = /compact/.test(selector) ? "compact" : "touch";
    blocks[density] = Object.fromEntries(
      [...body.matchAll(/(--density-[\w-]+):\s*([^;]+);/g)].map(([, n, v]) => [
        n,
        v.trim(),
      ]),
    );
  }
  return blocks;
}

/** Prints the result: every failure, or the stories it covered by name. */
export function finish(suite, covered, failures) {
  const browser = drawnOn();
  if (failures.length) {
    for (const failure of failures) console.error(`FAIL ${failure}`);
    console.error(
      `Vue ${suite} (${browser}): ${failures.length} failure(s) over ${covered.length} stories`,
    );
    process.exit(1);
  }
  console.log(
    `Vue ${suite} (${browser}) passed over ${covered.length} stories: ${covered.join(", ")}`,
  );
  process.exit(0);
}
