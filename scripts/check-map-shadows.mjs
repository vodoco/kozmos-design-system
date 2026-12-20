/**
 * No floating map part's shadow is cut by a box it sits in (GAP-334).
 *
 * AdaptiveMapShell held its top bar and its controls column in boxes that
 * scroll (`overflow: auto`) and are exactly the size of what they hold, and a
 * scroll box clips at its padding edge. So every shadow in them stopped at
 * the part's own edge: in Storybook the information button in the map's
 * corner drew its floating shadow as a hard grey square behind its rounded
 * corners. MapOverlay's stack had the same defect until GAP-082 gave it room
 * for its shadows; the shell's boxes were left as they were.
 *
 * So, in the built package: the shell's stories as Storybook draws them, a
 * controls column with the floor list, stepper, zoom pair and location
 * button, the same column in a host too short for it (it scrolls), alone and
 * under a top bar with a status and credits, a card in the top bar, a card
 * too tall for the top bar (it scrolls), a MapOverlay on the map, every slot
 * at once on a phone and beside a side panel, and the map browsing example;
 * each in both directions and both themes. For every part that casts a shadow
 * and floats (no shadowed part above it within the shell; the panel's content
 * is the panel's), its shadow's reach is read from its computed `box-shadow`
 * (blur plus spread, less the offset towards each side), and every ancestor
 * below the shell that clips (overflow other than visible, paint containment
 * or a clip-path) is measured at its padding edge. A clip that cuts the
 * shadow short of the map's own edge is a cut. The map's edge itself (the
 * shell's box, the map's region) is where the map ends, and is no cut.
 *
 * A box that scrolls must clip, and a scroll box draws nothing past its
 * padding box. So while the top bar or the column scrolls, the shadows in it
 * are not held: what scrolls is cut at the band's edges, as in any scroll box.
 * What is held instead is the band: the box that scrolls is exactly the band
 * the shell publishes for it (its bounds in the layout snapshot), with no room
 * round it, for room would scroll, draw and take presses past the band
 * (check-shell-bands has the rest). A box that scrolls inside one of those
 * (a floor list in the column) holds nothing either.
 *
 *   pnpm --filter "@kozmos-ds/react..." build
 *   node scripts/check-map-shadows.mjs                # Chromium
 *   ADAPTIVE_BROWSER=webkit node scripts/check-map-shadows.mjs
 *   ADAPTIVE_BROWSER=firefox node scripts/check-map-shadows.mjs
 */
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

const SCENES = [
  ["story", 1280],
  ["error", 1280],
  ["narrow", 1280],
  ["phone-slots", 1280],
  ["side-slots", 1280],
  ["column", 1280],
  ["column-scrolling", 1280],
  ["column-scrolling-slots", 1280],
  ["top-bar-card", 1280],
  ["top-bar-scrolling", 1280],
  ["overlay", 1280],
  ["browse-wide", 1280],
  ["browse-phone", 1280],
];
// The scenes whose controls column or top bar is taller than the host leaves
// it.
const SCROLLING = new Set([
  "column-scrolling",
  "column-scrolling-slots",
  "top-bar-scrolling",
]);
// The example draws its own light ThemeProvider.
const ONE_THEME = new Set(["browse-wide", "browse-phone"]);

const fixture = await buildReactFixture("map-shadows.fixture.tsx");
const browser = await launchFixtureBrowser();
const failures = [];
let measured = 0;
const scenesRead = new Set();
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 900 },
    reducedMotion: "reduce",
  });
  await page.setContent(
    '<!doctype html><html><head></head><body style="margin:0"><div id="root"></div></body></html>',
  );
  await page.addStyleTag({ content: fixture.css });
  await page.addScriptTag({ content: fixture.code });
  for (const [scene, width] of SCENES)
    for (const dir of ["ltr", "rtl"])
      for (const theme of ONE_THEME.has(scene)
        ? ["light"]
        : ["light", "dark"]) {
        await page.setViewportSize({ width, height: 900 });
        await page.evaluate(
          ({ scene, dir, theme }) => window.renderScene(scene, dir, theme),
          { scene, dir, theme },
        );
        await settleLayout(page);
        await page.waitForTimeout(100);
        await settleLayout(page);
        const found = await page.evaluate(() => {
          const shells = [
            ...document.querySelectorAll("[data-map-status]"),
          ].filter((node) => node.getBoundingClientRect().width > 0);
          const out = { casters: 0, cuts: [], scrolling: 0 };
          // The bands the shell publishes for its top bar and column.
          const banded = new Set();
          const layers = (node) => {
            const shadow = getComputedStyle(node).boxShadow;
            if (!shadow || shadow === "none") return [];
            return shadow
              .split(/,(?![^(]*\))/)
              .map((layer) => layer.trim())
              .filter(
                (layer) =>
                  !layer.includes("inset") &&
                  !/rgba\([^)]*,\s*0\)|transparent/.test(layer),
              )
              .map((layer) => {
                const numbers = layer
                  .replace(
                    /(rgba?|color|oklch|oklab|lab|lch|hsla?)\([^)]*\)/g,
                    "",
                  )
                  .trim()
                  .split(/\s+/)
                  .map((value) => parseFloat(value))
                  .filter((value) => Number.isFinite(value));
                const [x = 0, y = 0, blur = 0, spread = 0] = numbers;
                return { x, y, blur, spread };
              })
              .filter(({ blur, spread }) => blur > 0 || spread > 0);
          };
          const shown = (node) =>
            node.checkVisibility?.({
              checkOpacity: true,
              checkVisibilityCSS: true,
            }) ?? node.getClientRects().length > 0;
          const name = (node) => {
            const label =
              node.getAttribute("aria-label") ??
              node.getAttribute("data-testid") ??
              node.getAttribute("role") ??
              "";
            const classes = [...node.classList]
              .filter((c) => c.startsWith("kozmos-"))
              .slice(0, 2)
              .join(".");
            return `<${node.tagName.toLowerCase()}${label ? ` "${label}"` : ""}${classes ? ` .${classes}` : ""}>`;
          };
          for (const shell of shells) {
            const edge = shell.getBoundingClientRect();
            const panel = shell.querySelector('[data-slot="map-shell-panel"]');
            const mapRegion = shell.querySelector(":scope > section");
            const all = [...shell.querySelectorAll("*")];
            const casters = all.filter(
              (node) =>
                layers(node).length > 0 &&
                shown(node) &&
                !(panel && panel.contains(node)),
            );
            // Floating: no shadowed part above it within the shell.
            const floating = casters.filter((node) => {
              for (
                let up = node.parentElement;
                up && up !== shell;
                up = up.parentElement
              )
                if (casters.includes(up)) return false;
              return true;
            });
            out.casters += floating.length;
            // A shadowed part inside a floating one (the chosen level in a
            // floor list) is held only against a box that scrolls: a part's
            // own rounded clip (the stepper's) is its shape, not a cut.
            const nested = casters.filter((node) => !floating.includes(node));
            const measured = [...floating, ...nested];
            for (const caster of measured) {
              const reach = { top: 0, right: 0, bottom: 0, left: 0 };
              for (const { x, y, blur, spread } of layers(caster)) {
                reach.top = Math.max(reach.top, blur + spread - y);
                reach.right = Math.max(reach.right, blur + spread + x);
                reach.bottom = Math.max(reach.bottom, blur + spread + y);
                reach.left = Math.max(reach.left, blur + spread - x);
              }
              const box = caster.getBoundingClientRect();
              // The map's edge: the shell's box, and the map's region for a
              // part on the map.
              const map =
                mapRegion && mapRegion.contains(caster)
                  ? mapRegion.getBoundingClientRect()
                  : edge;
              const limit = {
                top: Math.max(edge.top, map.top),
                right: Math.min(edge.right, map.right),
                bottom: Math.min(edge.bottom, map.bottom),
                left: Math.max(edge.left, map.left),
              };
              const shadow = {
                top: Math.max(box.top - reach.top, limit.top),
                right: Math.min(box.right + reach.right, limit.right),
                bottom: Math.min(box.bottom + reach.bottom, limit.bottom),
                left: Math.max(box.left - reach.left, limit.left),
              };
              for (
                let clip = caster.parentElement;
                clip && clip !== shell;
                clip = clip.parentElement
              ) {
                if (clip === mapRegion) continue;
                const style = getComputedStyle(clip);
                const clips =
                  style.overflowX !== "visible" ||
                  style.overflowY !== "visible" ||
                  /paint|strict|content/.test(style.contain) ||
                  style.clipPath !== "none";
                if (!clips) continue;
                if (
                  nested.includes(caster) &&
                  !/auto|scroll/.test(`${style.overflowX} ${style.overflowY}`)
                )
                  continue;
                // A clip-path box (the shell's status with no room) hides on
                // purpose: what it holds is not drawn.
                if (style.clipPath !== "none") break;
                const own = clip.getBoundingClientRect();
                const padding = {
                  top: own.top + parseFloat(style.borderTopWidth),
                  right: own.right - parseFloat(style.borderRightWidth),
                  bottom: own.bottom - parseFloat(style.borderBottomWidth),
                  left: own.left + parseFloat(style.borderLeftWidth),
                };
                const scrolls =
                  clip.scrollHeight > clip.clientHeight + 1 ||
                  clip.scrollWidth > clip.clientWidth + 1;
                if (scrolls) {
                  // The outermost box that scrolls is the top bar's or the
                  // column's, and is its band.
                  let outer = true;
                  for (
                    let up = clip.parentElement;
                    up && up !== shell;
                    up = up.parentElement
                  )
                    if (/auto|scroll/.test(getComputedStyle(up).overflow))
                      outer = false;
                  if (outer && !banded.has(clip)) {
                    banded.add(clip);
                    out.scrolling += 1;
                    const bands = (window.mapLayout?.occlusions ?? [])
                      .filter(
                        ({ kind }) => kind === "controls" || kind === "top-bar",
                      )
                      .map(({ bounds: b }) => ({
                        left: edge.left + b.x,
                        top: edge.top + b.y,
                        right: edge.left + b.x + b.width,
                        bottom: edge.top + b.y + b.height,
                      }));
                    const fits = bands.some((band) =>
                      ["left", "top", "right", "bottom"].every(
                        (side) => Math.abs(band[side] - own[side]) <= 0.5,
                      ),
                    );
                    if (!fits)
                      out.cuts.push(
                        `${name(clip)} scrolls, and is not the band the shell publishes for it: it is ${["left", "top", "right", "bottom"].map((side) => `${side} ${own[side].toFixed(1)}`).join(", ")}, the bands ${JSON.stringify(bands.map((band) => Object.values(band).map((v) => +v.toFixed(1))))}`,
                      );
                  }
                  continue;
                }
                const sides = ["top", "right", "bottom", "left"];
                const cut = sides
                  .map((side) => {
                    const by =
                      side === "top" || side === "left"
                        ? padding[side] - shadow[side]
                        : shadow[side] - padding[side];
                    return [side, by];
                  })
                  .filter(([, by]) => by > 0.5);
                if (cut.length)
                  out.cuts.push(
                    `${name(caster)} cut by ${name(clip)}: ${cut
                      .map(
                        ([side, by]) =>
                          `${side} ${by.toFixed(1)}px of ${reach[side]}px`,
                      )
                      .join(", ")}`,
                  );
              }
            }
          }
          return out;
        });
        measured += found.casters;
        if (found.casters > 0) scenesRead.add(scene);
        const where = `${scene} ${dir} ${theme}`;
        if (found.casters === 0)
          failures.push(`${where}: no floating part with a shadow was found`);
        for (const cut of found.cuts) failures.push(`${where}: ${cut}`);
        // The scrolling scene must scroll, or it proves nothing about a box
        // that has to clip.
        if (SCROLLING.has(scene) && found.scrolling === 0)
          failures.push(
            `${where}: neither the controls column nor the top bar scrolls`,
          );
        console.log(
          `${found.cuts.length ? "FAIL" : "ok  "}  ${where}: ${found.casters} floating part(s), ${found.cuts.length} cut${found.scrolling ? `, ${found.scrolling} box(es) that scroll, each its band` : ""}`,
        );
      }
} finally {
  await browser.close();
}
if (scenesRead.size !== SCENES.length)
  failures.push(
    `only ${scenesRead.size} of ${SCENES.length} scenes drew a floating part`,
  );
if (failures.length) {
  console.log(`\n${failures.length} problem(s):`);
  for (const failure of [...new Set(failures)]) console.log(`  ${failure}`);
  process.exit(1);
}
console.log(
  `\nPASS GAP-334: ${measured} floating map parts across ${SCENES.length} scenes, both directions and themes, each shadow whole up to the map's edge, or, in a top bar or column that scrolls, the box exactly its band`,
);
