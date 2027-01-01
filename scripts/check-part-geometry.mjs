/**
 * Two rules of the owner's on where a part's edges stand, read from the boxes
 * a real browser draws, over each framework's own built package.
 *
 * Decision 333 (GAP-640): in compact a button's corner follows its size, the
 * share of touch's 16 on 44: 10, 12 and 14 on the icon buttons' 28, 32 and
 * 40, 12 and 14 on a Button's 32 and 40, and 16 on its 48. A 20 or 24 mark's
 * is 8. Touch keeps 16 everywhere, and so does every SDK part on a compact
 * page (decision 89). A close in a card's corner then stands where decision
 * 313 puts it, as far in as the card's corner less its own: 8 in touch, 12
 * in compact, with its panel's title level with it.
 *
 * Decision 340: in compact an app's symbol is no larger than its button
 * leaves room for, 16 in a 28 or a 32 and 20 in a 40, and touch draws it as
 * the app gives it. A smaller one stays as it is.
 *
 * Decision 334 (GAP-573): a left or right Drawer leaves 48 of the page beside
 * it at every width, density, direction and text size, a caller's own width
 * class included, and a press there closes it, unless the product keeps it
 * open. The 48 is clear of the window's own safe area (read in Chromium, the
 * one engine that can be given one).
 *
 *   GEOMETRY_FRAMEWORK=react|vue ADAPTIVE_BROWSER=chromium|webkit|firefox \
 *     node scripts/check-part-geometry.mjs
 */
import { createRequire } from "node:module";
import {
  buildReactFixture,
  buildVueFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

const FIXTURES = {
  react: () => buildReactFixture("part-geometry.fixture.tsx"),
  vue: () => buildVueFixture("part-geometry-host.ts"),
};
const framework = process.env.GEOMETRY_FRAMEWORK ?? "react";
if (!Object.hasOwn(FIXTURES, framework))
  throw new Error(`Unsupported GEOMETRY_FRAMEWORK: ${framework}`);
const { code, css } = await FIXTURES[framework]();
const require = createRequire(`${process.cwd()}/packages/react/package.json`);
const postcss = require("postcss");
const unscoped = postcss.parse(css);
unscoped.walkAtRules("scope", (rule) => rule.remove());

const failures = [];
let reads = 0;
const check = (where, got, want, slack = 0.05) => {
  reads += 1;
  const near =
    typeof want === "number" && typeof got === "number"
      ? Math.abs(got - want) <= slack
      : JSON.stringify(got) === JSON.stringify(want);
  if (!near)
    failures.push(
      `${where}: ${JSON.stringify(got)}, expected ${JSON.stringify(want)}`,
    );
};

const id = (name) => `[data-testid="${name}"]`;
const named = (within, label) => `${id(within)} button[aria-label="${label}"]`;
/**
 * Each part: where it is, its [touch, compact] height and the corner it draws
 * on each. `side` reads one end's corners: a split button's halves, which meet
 * in a straight line. `edge` reads the ring its ::after draws. `owned` parts
 * have their corner in a host without @scope too.
 */
const BUTTONS = {
  "Button sm": { at: id("button-sm"), height: [44, 32], corner: [16, 12] },
  Button: { at: id("button-default"), height: [44, 40], corner: [16, 14] },
  "Button lg": { at: id("button-lg"), height: [44, 48], corner: [16, 16] },
  "Button icon": { at: id("button-icon"), height: [44, 32], corner: [16, 12] },
  "ToggleButton sm": {
    at: id("toggle-sm"),
    height: [44, 32],
    corner: [16, 12],
  },
  ToggleButton: {
    at: id("toggle-default"),
    height: [44, 40],
    corner: [16, 14],
  },
  "ToggleButton lg": {
    at: id("toggle-lg"),
    height: [44, 48],
    corner: [16, 16],
  },
  "IconButton sm": {
    at: id("icon-button-sm"),
    height: [44, 28],
    corner: [16, 10],
    scoped: true,
  },
  IconButton: {
    at: id("icon-button-default"),
    height: [44, 32],
    corner: [16, 12],
    scoped: true,
  },
  "IconButton lg": {
    at: id("icon-button-lg"),
    height: [48, 40],
    corner: [16, 14],
    scoped: true,
  },
  ...Object.fromEntries(
    [
      ["sm", [44, 32], [16, 12]],
      ["default", [44, 40], [16, 14]],
      ["lg", [44, 48], [16, 16]],
    ].flatMap(([size, height, corner]) => [
      [
        `SplitButton ${size}, its main half`,
        {
          at: `${id(`split-${size}`)} > button:first-of-type`,
          height,
          corner,
          side: "start",
          scoped: true,
        },
      ],
      [
        `SplitButton ${size}, its menu half`,
        {
          at: `${id(`split-${size}`)} > button:last-of-type`,
          height,
          corner,
          side: "end",
          scoped: true,
        },
      ],
      [
        `SplitButton ${size}, the edge round the pair`,
        { at: id(`split-${size}`), height, corner, edge: true, scoped: true },
      ],
    ]),
  ),
  "SegmentedControl sm": {
    at: id("segmented-sm"),
    height: [52, 36],
    corner: [16, 14],
    scoped: true,
  },
  "SegmentedControl sm, a segment": {
    at: `${id("segmented-sm")} button`,
    height: [44, 28],
    corner: [12, 10],
    scoped: true,
  },
  SegmentedControl: {
    at: id("segmented-default"),
    height: [52, 40],
    corner: [16, 16],
    scoped: true,
  },
  "SegmentedControl, a segment": {
    at: `${id("segmented-default")} button`,
    height: [44, 32],
    corner: [12, 12],
    scoped: true,
  },
  "SegmentedControl lg, a segment": {
    at: `${id("segmented-lg")} button`,
    height: [48, 40],
    corner: [12, 12],
    scoped: true,
  },
  "Pagination's page": { at: id("page"), height: [44, 32], corner: [16, 12] },
  "Pagination's Next": {
    at: id("page-next"),
    height: [44, 32],
    corner: [16, 12],
  },
  "Notice's close": {
    at: `${id("notice")} .kozmos-notice-dismiss`,
    height: [20, 20],
    corner: [16, 8],
    scoped: true,
  },
  "Notice's More": {
    at: `${id("notice")} .kozmos-notice-more`,
    corner: [16, 8],
    scoped: true,
  },
  "Table's sort button": {
    at: `${id("sorted")} button`,
    height: [32, 32],
    corner: [16, 12],
    scoped: true,
  },
  "Calendar's Previous": {
    at: `${id("calendar")} .kozmos-calendar-nav-button`,
    corner: [16, 12],
  },
  "ColorPicker's open": {
    at: `${id("colour")} .kozmos-color-picker-toggle`,
    corner: [16, 12],
    scoped: true,
  },
  // Round, as large as it is.
  FloatingActionButton: {
    at: id("fab"),
    corner: ["round", "round"],
    scoped: true,
  },
  // On the field's own edge, they are the field's: its height and its corner.
  Input: { at: id("input"), height: [44, 40], corner: [16, 16] },
  "Combobox's clear": {
    at: `${id("combobox")} button[aria-label^="Clear"]`,
    height: [44, 40],
    corner: [16, 16],
    scoped: true,
  },
};
// Decision 89: an SDK part keeps touch's on a compact page, unless asked.
const SDK = {
  "WayfindingCard's close": {
    at: named("wayfinding", "Close navigation"),
    height: [44, 44],
    corner: [16, 16],
    scoped: true,
  },
  "AICompanionPanel's close": {
    at: named("assistant", "Close assistant"),
    height: [44, 44],
    corner: [16, 16],
    scoped: true,
  },
  "AICompanionPanel's close at the page's density": {
    at: named("assistant-inherits", "Close assistant"),
    height: [44, 32],
    corner: [16, 12],
    scoped: true,
  },
  "IconButton in a touch DensityScope": {
    at: id("scope-touch"),
    height: [44, 44],
    corner: [16, 16],
    scoped: true,
  },
  "IconButton in a compact DensityScope": {
    at: id("scope-compact"),
    height: [32, 32],
    corner: [12, 12],
    scoped: true,
  },
};
const TOASTS = {
  "Toast's action": {
    at: 'li button:text-is("Undo")',
    height: [32, 32],
    corner: [16, 12],
    scoped: true,
  },
  "Toast's close": {
    at: ".kozmos-toast-close",
    height: [24, 24],
    corner: [16, 8],
    scoped: true,
  },
};
/** Decision 340: the symbol in each button, [touch, compact], given at 24. */
const SYMBOLS = {
  "Button sm": ["words-sm", 24, 16],
  Button: ["words-default", 24, 20],
  "Button lg": ["words-lg", 24, 24],
  "Button icon": ["button-icon", 24, 16],
  "ToggleButton sm": ["toggle-sm", 24, 16],
  ToggleButton: ["toggle-default", 24, 20],
  "SplitButton sm": ["split-sm", 24, 16],
  SplitButton: ["split-default", 24, 20],
  "IconButton sm": ["icon-button-sm", 24, 16],
  IconButton: ["icon-button", 24, 16],
  "IconButton default": ["icon-button-default", 24, 16],
  "IconButton lg": ["icon-button-lg", 20, 20],
  "a 12 icon in an IconButton sm": ["small-sm", 12, 12],
  "a 12 icon in an IconButton": ["small-default", 12, 12],
};
/** An SDK part's page keeps touch's, and a scope decides for what is in it. */
const SCOPED_SYMBOLS = {
  "IconButton in a touch DensityScope": ["scope-touch", 24, 24],
  "IconButton in a compact DensityScope": ["scope-compact", 16, 16],
};

/** The closes in a card's corner, and what says the card is there. */
const CLOSES = {
  dialog: "Close dialog",
  sheet: "Close bottom sheet",
  tour: "Close",
  drawer: "Close drawer",
};
const DENSITIES = ["touch", "compact"];
const DIRECTIONS = ["ltr", "rtl"];

const browser = await launchFixtureBrowser();
const engine = browser.browserType().name();

/** A page with the fixture on it, at a width and a root text size. */
async function open(stylesheet, viewport, rootSize = 16) {
  const page = await browser.newPage({ viewport, reducedMotion: "reduce" });
  await page.setContent(
    `<!doctype html><html style="font-size:${rootSize}px"><meta name="viewport" content="width=device-width, viewport-fit=cover"><body style="margin:0"><div id="fixture"></div></body></html>`,
  );
  await page.addStyleTag({ content: stylesheet });
  // A product's own utility, from its own Tailwind.
  await page.addStyleTag({ content: ".w-\\[480px\\] { width: 480px }" });
  await page.addScriptTag({ content: code });
  await page.waitForFunction(() => "drawScene" in window);
  return page;
}

/** One scene, once what it draws is still. */
async function draw(page, scene, wait) {
  await page.evaluate((given) => window.drawScene(given), scene);
  await page.locator(wait).first().waitFor();
  await settleLayout(page);
  await page.evaluate(() => {
    for (const animation of document.getAnimations())
      try {
        animation.finish();
      } catch {
        // An endless one: nothing to settle.
      }
  });
  await settleLayout(page);
}

/** A box and the corners it draws, each no more than half its shorter side. */
const cornerOf = (page, at, how = {}) =>
  page
    .locator(at)
    .first()
    .evaluate((element, { side, edge }) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element, edge ? "::after" : null);
      const rtl = style.direction === "rtl";
      const px = (name) => Number.parseFloat(style[name]);
      const [start, end] = rtl ? ["Right", "Left"] : ["Left", "Right"];
      const both = (name) => [
        px(`borderTop${name}Radius`),
        px(`borderBottom${name}Radius`),
      ];
      const corners = [
        ...(side === "end" ? [] : both(start)),
        ...(side === "start" ? [] : both(end)),
      ];
      return { height: box.height, width: box.width, corners };
    }, how);

async function parts(page, list, column, where, { scope = true } = {}) {
  for (const [name, part] of Object.entries(list)) {
    if (!scope && part.scoped) continue;
    if ((await page.locator(part.at).count()) === 0) {
      failures.push(`${where}, ${name}: not drawn (${part.at})`);
      continue;
    }
    const got = await cornerOf(page, part.at, part);
    if (part.height && scope)
      check(`${where}, ${name}, height`, got.height, part.height[column], 0.5);
    const want = part.corner[column];
    if (want === "round")
      check(
        `${where}, ${name}, round`,
        Math.min(...got.corners) >= Math.min(got.height, got.width) / 2,
        true,
      );
    else
      for (const corner of got.corners)
        check(`${where}, ${name}, corner`, corner, want);
  }
}

async function symbols(page, list, column, where) {
  for (const [name, [at, ...sizes]] of Object.entries(list)) {
    const drawn = page.locator(`${id(at)} svg:not(.kozmos-button-loader)`);
    const box = await drawn.first().boundingBox();
    check(
      `${where}, ${name}, symbol`,
      box && [box.width, box.height].map((side) => Math.round(side * 10) / 10),
      [sizes[column], sizes[column]],
    );
  }
}

try {
  // Decision 333. Without @scope only the owned rules are left: the Button's
  // sizes and what is owned with them. At a reader's larger text a close grows
  // and keeps its corner and its place.
  for (const [mode, stylesheet, root] of [
    ["", css, 16],
    ["at a 24px root, ", css, 24],
    ["without @scope, ", unscoped.toString(), 16],
  ]) {
    const page = await open(stylesheet, { width: 900, height: 900 }, root);
    const scope = stylesheet === css && root === 16;
    for (const [column, density] of DENSITIES.entries())
      for (const dir of DIRECTIONS) {
        const where = `${mode}${density} ${dir}`;
        if (root === 16) {
          await draw(page, { scene: "buttons", density, dir }, id("fab"));
          await parts(page, BUTTONS, column, where, { scope });
          await draw(
            page,
            { scene: "symbols", density, dir },
            id("button-icon"),
          );
          // Without @scope an Icon's own size is a utility, so only what is
          // given at its own 24 is read.
          const list = Object.entries(SYMBOLS).filter(
            ([name]) => scope || !/lg$|^a 12/.test(name),
          );
          await symbols(page, Object.fromEntries(list), column, where);
        }
        if (scope) {
          await draw(page, { scene: "sdk", density, dir }, id("scope-touch"));
          await parts(page, SDK, column, where);
          await symbols(page, SCOPED_SYMBOLS, column, where);
          await page.evaluate((given) => window.drawScene(given), {
            scene: "toast",
            density,
            dir,
          });
          await settleLayout(page);
          await page.evaluate(() => window.showToast());
          await page.locator(".kozmos-toast-close").waitFor();
          await settleLayout(page);
          await parts(page, TOASTS, column, where);
          await page.evaluate(() => window.clearToasts());
        }
        // Decision 313: the same gap over a close and beside it, the card's
        // corner less the close's, and the title level with it.
        for (const [scene, name] of Object.entries(CLOSES)) {
          await draw(page, { scene, density, dir, side: "left" }, id("card"));
          const at = await page.locator(id("card")).evaluate((card, label) => {
            const style = getComputedStyle(card);
            const rtl = style.direction === "rtl";
            const box = card.getBoundingClientRect();
            const button = [...card.querySelectorAll("button")].find(
              (one) =>
                (one.getAttribute("aria-label") ?? one.textContent).trim() ===
                label,
            );
            if (!button) return null;
            const close = button.getBoundingClientRect();
            const px = (key) => Number.parseFloat(style[key]);
            const title = [...card.querySelectorAll("h2, h3")].find(
              (one) => one.textContent.trim() === "Gate 12",
            );
            const range = document.createRange();
            range.selectNodeContents(title);
            const words = range.getBoundingClientRect();
            return {
              size: close.height,
              corner: Number.parseFloat(
                getComputedStyle(button).borderTopLeftRadius,
              ),
              card: Math.max(
                px("borderTopLeftRadius"),
                px("borderTopRightRadius"),
              ),
              top: close.top - box.top - px("borderTopWidth"),
              side: rtl
                ? close.left - box.left - px("borderLeftWidth")
                : box.right - px("borderRightWidth") - close.right,
              level: Math.abs(
                (close.top + close.bottom) / 2 - (words.top + words.bottom) / 2,
              ),
              before: rtl ? words.left - close.right : close.left - words.right,
            };
          }, name);
          const which = `${where}, ${scene}'s close`;
          if (!at) {
            failures.push(`${which}: not drawn`);
            continue;
          }
          const corner = [16, 12][column];
          check(`${which}, size`, at.size, ([44, 32][column] * root) / 16);
          check(`${which}, corner`, at.corner, corner);
          check(`${which}, the card's corner`, at.card, 24);
          check(`${which}, from the top`, at.top, 24 - corner, 0.5);
          check(`${which}, from the side`, at.side, 24 - corner, 0.5);
          check(`${which}, level with the title`, at.level <= 1, true);
          check(`${which}, clear of the title`, at.before >= 12, true);
        }
      }
    await page.close();
  }

  // Decision 334. A phone's smallest width, two phones and a tablet, both
  // edges and both directions; then a reader's larger text, a host without
  // @scope, and a caller's own width.
  const NARROW = [320, 360, 390, 412];
  const WIDE = [768, 1280];
  const strip = async (page, scene, where, wants) => {
    await draw(page, { scene: "drawer", ...scene }, id("card"));
    const at = await page.locator(id("card")).evaluate((card) => {
      const box = card.getBoundingClientRect();
      return {
        left: box.left,
        right: window.innerWidth - box.right,
        width: box.width,
        page: document.documentElement.scrollWidth - window.innerWidth,
      };
    });
    const far = scene.side === "left" ? "right" : "left";
    check(`${where}, at its edge`, at[scene.side], 0);
    check(`${where}, width`, at.width, wants.width);
    check(`${where}, the page beside it`, at[far], wants.beside);
    check(`${where}, nothing runs past the window`, at.page <= 0, true);
    // A press in the middle of the strip's 48.
    const { width, height } = page.viewportSize();
    await page.mouse.click(
      scene.side === "left" ? width - 24 : 24,
      height - 40,
    );
    await settleLayout(page);
    const kept = scene.dismissible === false;
    if (kept) await page.waitForTimeout(250);
    else
      await page
        .locator(id("card"))
        .waitFor({ state: "detached", timeout: 3000 })
        .catch(() => {});
    check(
      `${where}, a press beside it ${kept ? "leaves it open" : "closes it"}`,
      await page.locator(id("card")).count(),
      kept ? 1 : 0,
    );
  };
  for (const [mode, stylesheet, root] of [
    ["", css, 16],
    ["at a 24px root, ", css, 24],
    ["without @scope, ", unscoped.toString(), 16],
  ])
    for (const width of [...NARROW, ...WIDE]) {
      const page = await open(stylesheet, { width, height: 700 }, root);
      const own = Math.min(24 * root, width - 48);
      for (const density of DENSITIES)
        for (const dir of DIRECTIONS)
          for (const side of ["left", "right"])
            await strip(
              page,
              { density, dir, side },
              `${mode}${width} ${density} ${dir}, a ${side} drawer`,
              { width: own, beside: width - own },
            );
      if (!mode) {
        await strip(
          page,
          { density: "touch", dir: "ltr", side: "left", dismissible: false },
          `${width}, a drawer the product keeps open`,
          { width: own, beside: width - own },
        );
        // A phone on its side: what is under its own edge is no page to press.
        if (engine === "chromium") {
          const cdp = await page.context().newCDPSession(page);
          const insets = { left: 30, leftMax: 30, right: 20, rightMax: 20 };
          await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets });
          for (const [side, inset] of [
            ["left", 20],
            ["right", 30],
          ]) {
            const held = Math.min(384, width - 48 - inset);
            await strip(
              page,
              { density: "touch", dir: "ltr", side },
              `${width} with a safe area, a ${side} drawer`,
              { width: held, beside: width - held },
            );
          }
          await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: {} });
          await cdp.detach();
        }
        // Wider than Kozmos draws it: held on a phone, whole on a desktop.
        const asked = Math.min(480, width - 48);
        for (const side of ["left", "right"])
          await strip(
            page,
            { density: "touch", dir: "ltr", side, width: "w-[480px]" },
            `${width}, a ${side} drawer with the caller's 480`,
            { width: asked, beside: width - asked },
          );
      }
      await page.close();
    }
} finally {
  await browser.close();
}

if (failures.length) {
  console.error(
    `Part geometry, ${framework}: ${failures.length} of ${reads} reads are wrong:\n${failures.map((line) => `- ${line}`).join("\n")}`,
  );
  process.exit(1);
}
console.log(
  `Part geometry, ${framework}: ${reads} reads: in compact every button's corner (decision 333) and its symbol (decision 340) follow its size, and a side drawer leaves 48 of the page, which closes it (decision 334)`,
);
