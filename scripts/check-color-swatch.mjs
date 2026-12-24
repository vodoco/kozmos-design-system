import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  buildReactFixture,
  launchFixtureBrowser,
} from "./lib/built-react-fixture.mjs";

/**
 * The swatch in ColorPicker's field, read from what the browser paints
 * (decision 294): a 24 square with corners of 6, 10 in from the field's
 * start, one ring round it and the colour to that ring, with the text 48
 * in. Each engine draws a colour field's well with a box of its own
 * inside (Chromium's and WebKit's wrapper and swatch, Firefox's swatch),
 * which no computed style of the field shows. With and without every @scope
 * rule: the swatch is an <input>, which WebKit's @scope skips.
 */
const { code, css } = await buildReactFixture("color-swatch-host.tsx");
const require = createRequire(`${process.cwd()}/packages/react/package.json`);
const postcss = require("postcss");
const scopeFree = postcss.parse(css);
scopeFree.walkAtRules("scope", (rule) => rule.remove());
// The row that centres the swatch down the field is a <div>, which @scope
// reaches in every engine: its utilities are given back.
const ROW =
  "div:has(> .kozmos-color-picker-swatch-label) { position: relative; display: flex; align-items: center; }";

const SCALE = 4;
const SIZE = 24;
const INSET = 10;
const RADIUS = 6;
const COLOUR = [200, 30, 154];
const browsers = {
  mouse: await launchFixtureBrowser({ pointer: "mouse" }),
  touch: await launchFixtureBrowser({ pointer: "touch" }),
};
let reads = 0;

/** The screenshot's pixels, row by row, decoded in a page of its own. */
const decoder = await browsers.mouse.newPage();
await decoder.setContent("<!doctype html><title>decode</title>");
async function decode(png) {
  const { width, height, data } = await decoder.evaluate(async (source) => {
    const image = new Image();
    image.src = `data:image/png;base64,${source}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, image.height);
    return { width: image.width, height: image.height, data: [...data] };
  }, png.toString("base64"));
  return {
    width,
    height,
    at: (x, y) => data.slice((y * width + x) * 4, (y * width + x) * 4 + 3),
  };
}
const apart = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const rgb = (value) =>
  value
    .match(/[\d.]+/g)
    .slice(0, 3)
    .map(Number);
const mix = (over, under, alpha) =>
  over.map((v, i) => v * alpha + under[i] * (1 - alpha));

try {
  // On touch its label draws a 44 target round the same swatch.
  for (const [mode, stylesheet, pointer] of [
    ["full", css, "mouse"],
    ["full, touch", css, "touch"],
    ["without-scope", `${scopeFree.toString()}${ROW}`, "mouse"],
  ]) {
    const page = await browsers[pointer].newPage({
      viewport: { width: 800, height: 700 },
      deviceScaleFactor: SCALE,
      reducedMotion: "reduce",
      hasTouch: pointer === "touch",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setContent(
      '<!doctype html><html><head></head><body style="margin:0"><div id="root"></div></body></html>',
    );
    await page.addStyleTag({ content: stylesheet });
    await page.addScriptTag({ content: code });
    assert.equal(
      await page.evaluate(() => matchMedia("(pointer: coarse)").matches),
      pointer === "touch",
      `${mode}: the pointer`,
    );
    for (const board of ["light ltr", "light rtl", "dark ltr", "dark rtl"])
      for (const disabled of [false, true]) {
        const id = `${board}${disabled ? " disabled" : ""}`;
        const where = `${mode}, ${id}`;
        const rtl = board.endsWith("rtl");
        const host = page.getByTestId(id);
        const text = host.locator("input:not([type=color])");
        const drawn = await host.evaluate((node) => {
          const swatch = node.querySelector("input[type=color]");
          const field = node.querySelector("input:not([type=color])");
          const s = getComputedStyle(swatch);
          const f = getComputedStyle(field);
          const sb = swatch.getBoundingClientRect();
          const fb = field.getBoundingClientRect();
          return {
            swatch: [sb.left, sb.top, sb.width, sb.height],
            field: [fb.left, fb.top, fb.width, fb.height],
            target: getComputedStyle(swatch.parentElement, "::after").width,
            ring: s.borderTopColor,
            opacity: Number(s.opacity),
            fill: f.backgroundColor,
            room: Number.parseFloat(
              f.direction === "rtl" ? f.paddingRight : f.paddingLeft,
            ),
          };
        });
        const [left, top, width, height] = drawn.swatch;
        const [fieldLeft, fieldTop, fieldWidth, fieldHeight] = drawn.field;
        assert.deepEqual([width, height], [SIZE, SIZE], `${where}: its size`);
        const inset = rtl
          ? fieldLeft + fieldWidth - (left + width)
          : left - fieldLeft;
        assert.equal(inset, INSET, `${where}: from the field's start`);
        assert.equal(
          top - fieldTop,
          fieldTop + fieldHeight - (top + height),
          `${where}: midway down the field`,
        );
        assert.equal(drawn.room, 48, `${where}: the text's room`);
        assert.equal(
          drawn.target,
          pointer === "touch" ? "44px" : "auto",
          `${where}: its target`,
        );
        assert.equal(await text.inputValue(), "#C81E9A");

        // What is painted, a pixel of the page at a time: a margin of 4 round
        // the swatch, so what is outside it is read too.
        const clip = {
          x: left - 4,
          y: top - 4,
          width: SIZE + 8,
          height: SIZE + 8,
        };
        const image = await decode(await page.screenshot({ clip }));
        assert.equal(image.width, (SIZE + 8) * SCALE);
        const field = rgb(drawn.fill);
        const colour = mix(COLOUR, field, drawn.opacity);
        const ring = mix(rgb(drawn.ring), field, drawn.opacity);
        // How far a pixel's middle is inside a rounded square `by` in from
        // the swatch's edge; negative outside it.
        const inside = (px, py, by) => {
          const half = SIZE / 2 - by;
          const corner = RADIUS - by;
          const dx = Math.abs((px + 0.5) / SCALE - 4 - SIZE / 2);
          const dy = Math.abs((py + 0.5) / SCALE - 4 - SIZE / 2);
          const qx = dx - (half - corner);
          const qy = dy - (half - corner);
          return (
            corner -
            Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) -
            Math.min(Math.max(qx, qy), 0)
          );
        };
        const wrong = { colour: [], ring: [], field: [] };
        const count = { colour: 0, ring: 0, field: 0 };
        // A fifth of a pixel of the page either side of an edge is smoothing.
        const EDGE = 0.2;
        for (let y = 0; y < image.height; y += 1)
          for (let x = 0; x < image.width; x += 1) {
            const outer = inside(x, y, 0);
            const inner = inside(x, y, 1);
            const [what, expected] =
              inner > EDGE
                ? ["colour", colour]
                : outer < -EDGE
                  ? ["field", field]
                  : outer > EDGE && inner < -EDGE
                    ? ["ring", ring]
                    : [];
            if (!what) continue;
            count[what] += 1;
            const got = image.at(x, y);
            if (apart(got, expected) > 6)
              wrong[what].push(
                `${x / SCALE - 4}, ${y / SCALE - 4}: ${got}, not ${expected.map(Math.round)}`,
              );
          }
        for (const what of ["colour", "ring", "field"]) {
          assert.ok(count[what] > 100, `${where}: ${what} read ${count[what]}`);
          assert.deepEqual(
            [wrong[what].length, wrong[what][0]],
            [0, undefined],
            `${where}: ${what} (${count[what]} pixels read)`,
          );
        }
        reads += count.colour + count.ring + count.field;
      }
    assert.deepEqual(errors, []);
    await page.close();
    console.log(
      `PASS ColorPicker's swatch (${mode}): 24 square, corners of 6, 10 from the start, one ring and the colour to it, light and dark, both directions, enabled and disabled`,
    );
  }
  console.log(`${reads} pixels read`);
} finally {
  await Promise.all(Object.values(browsers).map((each) => each.close()));
}
