/**
 * AdaptiveMapShell's top bar and controls column stay in the bands the shell
 * gives them (GAP-334).
 *
 * GAP-334 first gave each of the two scroll boxes room round it for the
 * shadows of what it holds: padding, taken back by negative margins. A scroll
 * box draws, takes presses and scrolls up to its padding box, so the room
 * reached past the band the shell had given it (review round 1 of #713). Its
 * border box ran 32px past the shell, and the shell's root clips
 * (`overflow: hidden`), which still makes it a scroll container: tabbing down
 * a column that scrolls scrolled the whole shell 32px, map and all. And while
 * the column scrolled, what scrolled drew over the search bar above it and
 * into the footer below, and a strip on each side took the map's presses.
 *
 * So, in the built package, with check-map-shadows' scenes
 * (map-shadows.fixture.tsx), in both directions:
 *
 *  (a) Focus, and scrollIntoView at each alignment, of every element the
 *      shell holds leaves the shell's root where it is.
 *  (b) While the controls column or the top bar scrolls, scrolled to its
 *      start, its middle and its end, nothing in it draws (its scroll box, its
 *      scrollbar, what it holds and their shadows) and nothing in it takes a
 *      press outside the band the shell publishes for it: its bounds in the
 *      layout snapshot's `occlusions`. Presses are tried 1, 6, 16 and 32px
 *      past each side, where they must reach something else.
 *  (c) The scroll mark lands before the overflow is drawn: a host made too
 *      short for its column, in one task, is never painted with the column
 *      overflowing a box that does not scroll.
 *  (d) FloorSelector's horizontal list scrolls in a box of its own with room
 *      for the chosen level's shadow, which reaches 1px past the surface
 *      below. That box takes no press past the surface, and while the levels
 *      scroll (the list made narrower than they are) it stays inside the
 *      surface's border: it, its scrollbar and what it holds.
 *
 * Chromium runs twice: with its headless overlay scrollbars, and with classic
 * ones that take room, as Windows and Linux draw them.
 *
 *   pnpm --filter "@kozmos-ds/react..." build
 *   node scripts/check-shell-bands.mjs                # Chromium
 *   ADAPTIVE_BROWSER=webkit node scripts/check-shell-bands.mjs
 *   ADAPTIVE_BROWSER=firefox node scripts/check-shell-bands.mjs
 */
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

const SCENES = [
  "story",
  "error",
  "narrow",
  "phone-slots",
  "side-slots",
  "column",
  "column-scrolling",
  "column-scrolling-slots",
  "top-bar-card",
  "top-bar-scrolling",
  "overlay",
  "browse-wide",
  "browse-phone",
];
// The scenes with a box that scrolls, and which.
const SCROLLING = {
  "column-scrolling": ["controls"],
  "column-scrolling-slots": ["controls"],
  "top-bar-scrolling": ["top-bar"],
};

const fixture = await buildReactFixture("map-shadows.fixture.tsx");
const chromium = (process.env.ADAPTIVE_BROWSER ?? "chromium") === "chromium";
const failures = [];
let elementsTried = 0;
let boxesRead = 0;

for (const scrollbars of chromium ? [false, true] : [false]) {
  const browser = await launchFixtureBrowser({ scrollbars });
  const run = scrollbars
    ? "classic scrollbars"
    : chromium
      ? "overlay scrollbars"
      : "its own scrollbars";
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
    const render = async (scene, dir) => {
      await page.evaluate(
        ({ scene, dir }) => window.renderScene(scene, dir, "light"),
        { scene, dir },
      );
      await settleLayout(page);
      await page.waitForTimeout(100);
      await settleLayout(page);
    };

    for (const scene of SCENES)
      for (const dir of ["ltr", "rtl"]) {
        const where = `${scene} ${dir}, ${run}`;
        await render(scene, dir);

        // (a) Nothing the shell holds scrolls the shell.
        const moved = await page.evaluate(() => {
          const shell = [
            ...document.querySelectorAll("[data-map-status]"),
          ].find((node) => node.getBoundingClientRect().width > 0);
          const name = (node) => {
            const label =
              node.getAttribute("aria-label") ??
              node.getAttribute("data-testid") ??
              node.textContent?.trim().slice(0, 24) ??
              "";
            return `<${node.tagName.toLowerCase()}${label ? ` "${label}"` : ""}>`;
          };
          const reset = () => {
            shell.scrollTop = 0;
            shell.scrollLeft = 0;
            window.scrollTo(0, 0);
          };
          const offset = () =>
            Math.abs(shell.scrollTop) > 0.5 || Math.abs(shell.scrollLeft) > 0.5
              ? `${shell.scrollLeft.toFixed(0)}px across, ${shell.scrollTop.toFixed(0)}px down`
              : null;
          const out = [];
          const all = [...shell.querySelectorAll("*")].filter(
            (node) =>
              node.checkVisibility?.({ checkVisibilityCSS: true }) ??
              node.getClientRects().length > 0,
          );
          const focusable = all.filter(
            (node) =>
              node.tabIndex >= 0 &&
              !node.closest("[inert]") &&
              !node.matches(":disabled"),
          );
          for (const node of focusable) {
            reset();
            node.focus();
            const by = offset();
            if (by) out.push(`focus on ${name(node)} scrolls the shell ${by}`);
            node.blur();
          }
          for (const node of all)
            for (const align of ["start", "center", "end", "nearest"]) {
              reset();
              node.scrollIntoView({
                block: align,
                inline: align,
                behavior: "instant",
              });
              const by = offset();
              if (by)
                out.push(
                  `scrollIntoView(${align}) of ${name(node)} scrolls the shell ${by}`,
                );
            }
          reset();
          return { tried: all.length, moved: out };
        });
        elementsTried += moved.tried;
        for (const line of moved.moved.slice(0, 4))
          failures.push(`${where}: ${line}`);
        if (moved.moved.length > 4)
          failures.push(
            `${where}: and ${moved.moved.length - 4} more that scroll the shell`,
          );

        // (b) A box that scrolls stays in its band.
        const kinds = SCROLLING[scene];
        let banded = [];
        if (kinds) {
          // (a) scrolled boxes inside the shell into view: back to their starts.
          await page.evaluate(() => {
            for (const node of document.querySelectorAll("[data-map-status] *"))
              node.scrollTo({ top: 0, left: 0, behavior: "instant" });
          });
          await settleLayout(page);
          banded = await page.evaluate(async (kinds) => {
            const shell = [
              ...document.querySelectorAll("[data-map-status]"),
            ].find((node) => node.getBoundingClientRect().width > 0);
            const layout = window.mapLayout;
            const origin = shell.getBoundingClientRect();
            const panel = shell.querySelector('[data-slot="map-shell-panel"]');
            const scrollsIn = (node) => {
              const style = getComputedStyle(node);
              return /auto|scroll/.test(
                `${style.overflowX} ${style.overflowY}`,
              );
            };
            const overflows = (node) =>
              node.scrollHeight > node.clientHeight + 1 ||
              node.scrollWidth > node.clientWidth + 1;
            // The outermost boxes in the shell that scroll, the panel's aside.
            const boxes = [...shell.querySelectorAll("*")].filter((node) => {
              if (panel?.contains(node) || !scrollsIn(node) || !overflows(node))
                return false;
              for (
                let up = node.parentElement;
                up && up !== shell;
                up = up.parentElement
              )
                if (scrollsIn(up)) return false;
              return true;
            });
            const bands = (layout?.occlusions ?? [])
              .filter(({ kind }) => kinds.includes(kind))
              .map(({ kind, bounds }) => ({
                kind,
                left: origin.left + bounds.x,
                top: origin.top + bounds.y,
                right: origin.left + bounds.x + bounds.width,
                bottom: origin.top + bounds.y + bounds.height,
              }));
            const overlap = (a, b) =>
              Math.max(
                0,
                Math.min(a.right, b.right) - Math.max(a.left, b.left),
              ) *
              Math.max(
                0,
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
              );
            const name = (node) => {
              const label =
                node.getAttribute("aria-label") ??
                node.getAttribute("role") ??
                node.textContent?.trim().slice(0, 20) ??
                "";
              return `<${node.tagName.toLowerCase()}${label ? ` "${label}"` : ""}>`;
            };
            const reach = (node) => {
              const out = { top: 0, right: 0, bottom: 0, left: 0 };
              const shadow = getComputedStyle(node).boxShadow;
              if (!shadow || shadow === "none") return out;
              for (const layer of shadow.split(/,(?![^(]*\))/)) {
                if (layer.includes("inset")) continue;
                const [x = 0, y = 0, blur = 0, spread = 0] = layer
                  .replace(
                    /(rgba?|color|oklch|oklab|lab|lch|hsla?)\([^)]*\)/g,
                    "",
                  )
                  .trim()
                  .split(/\s+/)
                  .map(parseFloat)
                  .filter(Number.isFinite);
                if (blur <= 0 && spread <= 0) continue;
                out.top = Math.max(out.top, blur + spread - y);
                out.right = Math.max(out.right, blur + spread + x);
                out.bottom = Math.max(out.bottom, blur + spread + y);
                out.left = Math.max(out.left, blur + spread - x);
              }
              return out;
            };
            // What a node draws: its border box and its shadow, cut by every
            // box between it and the shell that clips.
            const drawn = (node, own) => {
              const r = node.getBoundingClientRect();
              const s = own
                ? { top: 0, right: 0, bottom: 0, left: 0 }
                : reach(node);
              const area = {
                left: r.left - s.left,
                top: r.top - s.top,
                right: r.right + s.right,
                bottom: r.bottom + s.bottom,
              };
              for (
                let clip = node.parentElement;
                clip && clip !== shell;
                clip = clip.parentElement
              ) {
                const style = getComputedStyle(clip);
                if (
                  style.overflowX === "visible" &&
                  style.overflowY === "visible"
                )
                  continue;
                const c = clip.getBoundingClientRect();
                area.left = Math.max(
                  area.left,
                  c.left + parseFloat(style.borderLeftWidth),
                );
                area.top = Math.max(
                  area.top,
                  c.top + parseFloat(style.borderTopWidth),
                );
                area.right = Math.min(
                  area.right,
                  c.right - parseFloat(style.borderRightWidth),
                );
                area.bottom = Math.min(
                  area.bottom,
                  c.bottom - parseFloat(style.borderBottomWidth),
                );
              }
              return area.right - area.left > 0.5 &&
                area.bottom - area.top > 0.5
                ? area
                : null;
            };
            const past = (area, band) =>
              [
                ["above", band.top - area.top],
                ["below", area.bottom - band.bottom],
                ["left of", band.left - area.left],
                ["right of", area.right - band.right],
              ].filter(([, by]) => by > 0.5);
            const frame = () =>
              new Promise((done) =>
                requestAnimationFrame(() => requestAnimationFrame(done)),
              );
            const out = { boxes: boxes.length, problems: [] };
            for (const box of boxes) {
              const band = bands
                .map((b) => [overlap(b, box.getBoundingClientRect()), b])
                .sort((a, b) => b[0] - a[0])[0]?.[1];
              if (!band) {
                out.problems.push(
                  `${name(box)} scrolls, but the snapshot gives no band for it`,
                );
                continue;
              }
              const vertical = box.scrollHeight > box.clientHeight + 1;
              const span = vertical
                ? box.scrollHeight - box.clientHeight
                : box.scrollWidth - box.clientWidth;
              const sign =
                !vertical && getComputedStyle(box).direction === "rtl" ? -1 : 1;
              for (const [at, to] of [
                ["at its start", 0],
                ["scrolled halfway", span / 2],
                ["at its end", span],
              ]) {
                box.scrollTo(
                  vertical
                    ? { top: to, behavior: "instant" }
                    : { left: sign * to, behavior: "instant" },
                );
                await frame();
                const seen = new Set();
                const note = (line) => {
                  if (!seen.has(line)) out.problems.push(line);
                  seen.add(line);
                };
                const own = drawn(box, true);
                for (const [side, by] of own ? past(own, band) : [])
                  note(
                    `${band.kind}, ${at}: its scroll box ${name(box)} reaches ${by.toFixed(1)}px ${side} its band`,
                  );
                for (const node of box.querySelectorAll("*")) {
                  if (node.getClientRects().length === 0) continue;
                  const area = drawn(node, false);
                  for (const [side, by] of area ? past(area, band) : [])
                    note(
                      `${band.kind}, ${at}: ${name(node)} draws ${by.toFixed(1)}px ${side} its band`,
                    );
                }
                const edge = origin;
                for (const distance of [1, 6, 16, 32])
                  for (const share of [0.1, 0.3, 0.5, 0.7, 0.9]) {
                    const x = band.left + (band.right - band.left) * share;
                    const y = band.top + (band.bottom - band.top) * share;
                    for (const [side, px, py] of [
                      ["above", x, band.top - distance],
                      ["below", x, band.bottom + distance],
                      ["left of", band.left - distance, y],
                      ["right of", band.right + distance, y],
                    ]) {
                      if (
                        px < edge.left ||
                        px > edge.right - 1 ||
                        py < edge.top ||
                        py > edge.bottom - 1
                      )
                        continue;
                      const hit = document.elementFromPoint(px, py);
                      if (hit && (hit === box || box.contains(hit)))
                        note(
                          `${band.kind}, ${at}: ${name(hit)} takes a press ${distance}px ${side} its band`,
                        );
                    }
                  }
              }
              box.scrollTo({ top: 0, left: 0, behavior: "instant" });
            }
            return out;
          }, kinds);
          boxesRead += banded.boxes ?? 0;
          if (!banded.boxes)
            failures.push(`${where}: no ${kinds.join(" or ")} box scrolls`);
          for (const line of (banded.problems ?? []).slice(0, 8))
            failures.push(`${where}: ${line}`);
          if (banded.problems?.length > 8)
            failures.push(
              `${where}: and ${banded.problems.length - 8} more past the band`,
            );
        }
        const problems =
          moved.moved.length +
          (banded.problems?.length ?? 0) +
          (kinds && !banded.boxes ? 1 : 0);
        console.log(
          `${problems ? "FAIL" : "ok  "}  ${where}: ${moved.tried} element(s) focused and scrolled into view, ${moved.moved.length} scrolled the shell${kinds ? `; ${banded.boxes ?? 0} box(es) that scroll, ${banded.problems?.length ?? 0} past the band` : ""}`,
        );
      }

    // (d) The floor list's own scroll box stays in its surface.
    for (const dir of ["ltr", "rtl"]) {
      await render("column", dir);
      const list = await page.evaluate(async () => {
        // The horizontal list: the floor group that lays its levels in a row.
        const group = [
          ...document.querySelectorAll(
            '[role="group"][aria-label="Floor selector"]',
          ),
        ].find((node) => {
          const levels = [...node.querySelectorAll("button[aria-pressed]")];
          return (
            levels.length > 1 &&
            Math.abs(
              levels[0].getBoundingClientRect().top -
                levels[1].getBoundingClientRect().top,
            ) < 1
          );
        });
        const frame = () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(done)),
          );
        const out = { read: 0, problems: [] };
        if (!group) {
          out.problems.push("no horizontal floor list was found");
          return out;
        }
        const scrollers = [...group.querySelectorAll("*")].filter((node) =>
          /auto|scroll/.test(getComputedStyle(node).overflowX),
        );
        const inside = () => {
          const r = group.getBoundingClientRect();
          const style = getComputedStyle(group);
          return {
            left: r.left + parseFloat(style.borderLeftWidth),
            top: r.top + parseFloat(style.borderTopWidth),
            right: r.right - parseFloat(style.borderRightWidth),
            bottom: r.bottom - parseFloat(style.borderBottomWidth),
          };
        };
        const presses = (state) => {
          const r = group.getBoundingClientRect();
          for (const share of [0.2, 0.5, 0.8]) {
            const x = r.left + (r.right - r.left) * share;
            for (const [side, y] of [
              ["above", r.top - 0.5],
              ["below", r.bottom + 0.5],
            ]) {
              const hit = document.elementFromPoint(x, y);
              if (hit && scrollers.some((s) => s === hit || s.contains(hit)))
                out.problems.push(
                  `${state}: its scroll box takes a press 0.5px ${side} the surface`,
                );
            }
          }
        };
        presses("fitting");
        group.style.maxWidth = "90px";
        await frame();
        const scrolling = scrollers.filter(
          (node) => node.scrollWidth > node.clientWidth + 1,
        );
        if (scrolling.length === 0)
          out.problems.push("made 90px wide, the levels do not scroll");
        const box = inside();
        for (const scroller of scrolling)
          for (const at of [0, 0.5, 1]) {
            const span = scroller.scrollWidth - scroller.clientWidth;
            const sign =
              getComputedStyle(scroller).direction === "rtl" ? -1 : 1;
            scroller.scrollTo({ left: sign * span * at, behavior: "instant" });
            await frame();
            out.read += 1;
            const r = scroller.getBoundingClientRect();
            for (const [side, by] of [
              ["above", box.top - r.top],
              ["below", r.bottom - box.bottom],
              ["left of", box.left - r.left],
              ["right of", r.right - box.right],
            ])
              if (by > 0.5)
                out.problems.push(
                  `scrolling: its scroll box, and its scrollbar, reach ${by.toFixed(1)}px ${side} the surface's inside`,
                );
          }
        presses("scrolling");
        group.style.maxWidth = "";
        return out;
      });
      const where = `floor list ${dir}, ${run}`;
      for (const line of [...new Set(list.problems)])
        failures.push(`${where}: ${line}`);
      console.log(
        `${list.problems.length ? "FAIL" : "ok  "}  ${where}: ${list.read} scroll position(s) read, ${new Set(list.problems).size} problem(s)`,
      );
    }

    // (c) The mark lands before the overflow is drawn.
    for (const dir of ["ltr", "rtl"]) {
      await render("column", dir);
      const timing = await page.evaluate(async () => {
        const shell = [...document.querySelectorAll("[data-map-status]")].find(
          (node) => node.getBoundingClientRect().width > 0,
        );
        const box = shell.querySelector(
          '[role="region"][aria-label="Map controls"]',
        );
        // The box the column scrolls in: the region, or the box round it.
        let scroller = box;
        while (
          scroller &&
          scroller !== shell &&
          !scroller.matches(".kozmos-map-shell-room")
        )
          scroller = scroller.parentElement;
        if (!scroller || scroller === shell) scroller = box;
        // Drawn past its box: it overflows, and does not scroll.
        const unmarkedOverflow = () =>
          getComputedStyle(scroller).overflowY === "visible" &&
          scroller.scrollHeight > scroller.clientHeight + 1;
        const before = unmarkedOverflow();
        let frames = 0;
        let painted = 0;
        let marked = false;
        const seenUnmarked = [];
        let running = true;
        // Each frame posts a message from its animation callbacks; the
        // message is handled in a task after the frame is painted, so what it
        // reads is what that frame drew. The host shrinks in such a task too,
        // with no other message on its way: a timer could shrink it between a
        // frame and its message, which then read a column no frame had drawn
        // (WebKit, one run in four).
        await new Promise((done) => {
          let shrunk = false;
          const tick = () => {
            if (!running) return;
            frames += 1;
            const channel = new MessageChannel();
            channel.port1.onmessage = () => {
              painted += 1;
              if (unmarkedOverflow()) seenUnmarked.push(frames);
              if (scroller.hasAttribute("data-scrolls")) marked = true;
              if (shrunk || painted < 3 || painted !== frames) return;
              shrunk = true;
              shell.style.height = "300px";
              setTimeout(done, 600);
            };
            channel.port2.postMessage(0);
            requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
        });
        running = false;
        return { before, frames, painted, marked, seenUnmarked };
      });
      const where = `column made too short for it ${dir}, ${run}`;
      const problems = [];
      if (timing.before)
        problems.push("the column overflowed before the host shrank");
      if (!timing.marked)
        problems.push("the column was never marked as it scrolls");
      if (timing.painted < 5)
        problems.push(`only ${timing.painted} frame(s) were painted`);
      for (const frame of timing.seenUnmarked)
        problems.push(
          `frame ${frame} was painted with the column overflowing a box that does not scroll`,
        );
      for (const line of problems) failures.push(`${where}: ${line}`);
      console.log(
        `${problems.length ? "FAIL" : "ok  "}  ${where}: ${timing.painted} frame(s) painted, ${timing.seenUnmarked.length} with the overflow unmarked${timing.marked ? ", marked" : ""}`,
      );
    }
  } finally {
    await browser.close();
  }
}

if (failures.length) {
  console.log(`\n${failures.length} problem(s):`);
  for (const failure of failures) console.log(`  ${failure}`);
  process.exit(1);
}
console.log(
  `\nPASS GAP-334: across ${SCENES.length} scenes, both directions${chromium ? ", overlay and classic scrollbars" : ""}: focus and scrollIntoView of ${elementsTried} elements never scrolled the shell; ${boxesRead} top bar or column box(es) that scroll stayed in their bands, drawing and presses; the scroll mark landed before any frame drew the overflow; and the horizontal floor list's scroll box stayed in its surface`,
);
