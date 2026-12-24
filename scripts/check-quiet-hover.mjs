import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  buildReactFixture,
  launchFixtureBrowser,
} from "./lib/built-react-fixture.mjs";

/**
 * The quiet buttons' hover on AISearchButton, CategoryTile and
 * SaveLocationCard's note button (decision 292), in a real browser: the hover
 * fill, by its role, under a fine pointer; nothing under a finger, which
 * leaves its hover behind it; and at rest what each has always drawn. A
 * tile's is on its icon's square alone: the tile stays clear and its label as
 * it was, and a selected square keeps its edge, its ring and its wash, in the
 * category's tint where it has one. With and without every @scope rule: the
 * hover is owned CSS.
 */
const { code, css } = await buildReactFixture("quiet-hover-host.tsx");
const require = createRequire(`${process.cwd()}/packages/react/package.json`);
const postcss = require("postcss");
const scopeFree = postcss.parse(css);
scopeFree.walkAtRules("scope", (rule) => rule.remove());

const CLEAR = "rgba(0, 0, 0, 0)";
const THEMES = {
  light: {
    page: "rgb(255, 255, 255)",
    fill: "rgb(227, 228, 232)",
    ink: "rgb(0, 0, 0)",
  },
  dark: {
    page: "rgb(0, 0, 0)",
    fill: "rgb(46, 49, 56)",
    ink: "rgb(255, 255, 255)",
  },
};
/** A tile, its hover on its square: selected, 5 % of `wash` lies over it. */
const tile = (id, wash) => ({
  button: `[data-category-id="${id}"]`,
  on: `[data-category-id="${id}"] > [aria-hidden]`,
  rest: wash ? null : ({ page }) => page,
  wash,
  tile: true,
});
/** What each draws its hover on, and what that is at rest. */
const CONTROLS = {
  AISearchButton: {
    button: ".kozmos-ai-search",
    on: ".kozmos-ai-search > span:first-of-type",
    rest: ({ page }) => page,
  },
  CategoryTile: tile("plain"),
  "CategoryTile, selected": tile("selected", "--primitives-colors-theme-600"),
  "CategoryTile, tinted": tile("tinted"),
  "CategoryTile, tinted and selected": tile(
    "tinted selected",
    "--semantics-category-accent-red",
  ),
  "SaveLocationCard's note": {
    button: "button[aria-label='Edit location note']",
    rest: () => CLEAR,
  },
};
/** A computed colour's channels, 0 to 255: rgb() or color(srgb). */
const channels = (value) => {
  const numbers = value.match(/[\d.]+(?:e-?\d+)?/g).map(Number);
  return numbers
    .slice(0, 3)
    .map((n) => (value.startsWith("color(srgb") ? n * 255 : n));
};

for (const [mode, stylesheet] of [
  ["full", css],
  ["without-scope", scopeFree.toString()],
])
  for (const pointer of ["mouse", "touch"]) {
    const browser = await launchFixtureBrowser({ pointer });
    try {
      const page = await browser.newPage({
        viewport: { width: 800, height: 900 },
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
      for (const [theme, colours] of Object.entries(THEMES))
        for (const [name, control] of Object.entries(CONTROLS)) {
          const where = `${mode}, ${pointer}, ${theme}: ${name}`;
          const root = page.getByTestId(theme);
          const button = root.locator(control.button);
          const paint = async () => {
            // Past the colour's own transition, to its end: WebKit on Linux may
            // draw nothing for a second when it starts, and holds it at 0.
            await page.waitForTimeout(250);
            await page.evaluate(() =>
              Promise.allSettled(
                document
                  .getAnimations()
                  .filter((animation) => animation instanceof CSSTransition)
                  .map((transition) => transition.finished),
              ),
            );
            const fill = await root
              .locator(control.on ?? control.button)
              .evaluate((node) => getComputedStyle(node).backgroundColor);
            const ink = await button.evaluate(
              (node) => getComputedStyle(node).color,
            );
            // A tile's own fill, its label's ink, and its square's edge, ring
            // and icon: what its hover leaves alone.
            const kept = !control.tile
              ? null
              : await button.evaluate((node) => {
                  const square = getComputedStyle(node.children[0]);
                  return {
                    tile: getComputedStyle(node).backgroundColor,
                    label: getComputedStyle(node.children[1]).color,
                    edge: square.borderTopColor,
                    ring: square.boxShadow,
                    icon: square.color,
                  };
                });
            return { fill, ink, kept };
          };
          await page.mouse.move(799, 899);
          const rest = await paint();
          // Without @scope the utilities that draw the rest are not there.
          if (mode === "full" && control.rest)
            assert.equal(rest.fill, control.rest(colours), `${where} at rest`);
          const box = await button.boundingBox();
          // A tile is one button: the pointer is on its label, not its square.
          await page.mouse.move(
            box.x + box.width / 2,
            control.tile ? box.y + box.height - 8 : box.y + box.height / 2,
          );
          const under = await paint();
          if (pointer === "touch") {
            assert.notEqual(
              under.fill,
              colours.fill,
              `${where}: a finger draws no hover fill`,
            );
            // Without @scope the browser's own button hover shows, and the
            // ghost Button's ink.
            if (mode === "full")
              assert.deepEqual(under, rest, `${where}: a finger draws none`);
            continue;
          }
          const wash = !control.wash
            ? colours.fill
            : await button.evaluate((node, name) => {
                const probe = document.createElement("i");
                probe.style.color = `var(${name})`;
                node.append(probe);
                const { color } = getComputedStyle(probe);
                probe.remove();
                return color;
              }, control.wash);
          const over = channels(wash);
          const expected = channels(colours.fill).map(
            (value, i) => value * 0.95 + over[i] * 0.05,
          );
          assert.ok(
            channels(under.fill).every((v, i) => Math.abs(v - expected[i]) < 1),
            `${where}: the hover fill is ${under.fill}, not ${expected.map(Math.round)}`,
          );
          if (control.wash)
            assert.notEqual(
              under.fill,
              colours.fill,
              `${where}: selected, its wash is over the fill`,
            );
          if (mode === "full")
            assert.deepEqual(
              under.kept,
              rest.kept,
              `${where}: what the hover leaves alone`,
            );
          if (mode === "full" && control.tile)
            assert.equal(under.kept.tile, CLEAR, `${where}: the tile is clear`);
          if (!control.on)
            assert.equal(under.ink, colours.ink, `${where}: its ink`);
        }
      assert.deepEqual(errors, []);
      console.log(
        `PASS quiet hover (${mode}, ${pointer}), both themes: ${Object.keys(CONTROLS).join("; ")}`,
      );
    } finally {
      await browser.close();
    }
  }
