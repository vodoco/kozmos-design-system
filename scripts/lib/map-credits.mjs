/**
 * The map's logo and credits, held by their drawn boxes (decision 296): they
 * keep one place, centred 16 above the map's bottom or the sheet's edge, and
 * touch nothing. The logo is clear of the credits, both are clear of every
 * control, of the panel and of the words a story's stand-in map draws, and
 * only a status is drawn over them. For any page with one map shell on it: a
 * React or a Vue story, or a fixture.
 */
import assert from "node:assert/strict";
import { readingSettled } from "./motion-waits.mjs";

/** The shell's own gap: from the logo and credits to what stands beside them. */
const GAP = 16;

/** Runs in the page. The boxes as drawn, and what is wrong with them. */
const readCredits = (GAP) => {
  const shell = document.querySelector("[data-panel-presentation]");
  const slot = shell.querySelector("[data-kozmos-attribution]");
  const shown = (node) => {
    const r = node.getBoundingClientRect();
    return (
      r.width > 0 &&
      r.height > 0 &&
      node.checkVisibility({
        visibilityProperty: true,
        checkVisibilityCSS: true,
        opacityProperty: true,
        checkOpacity: true,
      })
    );
  };
  const round = (value) => Math.round(value * 100) / 100;
  const box = (r) => ({
    left: round(r.left),
    top: round(r.top),
    right: round(r.right),
    bottom: round(r.bottom),
  });
  const around = (rects) =>
    rects.length
      ? {
          left: Math.min(...rects.map((r) => r.left)),
          top: Math.min(...rects.map((r) => r.top)),
          right: Math.max(...rects.map((r) => r.right)),
          bottom: Math.max(...rects.map((r) => r.bottom)),
        }
      : null;
  // How far apart two boxes are; under 0 they overlap.
  const apart = (a, b) =>
    round(
      Math.max(
        a.left - b.right,
        b.left - a.right,
        a.top - b.bottom,
        b.top - a.bottom,
      ),
    );
  const logo = around(
    [
      ...slot.querySelectorAll(
        ".kozmos-map-attribution > :not(.kozmos-map-attribution-scroll) > *",
      ),
    ]
      .filter(shown)
      .map((node) => box(node.getBoundingClientRect())),
  );
  // The line as it shows: what its own scroller cuts off is not drawn.
  const line = around(
    [...slot.querySelectorAll("li")].filter(shown).flatMap((item) => {
      const r = item.getBoundingClientRect();
      const s = item.closest("ul").parentElement.getBoundingClientRect();
      return r.right > s.left && r.left < s.right
        ? [
            box({
              left: Math.max(r.left, s.left),
              right: Math.min(r.right, s.right),
              top: r.top,
              bottom: r.bottom,
            }),
          ]
        : [];
    }),
  );
  const whole = around([logo, line].filter(Boolean));
  const map = box(shell.getBoundingClientRect());
  const problems = [];
  const panel = shell.querySelector('[data-slot="map-shell-panel"]');
  const panelBox =
    panel && shown(panel) ? box(panel.getBoundingClientRect()) : null;
  const sheet = shell.dataset.panelPresentation === "bottom" ? panelBox : null;
  if (whole) {
    const above = round((sheet ? sheet.top : map.bottom) - whole.bottom);
    if (Math.abs(above - GAP) > 1)
      problems.push(
        `they stand ${above} above the ${sheet ? "sheet" : "map's bottom"}, not ${GAP}`,
      );
    for (const [name, part] of [
      ["the logo", logo],
      ["the credits", line],
    ]) {
      if (!part) continue;
      const off = round((part.left + part.right - map.left - map.right) / 2);
      if (Math.abs(off) > 1)
        problems.push(`${name} is ${off} off the map's middle`);
      for (const control of shell.querySelectorAll(
        "button, input, a[href], [role=slider]",
      )) {
        if (
          !shown(control) ||
          control.closest(
            '[data-kozmos-attribution], [data-kozmos-map-status], [data-slot="map-shell-panel"]',
          )
        )
          continue;
        const gap = apart(part, box(control.getBoundingClientRect()));
        if (gap < GAP - 1)
          problems.push(
            `${name} is ${gap} from ${control.getAttribute("aria-label") ?? control.textContent.trim()}, not ${GAP}`,
          );
      }
      if (panelBox && apart(part, panelBox) < GAP - 1)
        problems.push(`${name} is ${apart(part, panelBox)} from the panel`);
      // The words a story draws for its map: part of no product, but over them
      // the logo and credits read as a mistake.
      const words = document.createTreeWalker(shell, NodeFilter.SHOW_TEXT);
      while (words.nextNode()) {
        if (words.currentNode.data.trim() !== "Map SDK renderer slot") continue;
        const range = document.createRange();
        range.selectNodeContents(words.currentNode);
        const r = box(range.getBoundingClientRect());
        if (!(panelBox && apart(r, panelBox) < 0) && apart(part, r) <= 0)
          problems.push(`${name} is over the map's stand-in words`);
      }
    }
    if (logo && line && apart(logo, line) < 0)
      problems.push(`the logo overlaps the credits by ${-apart(logo, line)}`);
  } else {
    // Not drawn, they keep their height: only with no room for them under or
    // beside the corners do they give way (decisions 58 and 246).
    const tall = (selector) =>
      shell.querySelector(selector)?.getBoundingClientRect().height ?? 0;
    const needs = round(
      tall(".kozmos-map-attribution") +
        tall("[data-kozmos-bottom-controls]") +
        3 * GAP,
    );
    // Under whatever stands at the top of the map.
    const top = Math.max(
      map.top,
      ...[...shell.querySelectorAll("button, input, a[href]")]
        .filter(
          (node) =>
            shown(node) &&
            !node.closest(
              '[data-kozmos-bottom-controls], [data-kozmos-map-status], [data-slot="map-shell-panel"]',
            ),
        )
        .map((node) => node.getBoundingClientRect().bottom),
    );
    const has = round((sheet ? sheet.top : map.bottom) - top);
    if (needs <= has)
      problems.push(`they are not drawn, with room: ${needs} of ${has}`);
  }
  return { logo, line, sheet, problems };
};

/** Fails, naming `where`, on anything wrong with the logo and credits now. */
export async function assertCreditsRest(page, where) {
  const read = await page.evaluate(readCredits, GAP);
  assert.deepEqual(
    read.problems,
    [],
    `the logo and credits ${where}: ${read.problems.join("; ")} (${JSON.stringify(read)})`,
  );
  return read;
}

/**
 * Holds the one shell on the page to it at each of `widths`, and a sheet with
 * a handle at each detent, driven by its keys. Resolves how many layouts it
 * read, and how many drew them.
 */
export async function holdMapCredits(
  page,
  { widths = [320, 360, 390, 430, 600, 768, 1000, 1280] } = {},
) {
  const shell = page.locator("[data-panel-presentation]").first();
  const handle = shell.locator(".kozmos-map-sheet-handle");
  const settled = async (act) => {
    const rest = await readingSettled(
      shell,
      (node) =>
        [
          node,
          ...node.querySelectorAll(
            '[data-kozmos-attribution], [data-kozmos-bottom-controls], [data-slot="map-shell-panel"]',
          ),
        ].flatMap((part) => {
          const r = part.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        }),
      { act },
    );
    assert.ok(rest.settled, `the shell did not come to rest: ${rest.why}`);
  };
  const own = await shell.evaluate((node) => node.getAttribute("style"));
  const layouts = { read: 0, drawn: 0 };
  for (const width of widths) {
    await settled(() =>
      shell.evaluate((node, width) => {
        node.style.width = `${width}px`;
        node.style.maxWidth = "none";
      }, width),
    );
    const detents = (await handle.isVisible())
      ? [
          ["collapsed", "Home"],
          ["medium", "ArrowUp"],
          ["large", "ArrowUp"],
        ]
      : [["", null]];
    for (const [detent, key] of detents) {
      if (key) await settled(() => handle.press(key));
      const where = `${width} wide${detent && `, the sheet ${detent}`}`;
      const read = await assertCreditsRest(page, where);
      layouts.read++;
      if (read.logo || read.line) layouts.drawn++;
    }
    if (detents.length > 1) await settled(() => handle.press("Home"));
  }
  await settled(() =>
    shell.evaluate(
      (node, own) =>
        own === null
          ? node.removeAttribute("style")
          : node.setAttribute("style", own),
      own,
    ),
  );
  return layouts;
}
