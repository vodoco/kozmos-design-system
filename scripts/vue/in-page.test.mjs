/**
 * What the Vue suites count as drawn (scripts/vue/in-page.mjs, drawn()), in
 * ADAPTIVE_BROWSER's engine, as CI's shards run them.
 *
 * Visually hidden text draws nothing. Reka's toast puts a hidden
 * "Notification …" status line in the page for a second after a toast
 * opens; on 6 Dec 2026 main's WebKit themes shard read its colour inside
 * that second and failed vue-core-feedback-toast--tones five times ("paints
 * rgb(0, 0, 0) light and nothing dark"), where the pull request's run had
 * missed the second and passed. The visual suite has skipped such text since
 * 17 Oct (tests/visual/capture.ts); drawn() now does too.
 *
 *   ADAPTIVE_BROWSER=chromium|firefox|webkit node --test scripts/vue/in-page.test.mjs
 */
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { launchFixtureBrowser } from "../lib/built-react-fixture.mjs";
import { installVueProbes } from "./in-page.mjs";

let browser;
let page;

before(async () => {
  browser = await launchFixtureBrowser();
  page = await browser.newPage();
  await page.setContent(
    `<!doctype html><html><body>
      <p id="seen">A toast</p>
      <span id="sr-only" style="position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0">Notification A toast</span>
      <div id="clip-path" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"><span id="inside">Notification</span></div>
    </body></html>`,
  );
  // The suites install the probes before the page's code (addInitScript);
  // set content runs no init script, so they are installed here, as written.
  await page.evaluate(installVueProbes);
});

after(async () => {
  await browser?.close();
});

const drawnIds = () =>
  page.evaluate(() =>
    window.__kozmosVue
      .drawn()
      .map((element) => element.id)
      .filter(Boolean),
  );

test("visible text is drawn", async () => {
  assert.ok((await drawnIds()).includes("seen"));
});

test("sr-only text (clip: rect(0 0 0 0)) is not drawn", async () => {
  assert.ok(!(await drawnIds()).includes("sr-only"));
});

test("text inside a clip-path: inset(50%) box is not drawn", async () => {
  const ids = await drawnIds();
  assert.ok(!ids.includes("clip-path") && !ids.includes("inside"));
});
