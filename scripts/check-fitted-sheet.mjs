import assert from "node:assert/strict";
import {
  buildReactFixture,
  launchFixtureBrowser,
} from "./lib/built-react-fixture.mjs";

// A bottom sheet fitted to its content (`panelDetents` with "content") is as
// tall as what it holds: its content's scroll height. AICompanionPanel fills
// its panel (`height: 100%`, GAP-124), so its height was the box's own, and
// the sheet was fitted to itself:
// - in standards mode, in every engine, it kept whatever height it was first
//   measured at, which depended on where the sheet came from, and it did not
//   grow with the conversation;
// - in WebKit in quirks mode, as check-panel-spacing's page loads, the part's
//   `100%` resolves against the panel rather than the content box, so it read
//   the grip's row (or the content's top padding) more at every measurement.
//   Each taller sheet changed the shell's `--kozmos-map-inset-*`, the shell's
//   observer on its own style measured again without waiting for a frame, and
//   in about 45 ms the sheet reached the large detent and its grip went.
// The shell now reads such a part as content with a height of its own, laid
// out unstretched, and fits the sheet to that: its header, its whole
// conversation and its input. This renders that, and a list, which has a
// height of its own, in both document modes, with and without a grip, in
// both directions, and waits for the sheet to come to rest.
const SHELL = 800;
const COLLAPSED = Math.min(Math.max(SHELL * 0.2, 112), SHELL * 0.4);
const LARGE = SHELL * 0.94;

/**
 * Renders with `act` and waits for the sheet to come to rest: its height and
 * whether it draws a grip unchanged for 3 frames and 150 ms, counted from the
 * last change or from when `act` returned, with the sheet's own transitions
 * ended. Read before `act`, then on every frame, every 50 ms, and on every
 * mutation in the shell, so a sheet that resizes between frames is seen at
 * each step. The limit is on a timer, and a Node timer 5 s past it gives up on
 * a page that has stopped answering. Resolves `{ settled, why, heights,
 * timeline }`: `heights` is every height the sheet took after `act`.
 */
async function sheetSettled(page, act, { limit = 10_000 } = {}) {
  const watch = await page.evaluateHandle((limit) => {
    const t0 = performance.now();
    const at = () => Math.round(performance.now() - t0);
    const read = () => {
      const panel = document.querySelector("aside");
      if (!panel || panel.hidden) return null;
      return {
        height: Math.round(panel.getBoundingClientRect().height * 100) / 100,
        grip: panel.querySelector(".kozmos-map-sheet-grip") !== null,
      };
    };
    const show = (reading) =>
      reading === null
        ? "no sheet"
        : `${reading.height}${reading.grip ? "" : " (no grip)"}`;
    const same = (a, b) =>
      a === b ||
      (a !== null &&
        b !== null &&
        Math.abs(a.height - b.height) < 0.05 &&
        a.grip === b.grip);
    let last = read();
    const timeline = [`0 ms ${show(last)}`];
    const heights = [];
    let armed = false;
    let quietSince = t0;
    let still = 0;
    let frames = 0;
    let done = false;
    let resolve;
    const result = new Promise((settle) => (resolve = settle));
    const running = () =>
      document
        .querySelector("aside")
        ?.getAnimations()
        .some((animation) => animation.playState === "running") ?? false;
    const finish = (settled, why) => {
      if (done) return;
      done = true;
      observer.disconnect();
      clearInterval(timer);
      timeline.push(`${at()} ms, ${frames} frames`);
      const lines =
        timeline.length <= 14
          ? timeline
          : [
              ...timeline.slice(0, 6),
              `… ${timeline.length - 12} more`,
              ...timeline.slice(-6),
            ];
      resolve({
        settled,
        why,
        reading: last,
        heights,
        timeline: lines.join(", "),
      });
    };
    const sample = (via, onFrame) => {
      if (done) return;
      const now = performance.now();
      const value = read();
      const animating = running();
      if (!same(value, last)) {
        timeline.push(`${at()} ms f${frames} ${via} ${show(value)}`);
        if (value !== null) heights.push(value.height);
        last = value;
        quietSince = now;
        still = 0;
      } else if (animating) {
        quietSince = now;
        still = 0;
      } else if (onFrame) still++;
      if (armed && last !== null && still >= 3 && now - quietSince >= 150)
        finish(true, "");
    };
    const observer = new MutationObserver(() => sample("mutation", false));
    observer.observe(document.getElementById("root"), {
      subtree: true,
      childList: true,
      attributes: true,
    });
    const timer = setInterval(() => sample("timer", false), 50);
    const frame = () => {
      if (done) return;
      frames++;
      sample("frame", true);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    return {
      arm() {
        armed = true;
        quietSince = performance.now();
        still = 0;
        timeline.push(`${at()} ms act done`);
        setTimeout(
          () =>
            finish(
              false,
              last === null
                ? "never drew a sheet"
                : `was still changing ${limit} ms on`,
            ),
          limit,
        );
        return result;
      },
      stop() {
        done = true;
      },
    };
  }, limit);
  let timer;
  try {
    await act();
    return await Promise.race([
      watch.evaluate((watching) => watching.arm()),
      new Promise((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new Error(
                `${limit + 5000} ms on, the page had not answered: its main thread may be hung`,
              ),
            ),
          limit + 5000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timer);
    watch
      .evaluate((watching) => watching.stop())
      .then(() => watch.dispose())
      .catch(() => {});
  }
}

/**
 * The sheet as it rests, and the height the definition gives it: what it
 * holds, read from the layout of its children rather than from the content
 * box, with the content's padding, the panel's border and the grip's row,
 * between collapsed and large. The assistant's own height is its header, its
 * thread's whole conversation and its input, stacked.
 */
const measureSheet = (page) =>
  page.evaluate(
    ({ collapsed, large }) => {
      const panel = document.querySelector("aside");
      const scroller = panel.querySelector("[data-kozmos-scroller]");
      const style = getComputedStyle(scroller);
      const padTop = parseFloat(style.paddingTop) || 0;
      const padBottom = parseFloat(style.paddingBottom) || 0;
      const handle = panel.querySelector('[role="slider"]');
      const box = (node) => node.getBoundingClientRect();
      const part = scroller.querySelector('[role="region"]');
      let own;
      let fills = null;
      let threadShown = null;
      let leftover = [];
      if (part) {
        // The shell reads the part, and its column's children with a
        // percentage basis, with `!important` styles of its own, and puts
        // their own back: React writes none, so any left is the shell's.
        leftover = [part, ...part.children]
          .map((node) => node.getAttribute("style") ?? "")
          .filter((style) => style.includes("important"));
        own = 0;
        for (const child of part.children) {
          // With its margins: in quirks mode the input's form keeps the
          // 16px below it that browsers give a form there.
          const childStyle = getComputedStyle(child);
          own +=
            (parseFloat(childStyle.marginTop) || 0) +
            (parseFloat(childStyle.marginBottom) || 0);
          // The thread: the log, in the box decision 261 floats its jump
          // control in.
          const log = child.matches('[role="log"]')
            ? child
            : child.querySelector(':scope > [role="log"]');
          if (!log) {
            // A list of the product's own is as tall as the product made it:
            // in quirks mode WebKit draws the part past its box (below), and
            // the list grows into that room.
            own += child.matches("[data-product-list]")
              ? parseFloat(child.style.height)
              : box(child).height;
            continue;
          }
          // The conversation's end, wherever the thread's box ends.
          const threadStyle = getComputedStyle(log);
          const items = [...log.children];
          const end = items.length
            ? box(items[items.length - 1]).bottom -
              (box(log).top + log.clientTop) +
              log.scrollTop +
              (parseFloat(threadStyle.paddingBottom) || 0)
            : (parseFloat(threadStyle.paddingTop) || 0) +
              (parseFloat(threadStyle.paddingBottom) || 0);
          own += end + child.offsetHeight - log.clientHeight;
          threadShown = log.scrollHeight <= log.clientHeight + 1;
        }
        // The part fills the box the sheet gives it.
        const content = box(scroller);
        const top = content.top + scroller.clientTop + padTop;
        const bottom =
          content.top + scroller.clientTop + scroller.clientHeight - padBottom;
        fills = {
          top: Math.round((box(part).top - top) * 100) / 100,
          bottom: Math.round((box(part).bottom - bottom) * 100) / 100,
          // The panel itself never scrolls the assistant: its thread does.
          scrolls: scroller.scrollHeight > scroller.clientHeight + 1,
        };
      } else own = box(scroller.querySelector("[data-fitted-list]")).height;
      const border = panel.offsetHeight - panel.clientHeight;
      const grip = handle ? box(handle).height : 0;
      const wanted = Math.min(
        Math.max(padTop + own + padBottom + border + grip, collapsed),
        large,
      );
      return {
        height: box(panel).height,
        grip: panel.querySelector(".kozmos-map-sheet-grip") !== null,
        detents: handle ? Number(handle.getAttribute("aria-valuemax")) + 1 : 1,
        wanted: Math.round(wanted * 100) / 100,
        fills,
        threadShown,
        leftover,
      };
    },
    { collapsed: COLLAPSED, large: LARGE },
  );

const fixture = await buildReactFixture("fitted-sheet.fixture.tsx");
const browser = await launchFixtureBrowser();
const failures = [];
let checked = 0;
let mounted = 0;
try {
  for (const mode of ["standards", "quirks"]) {
    const errors = [];
    const open = async () => {
      const page = await browser.newPage({
        viewport: { width: 1000, height: 900 },
        reducedMotion: "reduce",
      });
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setContent(
        mode === "standards"
          ? '<!doctype html><div id="root"></div>'
          : '<div id="root"></div>',
      );
      assert.equal(
        await page.evaluate(() => document.compatMode),
        mode === "standards" ? "CSS1Compat" : "BackCompat",
        `the ${mode} page's mode`,
      );
      await page.addStyleTag({ content: fixture.css });
      await page.addScriptTag({ content: fixture.code });
      return page;
    };
    const page = await open();
    let instances = 0;
    const render = (config) =>
      page.evaluate((config) => window.renderFittedSheet(config), config);
    // `steps` render one after another into the same shell; the last is
    // the one checked.
    const check = async (name, steps, { wantsGrip }) => {
      checked++;
      let rested;
      for (const step of steps) {
        rested = await sheetSettled(page, () => render(step));
        if (!rested.settled) break;
      }
      const where = `${mode}, ${name}`;
      if (!rested.settled) {
        failures.push(`${where}: the sheet ${rested.why}: ${rested.timeline}`);
        return null;
      }
      const sheet = await measureSheet(page);
      const problems = [];
      const grew = rested.heights.filter(
        (height, index) => index > 0 && height > rested.heights[index - 1],
      ).length;
      if (grew > 2)
        problems.push(
          `it ran away, growing ${grew} times before it rested at ${sheet.height}`,
        );
      if (sheet.grip !== wantsGrip)
        problems.push(
          wantsGrip
            ? `it drew no grip, with a second detent offered (${sheet.detents} detent${sheet.detents === 1 ? "" : "s"} left)`
            : "it drew a grip with one detent",
        );
      if (Math.abs(sheet.height - sheet.wanted) > 1.5)
        problems.push(
          `it rests at ${sheet.height}, where what it holds needs ${sheet.wanted}`,
        );
      if (sheet.leftover.length)
        problems.push(
          `the shell's reading left its style behind: ${JSON.stringify(sheet.leftover)}`,
        );
      if (sheet.threadShown === false && sheet.wanted < LARGE - 0.5)
        problems.push("its thread scrolls, so the sheet does not fit it");
      if (sheet.threadShown === true && sheet.wanted >= LARGE - 0.5)
        problems.push("at large its thread shows the whole conversation");
      // In WebKit in quirks mode the part is drawn as tall as the panel's
      // inside at every detent, past the content box: a quirks-mode layout
      // the fit no longer reads, and none a standards page has.
      if (
        mode === "standards" &&
        sheet.fills &&
        (Math.abs(sheet.fills.top) > 1 ||
          Math.abs(sheet.fills.bottom) > 1 ||
          sheet.fills.scrolls)
      )
        problems.push(
          `the assistant does not fill its box: ${JSON.stringify(sheet.fills)}`,
        );
      if (problems.length)
        failures.push(
          `${where}: ${problems.join("; ")}. Its heights: ${rested.timeline}`,
        );
      return sheet;
    };
    for (const content of ["assistant", "list"])
      for (const grip of [true, false])
        for (const rtl of [false, true])
          await check(
            `${content}, ${grip ? "grip" : "no grip"}, ${rtl ? "RTL" : "LTR"}`,
            [{ content, grip, rtl, rows: 8, instance: `fresh-${++instances}` }],
            { wantsGrip: grip },
          );
    // From mount: the sheet is never a frame taller than where it rests. The
    // shell read what it holds in its first layout, padded 16 above and 16
    // below, then drew its grip in place of the first and, round the
    // assistant, nothing in place of the second: the sheet was 28 too tall
    // with the assistant and 16 with a list, until an observer read it again,
    // which is drawn in a later task, often after a frame. Each mounts in a
    // page of its own, as an app's first screen does, so `heights` is every
    // height since there was no sheet; and a mutation reads what was drawn,
    // whether or not a frame came between.
    for (const [name, config] of [
      ["assistant, grip, one turn", { content: "assistant", grip: true }],
      [
        "assistant, grip, three turns",
        { content: "assistant", grip: true, turns: 3 },
      ],
      [
        "assistant, grip, one turn and a long reply",
        { content: "assistant", grip: true, more: true },
      ],
      ["assistant, no grip", { content: "assistant", grip: false }],
      ["list, grip", { content: "list", grip: true, rows: 8 }],
      ["list, no grip", { content: "list", grip: false, rows: 8 }],
    ]) {
      checked++;
      mounted++;
      const where = `${mode}, from mount, ${name}`;
      const fresh = await open();
      const rested = await sheetSettled(fresh, () =>
        fresh.evaluate((config) => window.renderFittedSheet(config), {
          rtl: false,
          instance: "mount",
          ...config,
        }),
      );
      if (rested.settled) {
        const { height } = await measureSheet(fresh);
        const over = rested.heights.filter((taken) => taken > height + 0.5);
        if (over.length)
          failures.push(
            `${where}: it was ${over.join(", ")} before it rested at ${height}: ${rested.timeline}`,
          );
        if (!rested.heights.length)
          failures.push(
            `${where}: no height was seen, so the case proves nothing`,
          );
      } else
        failures.push(`${where}: the sheet ${rested.why}: ${rested.timeline}`);
      await fresh.close();
    }
    // A content a few pixels taller than the collapsed sheet, the two on
    // offer: without the shell's top padding, which the grip replaces, it is
    // no taller, so the grip went; the padding came back, it was taller, and
    // so did the grip, for as long as the page was open.
    await check(
      "list of 135, the content and collapsed detents, LTR",
      [
        {
          content: "list",
          grip: true,
          collapses: true,
          rtl: false,
          rows: 3,
          rowHeight: 45,
          instance: `near-${++instances}`,
        },
      ],
      { wantsGrip: true },
    );
    // Where the sheet came from does not decide where it fits.
    for (const content of ["assistant", "list"])
      for (const from of ["large", "medium"]) {
        const instance = `from-${++instances}`;
        await check(
          `${content}, grip, LTR, fitted after resting at ${from}`,
          [
            {
              content,
              grip: true,
              rtl: false,
              rows: 8,
              instance,
              detent: from,
            },
            { content, grip: true, rtl: false, rows: 8, instance },
          ],
          { wantsGrip: true },
        );
      }
    // Past either end of the fit the part still fills the sheet: at the
    // collapsed floor with no conversation at all, and at large, where the
    // fitted detent is the large one and only the thread scrolls.
    await check(
      "assistant, grip, LTR, its header alone, at the collapsed floor",
      [
        {
          content: "assistant",
          grip: true,
          rtl: false,
          bare: true,
          instance: `bare-${++instances}`,
        },
      ],
      { wantsGrip: true },
    );
    await check(
      "assistant, grip, LTR, twelve turns, at large",
      [
        {
          content: "assistant",
          grip: true,
          rtl: false,
          turns: 12,
          instance: `long-${++instances}`,
        },
      ],
      { wantsGrip: false },
    );
    // A height the product gives the thread does nothing in the panel,
    // where it takes the room it is left (flex-1), so the sheet is fitted
    // to its whole conversation all the same.
    await check(
      "assistant, grip, LTR, three turns, the thread given h-64",
      [
        {
          content: "assistant",
          grip: true,
          rtl: false,
          turns: 3,
          threadClassName: "h-64",
          instance: `height-${++instances}`,
        },
      ],
      { wantsGrip: true },
    );
    // A list of the product's own in the assistant, a column item that
    // grows with a height of its own: the shell reads it at that height, as
    // the sheet lays it out. It holds only the log its part marks.
    await check(
      "assistant, grip, LTR, a list of the product's own, 256 tall, holding 480",
      [
        {
          content: "assistant",
          grip: true,
          rtl: false,
          list: true,
          rows: 12,
          instance: `list-${++instances}`,
        },
      ],
      { wantsGrip: true },
    );
    // A transition the product gives the log and its box (`transition: all`
    // on every box, and `interpolate-size` letting `auto` move, in Chromium)
    // never runs in the shell's reading, or as it puts their styles back: a
    // turn that overflows the log before the sheet grows has it held.
    {
      const style = await page.addStyleTag({
        content:
          ':root { interpolate-size: allow-keywords } [role="log"], :has(> [role="log"]) { transition: all 300ms }',
      });
      await check(
        "assistant, grip, LTR, from one turn to three, the log given a transition",
        [
          {
            content: "assistant",
            grip: true,
            rtl: false,
            turns: 1,
            instance: `transition-${++instances}`,
          },
          {
            content: "assistant",
            grip: true,
            rtl: false,
            turns: 3,
            instance: `transition-${instances}`,
          },
        ],
        { wantsGrip: true },
      );
      await style.evaluate((node) => node.remove());
    }
    // A fade the product runs on the log goes on through the shell's
    // reading, which a class on the thread's box sets off, the log held.
    {
      checked++;
      const style = await page.addStyleTag({
        content:
          '[role="log"] { transition: opacity 600ms linear } .kz-dim > [role="log"] { opacity: 0.2 }',
      });
      const instance = `fade-${++instances}`;
      const config = {
        content: "assistant",
        grip: true,
        rtl: false,
        turns: 14,
        instance,
      };
      await sheetSettled(page, () => render(config));
      const opacity = await page.evaluate(async (config) => {
        window.renderFittedSheet({ ...config, threadClassName: "kz-dim" });
        await new Promise((done) => setTimeout(done, 150));
        return Number(
          getComputedStyle(document.querySelector('aside [role="log"]'))
            .opacity,
        );
      }, config);
      if (!(opacity > 0.25 && opacity < 0.99))
        failures.push(
          `${mode}, assistant, a fade of the product's own on the log: ${opacity} at 150 ms of 600, where the shell's reading cut it short`,
        );
      await style.evaluate((node) => node.remove());
    }
    // Drawn at a scale: the sheet is fitted in layout's pixels, which the
    // page draws at 0.9, and comes to rest.
    {
      checked++;
      const config = { content: "assistant", grip: true, rtl: false, turns: 3 };
      await sheetSettled(page, () =>
        render({ ...config, instance: `plain-${++instances}` }),
      );
      const plain = (await measureSheet(page)).height;
      await page.evaluate(() => {
        const root = document.getElementById("root");
        root.style.transform = "scale(0.9)";
        root.style.transformOrigin = "0 0";
      });
      const rested = await sheetSettled(page, () =>
        render({ ...config, instance: `scaled-${++instances}` }),
      );
      const drawn = (await measureSheet(page)).height;
      await page.evaluate(() =>
        document.getElementById("root").removeAttribute("style"),
      );
      if (!rested.settled)
        failures.push(
          `${mode}, assistant, drawn at 0.9: the sheet ${rested.why}: ${rested.timeline}`,
        );
      else if (Math.abs(drawn - plain * 0.9) > 1.5)
        failures.push(
          `${mode}, assistant, drawn at 0.9: it rests at ${drawn}, where 0.9 of its ${plain} is ${Math.round(plain * 90) / 100}`,
        );
    }
    // The sheet follows the conversation as it grows.
    {
      const instance = `grows-${++instances}`;
      await check(
        "assistant, grip, LTR, from one turn to three",
        [
          { content: "assistant", grip: true, rtl: false, turns: 1, instance },
          { content: "assistant", grip: true, rtl: false, turns: 3, instance },
        ],
        { wantsGrip: true },
      );
    }
    // Decision 259 in the shell: the shell reads the part at its content's
    // height on every change in the panel, the jump control mounting
    // included, and holds the thread's log for that read, never moving its
    // scroll. The reader
    // keeps their place through it, and a send still lands its question in
    // view (decision 262).
    {
      checked++;
      const where = `${mode}, assistant, its reader's place`;
      const instance = `place-${++instances}`;
      const settle = () =>
        page.evaluate(
          () =>
            new Promise((done) => {
              let frames = 0;
              const next = () =>
                ++frames >= 12
                  ? setTimeout(done, 150)
                  : requestAnimationFrame(next);
              requestAnimationFrame(next);
            }),
        );
      const thread = () =>
        page.evaluate(() => {
          const log = document.querySelector('aside [role="log"]');
          const turns = [...log.children];
          const question = turns[turns.length - 2].getBoundingClientRect();
          const own = log.getBoundingClientRect();
          return {
            top: log.scrollTop,
            toEnd: log.scrollHeight - log.clientHeight - log.scrollTop,
            question: question.top - own.top,
            window: log.clientHeight,
          };
        });
      const opened = await sheetSettled(page, () =>
        render({
          content: "assistant",
          grip: true,
          rtl: false,
          turns: 12,
          instance,
        }),
      );
      await settle();
      const start = await thread();
      await page.evaluate(() => {
        document.querySelector('aside [role="log"]').scrollTop -= 100;
      });
      await settle();
      const moved = await thread();
      const sent = await sheetSettled(page, () =>
        render({
          content: "assistant",
          grip: true,
          rtl: false,
          turns: 13,
          instance,
        }),
      );
      await settle();
      const landed = await thread();
      const problems = [];
      if (!opened.settled || !sent.settled)
        problems.push(`the sheet ${(opened.settled ? sent : opened).why}`);
      if (
        start.toEnd > 1 ||
        start.window >= start.top + start.toEnd + start.window
      )
        problems.push(
          `it did not open at the end of a thread that scrolls: ${JSON.stringify(start)}`,
        );
      if (Math.abs(moved.top - (start.top - 100)) > 1)
        problems.push(
          `the reader moved up 100 from ${Math.round(start.top)}, and the shell's reading took them to ${Math.round(moved.top)}`,
        );
      if (landed.question < -1 || landed.question > landed.window - 1)
        problems.push(
          `a send left its question out of view, ${Math.round(landed.question)} from the thread's top in ${landed.window} (scrolled ${Math.round(landed.top)})`,
        );
      if (problems.length) failures.push(`${where}: ${problems.join("; ")}`);
    }
    // With motion: the shell's reading never stops a scroll on its way. The
    // jump control going, or its dot, is a change the shell reads; reading
    // the thread laid out whole, then putting its scroll back, stopped the
    // jump where it started, and a reader's Page Up a few pixels on.
    {
      checked++;
      const where = `${mode}, assistant, with motion, a scroll on its way`;
      const instance = `motion-${++instances}`;
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const wait = (ms) =>
        page.evaluate((ms) => new Promise((done) => setTimeout(done, ms)), ms);
      const thread = () =>
        page.evaluate(() => {
          const log = document.querySelector('aside [role="log"]');
          const jump = document.querySelector(
            'aside button[aria-label="Jump to latest"]',
          );
          return {
            top: Math.round(log.scrollTop),
            toEnd: Math.round(
              log.scrollHeight - log.clientHeight - log.scrollTop,
            ),
            window: log.clientHeight,
            jump: jump
              ? document.getElementById(jump.getAttribute("aria-describedby"))
                  ?.textContent
                ? "with news"
                : "shown"
              : "none",
          };
        });
      const config = {
        content: "assistant",
        grip: true,
        rtl: false,
        turns: 12,
        instance,
      };
      const opened = await sheetSettled(page, () => render(config));
      await wait(600);
      await page.evaluate(() => {
        document.querySelector('aside [role="log"]').scrollTop = 300;
      });
      await wait(400);
      await render({ ...config, more: true });
      await wait(400);
      const away = await thread();
      await page.click('aside button[aria-label="Jump to latest"]');
      await wait(1500);
      const jumped = await thread();
      await page.evaluate(() => {
        const log = document.querySelector('aside [role="log"]');
        log.scrollTop = log.scrollHeight;
      });
      await wait(400);
      const end = await thread();
      await page.focus('aside [role="log"]');
      await page.keyboard.press("PageUp");
      await wait(1500);
      const paged = await thread();
      const problems = [];
      if (!opened.settled) problems.push(`the sheet ${opened.why}`);
      if (away.top !== 300 || away.jump !== "with news")
        problems.push(
          `300 down, a reply below did not show the control with its news: ${JSON.stringify(away)}`,
        );
      if (jumped.toEnd > 1 || jumped.jump !== "none")
        problems.push(
          `the jump control, once, did not take the reader to the end: ${JSON.stringify(jumped)}`,
        );
      if (end.toEnd > 1 || end.top - paged.top < end.window / 2)
        problems.push(
          `Page Up from the end (${end.toEnd} from it) moved ${end.top - paged.top} in a window of ${paged.window}`,
        );
      if (problems.length) failures.push(`${where}: ${problems.join("; ")}`);
      await page.emulateMedia({ reducedMotion: "reduce" });
    }
    if (errors.length)
      failures.push(`${mode}: page errors: ${errors.join("; ")}`);
    await page.close();
  }
  // Classic scrollbars, which take room (Windows, Linux; headless Chromium
  // draws them when asked, WebKit and Firefox draw overlay ones here): a
  // sheet fitted to the assistant grows with its conversation straight to
  // where it rests. The log keeps its scrollbar's room, so the shell's
  // reading, which holds it, wraps its turns as the fitted sheet shows them.
  const classic =
    browser.browserType().name() === "chromium"
      ? await launchFixtureBrowser({ scrollbars: true })
      : null;
  if (classic) {
    try {
      const page = await classic.newPage({
        viewport: { width: 1000, height: 900 },
        reducedMotion: "no-preference",
      });
      await page.setContent('<!doctype html><div id="root"></div>');
      await page.addStyleTag({ content: fixture.css });
      await page.addScriptTag({ content: fixture.code });
      const room = await page.evaluate(() => {
        const probe = document.createElement("div");
        probe.style.cssText = "width:100px;height:100px;overflow:scroll";
        document.body.append(probe);
        const taken = probe.offsetWidth - probe.clientWidth;
        probe.remove();
        return taken;
      });
      if (room <= 0)
        failures.push(
          "classic scrollbars: the browser drew none that take room, so the case proves nothing",
        );
      // Each answer ends in a row of boxes that wraps: as a turn comes, the
      // log scrolls for a moment and is held. The case proves something only
      // in a sheet whose conversation is taller when a scrollbar takes its
      // room, so it looks for the widest such sheet. Words would not do: in
      // CI's DejaVu Sans each answer took 4 lines at every width from 390 to
      // 330, with a scrollbar and without, so no width proved anything. A
      // row of 40 boxes 48 wide takes lines by the answer's width alone, and
      // over 60 px of shell some width loses a box a line to the scrollbar.
      // It reads the conversation's own height, from its first turn's top to
      // its last turn's bottom, once the sheet rests: the log's scroll height
      // is never less than its box.
      const tallerWithScrollbar = async (width) => {
        await sheetSettled(page, () =>
          page.evaluate((config) => window.renderFittedSheet(config), {
            content: "assistant",
            grip: true,
            rtl: false,
            turns: 3,
            boxes: true,
            width,
            instance: `probe-${width}`,
          }),
        );
        return page.evaluate(() => {
          const log = document.querySelector('aside [role="log"]');
          const own = log.getAttribute("style");
          const tall = (overflow) => {
            log.style.cssText = `scrollbar-gutter: auto; overflow-y: ${overflow}`;
            const turns = [...log.children];
            const height =
              turns[turns.length - 1].getBoundingClientRect().bottom -
              turns[0].getBoundingClientRect().top;
            if (own === null) log.removeAttribute("style");
            else log.setAttribute("style", own);
            return height;
          };
          return { scroll: tall("scroll"), hidden: tall("hidden") };
        });
      };
      let width = 0;
      const read = [];
      for (let probe = 390; probe >= 330 && !width; probe -= 2) {
        const { scroll, hidden } = await tallerWithScrollbar(probe);
        read.push(`${probe}: ${scroll} / ${hidden}`);
        if (scroll > hidden + 1.5) width = probe;
      }
      if (!width)
        failures.push(
          `classic scrollbars: no sheet from 390 to 330 wide holds a conversation taller with a scrollbar, so the case proves nothing (width: with / without, ${read.join(", ")})`,
        );
      // A row of the product's own, scrolled to its end inside a list of
      // the product's own: the shell lays the list out whole, its scrollbar
      // gone, and puts the row's scroll back.
      {
        checked++;
        await sheetSettled(page, () =>
          page.evaluate((config) => window.renderFittedSheet(config), {
            content: "assistant",
            grip: true,
            rtl: false,
            chips: true,
            rows: 30,
            instance: "chips",
          }),
        );
        const kept = await page.evaluate(async () => {
          const row = document.querySelector("[data-chips]");
          row.scrollLeft = row.scrollWidth;
          const before = row.scrollLeft;
          document
            .querySelector('aside [role="region"]')
            .classList.add("kz-read");
          for (let frame = 0; frame < 4; frame++)
            await new Promise((done) => requestAnimationFrame(done));
          return { before, after: row.scrollLeft };
        });
        if (kept.before <= 0)
          failures.push(
            "classic scrollbars, a row of the product's own: it does not scroll, so the case proves nothing",
          );
        else if (Math.abs(kept.after - kept.before) > 0.5)
          failures.push(
            `classic scrollbars, a row of the product's own in its list: the shell's reading moved it from ${kept.before} to ${kept.after}`,
          );
      }
      const step = (turns) =>
        page.evaluate((config) => window.renderFittedSheet(config), {
          content: "assistant",
          grip: true,
          rtl: false,
          turns,
          boxes: true,
          width,
          instance: "classic",
        });
      if (width) await sheetSettled(page, () => step(1));
      for (let turns = 2; width && turns <= 4; turns++) {
        checked++;
        const where = `classic scrollbars, assistant ${width} wide, from ${turns - 1} turns to ${turns}`;
        const rested = await sheetSettled(page, () => step(turns));
        if (!rested.settled) {
          failures.push(
            `${where}: the sheet ${rested.why}: ${rested.timeline}`,
          );
          continue;
        }
        const sheet = await measureSheet(page);
        const over = rested.heights.filter(
          (height) => height > sheet.height + 1.5,
        );
        if (over.length)
          failures.push(
            `${where}: it showed ${over.map(Math.round).join(", ")} before it rested at ${Math.round(sheet.height)}`,
          );
        if (Math.abs(sheet.height - sheet.wanted) > 1.5)
          failures.push(
            `${where}: it rests at ${sheet.height}, where what it holds needs ${sheet.wanted}`,
          );
      }
      await page.close();
    } finally {
      await classic.close();
    }
  }
  assert.equal(
    failures.length,
    0,
    `${failures.length} of ${checked} fitted sheets:\n- ${failures.join("\n- ")}`,
  );
  console.log(
    `PASS fitted sheet: ${checked} sheets in standards and quirks mode come to rest where what they hold needs, with their grip; the assistant at its unstretched height, filling its box, from any detent and as its conversation grows; the shell's reading puts back every style it wrote, and stops no scroll on its way; from mount, ${mounted} sheets never taller than where they rest${classic ? "; with classic scrollbars, the assistant's sheet grows to where it rests, never a frame taller" : ""}`,
  );
} finally {
  await browser.close();
}
