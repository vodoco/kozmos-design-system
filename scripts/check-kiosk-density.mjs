/**
 * A kiosk draws every part alike: its touch sizes, all as much larger
 * (decision 279). The first story of every Core and SDK part is loaded twice,
 * at touch in a window and at the kiosk density in a window as much larger,
 * and every element of the second must be that much larger than the first's
 * and stand that much further in. A length the zoom does not reach (the
 * window's own units, a popper's measure, a place a script writes) is what
 * this finds.
 *
 * It measures at twice the size, not at the kiosk's own 1.8: a browser draws
 * an edge in whole pixels, so a 1 px edge is drawn 1 px wide at 1.8 and a
 * list of thirty rows ends 24 px early, which is nothing to find. At twice it
 * is two. Scripts go on reading 1.8, which puts a popup's gap of 4 less than
 * half a pixel off. Scrollbars are hidden, being the system's size at any
 * zoom, and the font is one without sizes of its own drawing.
 *
 * APART names the parts that are not alike and says why. A part that became
 * alike fails until it is taken out. A control takes the zoom away from one
 * story and expects it to fail, or a pass would prove nothing.
 *
 * CI runs it in Chromium and Firefox. The WebKit that Playwright has for Linux
 * zooms as Safari did before 26.4, which leaves a rem as it was: run it in
 * WebKit on a Mac.
 *
 *   pnpm --filter @kozmos-ds/docs build-storybook
 *   STORYBOOK_URL=http://127.0.0.1:<port> node scripts/check-kiosk-density.mjs
 */
import assert from "node:assert/strict";
import { launchFixtureBrowser } from "./lib/built-react-fixture.mjs";

const TIMES = 2;
const WINDOW = { width: 1000, height: 700 };
/** How far off an element may be, in the part's own pixels. */
const SLACK = 1.2;
/** WebKit draws a line of text in whole pixels: 22.5 is 22 at touch, 22.5 at
 * twice. In a list of several lines that adds up. */
const SLACK_IN_WEBKIT = { Itinerary: 3.2 };
const CONTROL = "components-button--default";
/** The parts a kiosk does not draw as touch does, by name. */
const APART = {
  Container: "its widths follow the window's own, as its breakpoints do",
  PageHeader:
    "it stands in a row from a window's width, as its breakpoint does",
  AdaptiveMapShell: "a kiosk's shell is laid out as a kiosk's",
};

const webkit = process.env.ADAPTIVE_BROWSER === "webkit";
const base = process.env.STORYBOOK_URL ?? "http://127.0.0.1:6006";
const response = await fetch(`${base}/index.json`);
assert(response.ok, `Storybook index is unavailable at ${base}`);
const partOf = (title) => title.split("/").at(-1);
const firsts = new Map();
for (const entry of Object.values((await response.json()).entries))
  if (
    entry.type === "story" &&
    /^(Core|SDK)\//.test(entry.title) &&
    !entry.tags?.includes("no-visual") &&
    !firsts.has(partOf(entry.title))
  )
    firsts.set(partOf(entry.title), entry.id);
const only = process.env.KIOSK_ONLY && new RegExp(process.env.KIOSK_ONLY);
const stories = [...firsts].filter(([, id]) => !only || only.test(id));
assert(stories.length > 0, "no stories found");

const still = `*, *::before, *::after {
  animation: none !important;
  transition: none !important;
  caret-color: transparent !important;
}
[data-kozmos-root], [data-kozmos-root] * {
  font-family: Arial, sans-serif !important;
  scrollbar-width: none !important;
}`;
// The rules of owned-kiosk.css, at twice the size.
const twice = `
[data-kozmos-density="kiosk"]:not([data-kozmos-portal]) {
  --kozmos-zoom: ${TIMES} !important;
  zoom: ${TIMES} !important;
}
[data-kozmos-density="kiosk"]:not([data-kozmos-portal])
  [data-kozmos-density="kiosk"]:not([data-kozmos-portal]) {
  zoom: 1 !important;
}`;
const grey = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mN4+P/ffwAJhgPdJDWOdgAAAABJRU5ErkJggg==",
  "base64",
);

async function boxes(page, id, density) {
  await page.goto(
    `${base}/iframe.html?id=${id}&viewMode=story&globals=theme:light;density:${density};a11y.manual:!true`,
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
  assert.equal(await shown.jsonValue(), "the story", `${id} did not render`);
  await page.waitForLoadState("networkidle");
  return page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all(
      [...document.images].map((image) =>
        image.decode().catch(() => undefined),
      ),
    );
    const read = () =>
      [...document.querySelectorAll("[data-kozmos-root] *")]
        .filter(
          (element) =>
            !element.closest("svg *") &&
            !["BR", "OPTION", "SCRIPT", "STYLE"].includes(element.tagName),
        )
        .map((element) => {
          const box = element.getBoundingClientRect();
          const name =
            [...element.classList].find((each) => each.startsWith("kozmos-")) ??
            element.getAttribute("role") ??
            element.getAttribute("class")?.slice(0, 60);
          return {
            label: `${element.tagName.toLowerCase()}${name ? ` (${name})` : ""}`,
            rect: [box.x, box.y, box.width, box.height],
          };
        });
    // A part that lays itself out in steps has come to rest when two reads,
    // a tenth of a second apart, say the same.
    let last = "";
    for (let tries = 0; tries < 30; tries += 1) {
      await new Promise((resolve) => setTimeout(resolve, 100));
      const now = JSON.stringify(read());
      if (now === last) break;
      last = now;
    }
    return read();
  });
}

const browser = await launchFixtureBrowser();
const open = async (times, css) => {
  const context = await browser.newContext({
    viewport: { width: WINDOW.width * times, height: WINDOW.height * times },
    reducedMotion: "reduce",
  });
  await context.addInitScript((text) => {
    const install = () => {
      if (!document.documentElement) return false;
      const style = document.createElement("style");
      style.textContent = text;
      document.documentElement.append(style);
      return true;
    };
    if (install()) return;
    const observer = new MutationObserver(() => {
      if (install()) observer.disconnect();
    });
    observer.observe(document, { childList: true });
  }, css);
  // Nothing from outside this Storybook: it could load in one and not the other.
  await context.route("**/*", (route) => {
    const request = route.request();
    if (request.url().startsWith(base)) return route.continue();
    if (request.resourceType() === "image")
      return route.fulfill({ contentType: "image/png", body: grey });
    return route.abort();
  });
  return context.newPage();
};

/** What is not `TIMES` as large in the kiosk's window, said in a line each. */
async function unlike(touchPage, kioskPage, id, slack = SLACK) {
  const [touch, kiosk] = await Promise.all([
    boxes(touchPage, id, "touch"),
    boxes(kioskPage, id, "kiosk"),
  ]);
  if (touch.length === 0) return ["it draws nothing"];
  if (touch.length !== kiosk.length)
    return [`${touch.length} elements at touch, ${kiosk.length} on a kiosk`];
  return touch.flatMap(({ label, rect }, index) => {
    const own = kiosk[index].rect.map((length) => length / TIMES);
    return own.some((length, axis) => Math.abs(length - rect[axis]) > slack)
      ? [
          `${label} [x, y, w, h] ${JSON.stringify(rect.map(Math.round))} at touch, ${JSON.stringify(own.map(Math.round))} on a kiosk`,
        ]
      : [];
  });
}

const failures = [];
const queue = [...stories];
let alike = 0;
try {
  const probe = await open(1, "");
  await probe.setContent(
    '<!doctype html><p style="zoom:2;height:1rem;margin:0"></p>',
  );
  assert.equal(
    await probe.evaluate(
      () => document.querySelector("p").getBoundingClientRect().height,
    ),
    32,
    "this browser zooms as Safari did before 26.4 and leaves a rem as it was: it is not a kiosk's, so there is nothing to check in it",
  );
  await probe.close();
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      const touchPage = await open(1, still);
      const kioskPage = await open(TIMES, still + twice);
      for (let next = queue.shift(); next; next = queue.shift()) {
        const [part, id] = next;
        const found = await unlike(
          touchPage,
          kioskPage,
          id,
          webkit ? SLACK_IN_WEBKIT[part] : undefined,
        );
        if (APART[part]) {
          if (!found.length)
            failures.push(
              `${id}: a kiosk draws it as touch does; take ${part} out of APART`,
            );
        } else if (found.length)
          failures.push(
            `${id}: ${found.length} element(s) not a kiosk's size, first ${found.slice(0, 2).join("; ")}`,
          );
        else alike += 1;
      }
    }),
  );
  // The control: with nothing enlarged, a button is not a kiosk's.
  const plain = await unlike(
    await open(1, still),
    await open(
      TIMES,
      `${still}[data-kozmos-density="kiosk"] { zoom: 1 !important; }`,
    ),
    CONTROL,
  );
  if (!plain.length)
    failures.push(`the control, ${CONTROL} with no zoom, passed`);
} finally {
  await browser.close();
}
for (const part of Object.keys(APART))
  if (!only && !firsts.has(part))
    failures.push(`APART names ${part}, which has no story`);

if (failures.length) {
  console.error(
    `FAIL kiosk density: ${failures.length} problem(s)\n- ${failures.sort().join("\n- ")}`,
  );
  process.exit(1);
}
console.log(
  `PASS kiosk density: the first story of ${alike} parts is ${TIMES} times touch's all over in a window ${TIMES} times as large; ${Object.keys(APART).length} parts are laid out otherwise (${Object.keys(APART).join(", ")}); the control with no zoom failed as it should`,
);
