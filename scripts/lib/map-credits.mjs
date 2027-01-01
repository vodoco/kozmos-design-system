/**
 * The map's logo and credits, held by their drawn boxes (decision 296): they
 * keep one place, centred 16 above the map's bottom or the edge of a sheet
 * across the map or in its middle, whatever else is drawn. A sheet at one side,
 * a phone's on its side, stands over what it reaches of them. The
 * controls keep theirs too, as if there were no logo, and where the two meet
 * the control is on top and takes the press. The logo is clear of the credits,
 * both are clear of the panel and of the words a story's stand-in map draws,
 * and the credits are whole: their line scrolls only when it is wider than the
 * map. For any page with one map shell on it: a React or a Vue story, or a
 * fixture.
 */
import assert from "node:assert/strict";
import { readingSettled } from "./motion-waits.mjs";

/** The shell's own gap: from the logo, credits and controls to the map's edge. */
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
  // Whether a press at a point is a part's. A shell held wider than an
  // iPhone's page runs off it, where WebKit finds nothing under any point:
  // that says nothing of what is on top, and a wide page reads it.
  const takes = (part, x, y) => {
    const at = document.elementFromPoint(x, y);
    return part.contains(at) || (at === null && x >= innerWidth);
  };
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
  // The line whole, with the 2 its scroller keeps at each end for the halo and
  // the 8 of the credits' own box.
  const items = around(
    [...slot.querySelectorAll("li")].map((item) =>
      box(item.getBoundingClientRect()),
    ),
  );
  const scroller = slot.querySelector(".kozmos-map-attribution-scroll");
  const whole = around([logo, line].filter(Boolean));
  const map = box(shell.getBoundingClientRect());
  const problems = [];
  const panel = shell.querySelector('[data-slot="map-shell-panel"]');
  const panelBox =
    panel && shown(panel) ? box(panel.getBoundingClientRect()) : null;
  const isSheet = panelBox && shell.dataset.panelPresentation === "bottom";
  const centred =
    isSheet &&
    Math.abs(panelBox.left + panelBox.right - map.left - map.right) <= 2;
  const sheet = centred ? panelBox : null;
  /** The sheet at one side of the map, which may cover them. */
  const sideSheet = isSheet && !centred ? panelBox : null;
  const edge = sheet ? sheet.top : map.bottom;
  const controls = [
    ...shell.querySelectorAll("button, input, a[href], [role=slider]"),
  ].filter(
    (control) =>
      shown(control) &&
      !control.closest(
        '[data-kozmos-attribution], [data-kozmos-map-status], [data-slot="map-shell-panel"]',
      ),
  );
  const named = (control) =>
    control.getAttribute("aria-label") ?? control.textContent.trim();
  const corners = shell.querySelector("[data-kozmos-bottom-controls]");
  if (corners && shown(corners) && corners.querySelector("button")) {
    const bottom = corners.getBoundingClientRect().bottom;
    const above = round(edge - bottom);
    // Beside a tablet's sheet with room for them, they stand at the map's foot.
    const beside = sheet && sheet.left - map.left > GAP;
    if (
      Math.abs(above - GAP) > 1 &&
      !(beside && Math.abs(map.bottom - bottom - GAP) <= 1)
    )
      problems.push(
        `the corner controls stand ${above} above the ${sheet ? "sheet" : "map's bottom"}, not ${GAP}`,
      );
  }
  let covered = 0;
  if (whole) {
    const above = round(edge - whole.bottom);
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
      // Where a control meets it, the control is on top and takes the press.
      for (const control of controls) {
        const over = box(control.getBoundingClientRect());
        if (apart(part, over) >= 0) continue;
        covered++;
        // The point of the overlap nearest the control's middle: at its edge a
        // rounded corner lets a press by.
        const within = (from, to, middle) =>
          Math.min(Math.max(middle, from + 0.5), to - 0.5);
        const x = within(
          Math.max(part.left, over.left),
          Math.min(part.right, over.right),
          (over.left + over.right) / 2,
        );
        const y = within(
          Math.max(part.top, over.top),
          Math.min(part.bottom, over.bottom),
          (over.top + over.bottom) / 2,
        );
        if (!takes(control, x, y))
          problems.push(
            `${name} takes the press on ${named(control)}, which it meets at ${round(x)}, ${round(y)}`,
          );
      }
      if (sideSheet && apart(part, sideSheet) < 0) {
        const x = Math.max(part.left, sideSheet.left) + 1;
        const y = Math.max(part.top, sideSheet.top) + 1;
        if (!takes(panel, x, y))
          problems.push(`${name} is drawn over the sheet`);
      } else if (panelBox && !sideSheet && apart(part, panelBox) < GAP - 1)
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
    // Their row spans the map: beside what it draws, a press is the map's.
    for (const x of [whole.left - 24, whole.right + 24]) {
      const y = (whole.top + whole.bottom) / 2;
      const at = document.elementFromPoint(x, y);
      if (at && slot.contains(at))
        problems.push(
          `their empty row takes the press at ${round(x)}, ${round(y)}, beside them`,
        );
    }
    if (logo && line && apart(logo, line) < 0)
      problems.push(`the logo overlaps the credits by ${-apart(logo, line)}`);
    const needs = items && round(items.right - items.left + 20);
    const room = map.right - map.left - 2 * GAP;
    if (
      line &&
      needs <= room &&
      scroller.scrollWidth > scroller.clientWidth + 1
    )
      problems.push(
        `the credits are cut to ${scroller.clientWidth} of ${needs}, on a map with ${room} for them`,
      );
  } else {
    // Not drawn, they keep their height: only with no room for them under a
    // top bar do they give way (decisions 58 and 246), never to a control.
    const top = Math.max(
      map.top,
      ...controls
        .filter((control) => !control.closest('[role="region"]'))
        .map((control) => control.getBoundingClientRect().bottom),
    );
    const needs = round(
      (shell.querySelector(".kozmos-map-attribution")?.getBoundingClientRect()
        .height ?? 0) +
        2 * GAP,
    );
    if (needs <= round(edge - top))
      problems.push(
        `they are not drawn, with room: ${needs} of ${round(edge - top)}`,
      );
  }
  return {
    width: round(map.right - map.left),
    logo,
    line,
    sheet,
    covered,
    controls: controls.map((control) => [
      named(control),
      box(control.getBoundingClientRect()),
    ]),
    problems,
  };
};

/**
 * Runs in the page. Holds the shell to a width, or gives its own back: with a
 * rule of the page's, since Vue writes a shell's own style back as it draws,
 * and a width set there would last one frame.
 */
export const holdWidth = (node, width) => {
  document.getElementById("held-width")?.remove();
  if (width === null) return;
  const rule = document.createElement("style");
  rule.id = "held-width";
  rule.textContent = `[data-panel-presentation] { width: ${width}px !important; max-width: none !important }`;
  document.head.append(rule);
};

/** Runs in the page. Each control's name and box, as `readCredits` lists them. */
export const controlBoxes = () => {
  const shell = document.querySelector("[data-panel-presentation]");
  const round = (value) => Math.round(value * 100) / 100;
  return [...shell.querySelectorAll("button, input, a[href], [role=slider]")]
    .filter(
      (node) =>
        node.checkVisibility({
          visibilityProperty: true,
          checkVisibilityCSS: true,
        }) &&
        !node.closest(
          '[data-kozmos-attribution], [data-kozmos-map-status], [data-slot="map-shell-panel"]',
        ),
    )
    .map((node) => {
      const r = node.getBoundingClientRect();
      return [
        node.getAttribute("aria-label") ?? node.textContent.trim(),
        {
          left: round(r.left),
          top: round(r.top),
          right: round(r.right),
          bottom: round(r.bottom),
        },
      ];
    });
};

/** Fails, naming `where`, on anything wrong with the logo and credits now. */
export async function assertCreditsRest(page, where) {
  const read = await page.evaluate(readCredits, GAP);
  assert.deepEqual(
    read.problems,
    [],
    `the logo and credits ${where}: ${read.problems.join("; ")} (${JSON.stringify({ logo: read.logo, line: read.line, sheet: read.sheet })})`,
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
  { widths = [320, 360, 390, 430, 460, 600, 768, 1000, 1280] } = {},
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
  const layouts = { read: 0, drawn: 0 };
  for (const width of widths) {
    await settled(() => shell.evaluate(holdWidth, width));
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
      assert.equal(read.width, width, `the shell is ${where}`);
      layouts.read++;
      if (read.logo || read.line) layouts.drawn++;
    }
    if (detents.length > 1) await settled(() => handle.press("Home"));
  }
  await settled(() => shell.evaluate(holdWidth, null));
  return layouts;
}
