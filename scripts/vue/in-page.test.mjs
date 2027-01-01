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
import { outsideImage } from "./stories.mjs";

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

/**
 * A page a phone's height, a link at its foot and one past it, each 17 tall
 * with a 44 target of its own under it, one 17 tall with none, and one with
 * none that shares a name.
 */
async function footerLinks() {
  const page = await browser.newPage({ viewport: { width: 390, height: 600 } });
  await page.setContent(
    `<!doctype html><html><body style="margin:0">
      <style>
        a { position: absolute; left: 100px; height: 17px; width: 100px; display: block }
        .target::after { content: ""; position: absolute; inset: -13.5px 0 }
      </style>
      <a id="foot" class="target" href="#a" style="top:590px">At the foot</a>
      <a id="past" class="target" href="#b" style="top:900px">Past it</a>
      <a id="small" href="#c" style="top:1000px">No target</a>
      <a id="shown" class="target" href="#d" style="top:100px">In view</a>
      <a id="again" href="#e" style="top:1200px">Past it</a>
      <div style="height:1500px"></div>
    </body></html>`,
  );
  await page.evaluate(installVueProbes);
  return page;
}

test("a tap target the viewport cuts says so, and is read whole in view", async () => {
  const page = await footerLinks();
  try {
    const { first, again } = await page.evaluate(() => {
      const { tapTargets, tapTargetsInView } = window.__kozmosVue;
      const short = ({ element, height, cut }) => ({
        element: element.match(/"(.*)"/)[1],
        height: Math.round(height),
        cut,
      });
      const first = tapTargets();
      const names = first.filter(({ cut }) => cut).map((t) => t.element);
      return {
        first: first
          .map(short)
          .filter(
            ({ element }, at, all) =>
              all.findIndex((other) => other.element === element) === at,
          ),
        again: tapTargetsInView(names).map(short),
      };
    });
    const by = (all) =>
      Object.fromEntries(all.map(({ element, ...rest }) => [element, rest]));
    assert.equal(by(first)["In view"].cut, false);
    for (const name of ["At the foot", "Past it", "No target"]) {
      assert.equal(by(first)[name].cut, true, `${name} is cut`);
      assert(by(first)[name].height < 43, `${name} reads short`);
    }
    // Each name once: the first control of it, which is the one the suite read.
    assert.deepEqual(again.map(({ element }) => element).sort(), [
      "At the foot",
      "No target",
      "Past it",
    ]);
    assert(by(again)["At the foot"].height >= 43);
    assert(by(again)["Past it"].height >= 43);
    // One that has no target is still found small (read a pixel at a time).
    assert(by(again)["No target"].height < 22);
  } finally {
    await page.close();
  }
});

// RouteLocationField's Clear search, at the top of a phone's page: its target
// goes 12 over it and 4 under (decision 321), and only 8 of the 12 are on the
// screen. No scroll brings the rest, so the page makes room over it.
// Its words are one short line: CI draws them in DejaVu Sans, and wrapped they
// hang out of the button, where a press hits it too.
test("a tap target the page's own top cuts is read whole, with room over it", async () => {
  const page = await browser.newPage({ viewport: { width: 390, height: 600 } });
  try {
    await page.setContent(
      `<!doctype html><html><body style="margin:0;padding:8px">
        <style>
          div { display: flex; gap: 8px }
          button { position: relative; width: 100px; height: 28px; border: 0; padding: 0; font: 12px/16px sans-serif; white-space: nowrap }
          .target::after { content: ""; position: absolute; inset: -12px 0 -4px }
        </style>
        <div>
          <button class="target">Clear search</button>
          <button>No target</button>
        </div>
      </body></html>`,
    );
    await page.evaluate(installVueProbes);
    const { first, again, body } = await page.evaluate(() => {
      const { tapTargets, tapTargetsInView } = window.__kozmosVue;
      const first = tapTargets();
      return {
        first,
        again: tapTargetsInView(first.map(({ element }) => element)),
        body: document.body.style.cssText,
      };
    });
    assert.deepEqual(
      first.map(({ height, cut }) => [height < 43, cut]),
      [
        [true, true],
        [true, false],
      ],
      "both read short, and the one whose target the page cuts says so",
    );
    assert(again[0].height >= 43, `whole, it is 44 (${again[0].height})`);
    assert(again[1].height < 30, "and one with no target is still found small");
    assert.equal(body, "margin: 0px; padding: 8px;", "the page is put back");
  } finally {
    await page.close();
  }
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

// Firefox refuses a picture whose pixels are damaged, once a mask has it paint
// one. The suites' own was damaged until 30 Dec 2026, and a place card's
// one-colour icons fell back in Firefox, a different few on each load.
test("the picture the suites give for an outside one can be painted, a mask included", async () => {
  const src = `data:image/png;base64,${outsideImage.toString("base64")}`;
  const read = await page.evaluate(async (src) => {
    const image = new Image();
    image.src = src;
    const decoded = await image.decode().then(
      () => "decoded",
      (error) => error.message,
    );
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (decoded === "decoded") context.drawImage(image, 0, 0);
    return { decoded, pixel: [...context.getImageData(0, 0, 1, 1).data] };
  }, src);
  assert.deepEqual(read, { decoded: "decoded", pixel: [128, 128, 128, 255] });
});

// A utility's `p-4` is physical and an owned `padding-block-start` logical, or
// the other way about: one side of the box, so the utility is over the owned
// rule. Read one way only until 30 Dec 2026, it failed two RouteSummary cards
// in a row, whose owned rule takes the second's padding away.
test("an owned declaration under a scoped one of the same side is contested, however each is written", async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(
      `<!doctype html><html><body>
        <style>
          @scope ([data-kozmos-root]) to ([data-kozmos-root]) {
            .physical { padding: 16px }
            .logical { padding-inline-end: 16px }
          }
          .kozmos-start { padding-block-start: 0 }
          .kozmos-left { padding-left: 0 }
        </style>
        <div data-kozmos-root>
        <p class="kozmos-start physical">physical over it</p>
        <p class="kozmos-start">alone</p>
        <p class="kozmos-start logical">another side</p>
        <p class="kozmos-left logical" dir="rtl">logical over it, rtl</p>
        <p class="kozmos-left logical">its other side, ltr</p>
        </div>
      </body></html>`,
    );
    await page.evaluate(installVueProbes);
    const contested = await page.evaluate(() =>
      Object.entries(window.__kozmosVue.ownedDeclarations()).map(
        ([key, { contested }]) => [key.match(/"(.*)"/)[1], contested],
      ),
    );
    assert.deepEqual(Object.fromEntries(contested), {
      "physical over it": true,
      alone: false,
      "another side": false,
      "logical over it, rtl": true,
      "its other side, ltr": false,
    });
  } finally {
    await page.close();
  }
});

// Two owned rules over one side, one written `padding` and the other
// `padding-block-start`: the later is what the side computes, so the reading
// is the later's. Read by each rule's own name until 1 Jan 2027, WayfindingCard's
// title had its `kozmos-corner-title` lead put down to `kozmos-own-spacing`'s 0.
test("two owned declarations of one side are one reading, the later's, however each is written", async () => {
  const page = await browser.newPage();
  try {
    await page.setContent(
      `<!doctype html><html><body>
        <style>
          .kozmos-none { padding: 0 }
          .kozmos-lead { padding-block-start: 4px; padding-inline-start: 6px }
        </style>
        <div data-kozmos-root>
        <p class="kozmos-none kozmos-lead">ltr</p>
        <p class="kozmos-none kozmos-lead" dir="rtl">rtl</p>
        </div>
      </body></html>`,
    );
    await page.evaluate(installVueProbes);
    const read = await page.evaluate(() =>
      Object.entries(window.__kozmosVue.ownedDeclarations())
        .map(([key, { value, selector }]) => [
          key.match(/"(.*)" (.*)$/).slice(1).join(" "),
          value,
          selector,
        ])
        .sort(),
    );
    assert.deepEqual(read, [
      ["ltr padding-bottom", "0px", ".kozmos-none"],
      ["ltr padding-left", "6px", ".kozmos-lead"],
      ["ltr padding-right", "0px", ".kozmos-none"],
      ["ltr padding-top", "4px", ".kozmos-lead"],
      ["rtl padding-bottom", "0px", ".kozmos-none"],
      ["rtl padding-left", "0px", ".kozmos-none"],
      ["rtl padding-right", "6px", ".kozmos-lead"],
      ["rtl padding-top", "4px", ".kozmos-lead"],
    ]);
  } finally {
    await page.close();
  }
});
