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
 * leaves its hover behind it; and at rest what each has always drawn. With
 * and without every @scope rule: the hover is owned CSS.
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
/** What each draws its hover on, what that is at rest, and its ink there. */
const CONTROLS = {
  AISearchButton: {
    button: ".kozmos-ai-search",
    on: ".kozmos-ai-search > span:first-of-type",
    rest: ({ page }) => page,
  },
  CategoryTile: { button: ".kozmos-category-tile", rest: () => CLEAR },
  "SaveLocationCard's note": {
    button: "button[aria-label='Edit location note']",
    rest: () => CLEAR,
  },
};

for (const [mode, stylesheet] of [
  ["full", css],
  ["without-scope", scopeFree.toString()],
])
  for (const pointer of ["mouse", "touch"]) {
    const browser = await launchFixtureBrowser({ pointer });
    try {
      const page = await browser.newPage({
        viewport: { width: 800, height: 700 },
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
            // Past the colour's own transition.
            await page.waitForTimeout(250);
            return {
              fill: await root
                .locator(control.on ?? control.button)
                .evaluate((node) => getComputedStyle(node).backgroundColor),
              ink: await button.evaluate(
                (node) => getComputedStyle(node).color,
              ),
            };
          };
          await page.mouse.move(799, 699);
          const rest = await paint();
          // Without @scope the utilities that draw the rest are not there.
          if (mode === "full")
            assert.equal(rest.fill, control.rest(colours), `${where} at rest`);
          const box = await button.boundingBox();
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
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
          } else {
            assert.equal(under.fill, colours.fill, `${where}: the hover fill`);
            if (!control.on)
              assert.equal(under.ink, colours.ink, `${where}: its ink`);
          }
        }
      assert.deepEqual(errors, []);
      console.log(
        `PASS quiet hover (${mode}, ${pointer}): ${Object.keys(CONTROLS).join(", ")}, both themes`,
      );
    } finally {
      await browser.close();
    }
  }
