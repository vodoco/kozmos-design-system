/**
 * Interactions for @kozmos-ds/vue, over the built Vue Storybook (Vue 3
 * Phase 0, P0.5), light and dark: Vue's counterpart of
 * check-storybook-interactions.mjs, which drives React's stories with real
 * keyboard and pointer input in Chromium, Firefox and WebKit.
 *
 * Each story names its interaction in scripts/vue/coverage.mjs; this file
 * holds them. A story with none says why there; a story in neither fails
 * here before any is drawn.
 *
 * Every story, with an interaction or without, is scanned by axe at WCAG
 * 2.2 AA, light and dark, as it first draws (React's audit-storybook.mjs
 * scans every React story so), and a story with an interaction again after
 * it, when nothing it opened may sit outside a Kozmos root either. axe
 * must find nothing, and the page must throw nothing.
 *
 * On a phone (ADAPTIVE_DEVICE=phone, scripts/vue/stories.mjs) the same
 * interactions run by touch: every press the desktop makes with the mouse
 * is a tap on the touchscreen (the click it fires is the click the checks
 * count, so "a click" in a message is that tap's), and nothing is pointed
 * at between presses. Touch has no hover, so a check of what the pointer's
 * hover or rest draws is not made, and each one not made is named, with
 * that reason, under its story's PASS line; what Playwright cannot do by
 * touch in an engine (a swipe or a long press in WebKit) is named so too.
 * Each story is also held to its tap targets, light only (a theme changes
 * no length): every control the suite taps, and every control drawn as the
 * story draws and after its interaction, is a target at least
 * TAP_TARGET_PX square (WCAG 2.5.5, Apple's 44 pt, and Kozmos's touch
 * density, whose controls are 44), measured on the control's own box or a
 * <label> of it, the larger. A control in a sentence (WCAG's inline
 * exception) or under a compact density mark (compact is the desktop's
 * density, touch the phone's) is counted and not held; one TAP_TARGET_EXCEPTIONS
 * names (scripts/vue/tap-targets.mjs) is held to nothing, with its reason,
 * and an exception its story does not draw fails, so none outlives its part.
 *
 *   ADAPTIVE_BROWSER=chromium|firefox|webkit VUE_STORYBOOK_URL=… \
 *     node scripts/check-vue-interactions.mjs
 *   ADAPTIVE_BROWSER=webkit|chromium ADAPTIVE_DEVICE=phone \
 *     node scripts/check-vue-interactions.mjs
 */
import assert from "node:assert/strict";
import AxeBuilder from "@axe-core/playwright";
import { settleLayout } from "./lib/built-react-fixture.mjs";
import { measureConcentricEnds } from "./lib/concentric-ends.mjs";
import { holdMapCredits, holdWidth } from "./lib/map-credits.mjs";
import { readingSettled } from "./lib/motion-waits.mjs";
import { VUE_STORIES } from "./vue/coverage.mjs";
import {
  device,
  finish,
  launch,
  newStoryPage,
  openStory,
  storiesFor,
} from "./vue/stories.mjs";
import {
  TAP_TARGET_EXCEPTIONS,
  TAP_TARGET_PX,
  unusedExceptions,
} from "./vue/tap-targets.mjs";

const SUITE = "interactions";

/** On a phone (ADAPTIVE_DEVICE=phone): press by touch, and hold tap targets. */
const PHONE = device() !== null;
const ENGINE = process.env.ADAPTIVE_BROWSER ?? "chromium";
const CHROMIUM = ENGINE === "chromium" || ENGINE === "chrome";

/** The story's drawn controls of a role, in document order. */
const controls = (page, selector) =>
  page.locator(`.kozmos-story-surface ${selector}`);

const clicks = (page) => page.evaluate(() => window.__kozmosVue.clicks.length);
const lookOf = (locator) =>
  locator.evaluate((element) => window.__kozmosVue.look(element));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/**
 * What a phone run did not check in the story being run, and why (touch
 * has no hover; Playwright has no touch swipe or long press in an engine),
 * printed under its PASS line.
 */
const notChecked = [];
const skip = (what, why) => notChecked.push({ what, why });
const NO_HOVER = "touch has no hover";

/**
 * The tap targets the story being run draws, by control (light only), each
 * held to TAP_TARGET_PX once the story has run. Null when they are not read:
 * on the desktop, and in the dark theme.
 */
let targets = null;

/** Reads the tap targets at `read` (a probe's answer) into `targets`. */
function noteTargets(read) {
  if (!targets) return;
  for (const target of read)
    if (target && !targets.has(target.element))
      targets.set(target.element, target);
}

/**
 * Reads again, whole, each target the viewport cut when it was first read
 * (`cut`), scrolled to its middle. It runs last, since it scrolls the story,
 * and one the interaction has taken away by then (Clear search, once a place
 * is chosen) is read on the story drawn again.
 */
async function rereadCutTargets(page, id) {
  const cut = new Set(
    [...targets.values()].filter(({ cut }) => cut).map((t) => t.element),
  );
  const read = async () => {
    const whole = await page.evaluate(
      ([names, selectors]) =>
        window.__kozmosVue.tapTargetsInView(names, selectors),
      [[...cut], exceptionSelectors],
    );
    for (const target of whole) {
      targets.set(target.element, target);
      cut.delete(target.element);
    }
  };
  if (cut.size) await read();
  if (!cut.size) return;
  await openStory(page, base, id, { theme: "light" });
  await settle(page);
  await read();
}

const exceptionSelectors = TAP_TARGET_EXCEPTIONS.map(
  ({ selector }) => selector,
);

/** The tap target of the control a locator names (its first, as a tap takes). */
const targetOf = (locator) =>
  locator
    .first()
    .evaluate(
      (element, selectors) => window.__kozmosVue.tapTarget(element, selectors),
      exceptionSelectors,
    )
    .catch(() => null);

/**
 * A press on a control: a click on the desktop, a tap on a phone, where the
 * control's tap target is read first.
 */
async function press(locator, options) {
  if (!PHONE) return locator.click(options);
  noteTargets([await targetOf(locator)]);
  // A finger scrolls what it means to tap into view first: mobile WebKit's
  // tap does not scroll an option inside a scrolling list (Select's With
  // Scroll) into view, where a click does.
  await locator
    .first()
    .evaluate((element) =>
      element.scrollIntoView({ block: "nearest", inline: "nearest" }),
    )
    .catch(() => {});
  return locator.tap(options);
}

/**
 * How far a phone's visual viewport has scrolled from its layout viewport.
 * Playwright's boundingBox, mouse and touchscreen take the visual
 * viewport's coordinates; the page's own (getBoundingClientRect,
 * elementFromPoint, a pointer event's clientX) are the layout viewport's.
 * They part when a page is wider than the phone (TapTargets' fixture was,
 * by 8, and every press it measured landed 14 off in Chromium).
 */
const visualOffset = (page) =>
  page.evaluate(() => ({
    x: window.visualViewport?.offsetLeft ?? 0,
    y: window.visualViewport?.offsetTop ?? 0,
  }));

/**
 * A press at a point in Playwright's coordinates (a boundingBox's): the
 * mouse's click on the desktop, a tap on a phone. A tap must land where it
 * was aimed: its pointerdown within 1 px of the point, in the page's
 * coordinates, or the check fails here.
 */
async function pressAt(page, x, y, options) {
  if (!PHONE) return page.mouse.click(x, y, options);
  const offset = await visualOffset(page);
  const at = { x: x + offset.x, y: y + offset.y };
  noteTargets([
    await page.evaluate(
      ([x, y, selectors]) => {
        window.__kozmosVuePress = null;
        document.addEventListener(
          "pointerdown",
          (event) => {
            window.__kozmosVuePress = { x: event.clientX, y: event.clientY };
          },
          { capture: true, once: true },
        );
        const hit = document.elementFromPoint(x, y);
        return hit ? window.__kozmosVue.tapTarget(hit, selectors) : null;
      },
      [at.x, at.y, exceptionSelectors],
    ),
  ]);
  await page.touchscreen.tap(x, y);
  // A press that leaves the page leaves nothing to read.
  const landed = await page
    .evaluate(() => window.__kozmosVuePress)
    .catch(() => undefined);
  if (landed === undefined) return;
  assert(
    landed && Math.abs(landed.x - at.x) <= 1 && Math.abs(landed.y - at.y) <= 1,
    `a tap aimed at ${at.x.toFixed(1)}, ${at.y.toFixed(1)} in the page landed at ${landed ? `${landed.x.toFixed(1)}, ${landed.y.toFixed(1)}` : "nothing"}`,
  );
}

/**
 * Takes the mouse away from the story, on a phone too: a finger leaves
 * nothing behind, but a check's click(), hover() or right click is a mouse's
 * there as well, and one page draws every story. Left where it was, it rests
 * on what the next one draws under it: PropertyPicker's list took the option
 * there for its own, and its keys began from it.
 */
async function away(page) {
  await page.mouse.move(0, 0);
}

/**
 * Where a press on a control lands: on the desktop the middle of its box, or
 * of as much of it as the boxes around it show. Firefox leaves a control that
 * Tab reaches where it is while any of it shows, and a category at the edge
 * of a collapsed sheet has its middle under that edge, over the page. On a
 * phone, the middle of its first line box: a link that wraps in a sentence
 * (Link's External In Text, "Terms of Service" over two lines in WebKit's
 * iPhone) has its box's middle on the words between its two fragments, and
 * a tap there reaches the paragraph, not the link. Chromium's touch
 * adjustment snaps such a tap to the link; WebKit's does not.
 */
async function middleOf(locator) {
  const box = await locator.boundingBox();
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (!PHONE)
    return locator.evaluate((element, whole) => {
      let { left, top, right, bottom } = element.getBoundingClientRect();
      for (
        let around = element.parentElement;
        around && around !== document.body;
        around = around.parentElement
      ) {
        if (getComputedStyle(around).overflow === "visible") continue;
        const shown = around.getBoundingClientRect();
        left = Math.max(left, shown.left);
        top = Math.max(top, shown.top);
        right = Math.min(right, shown.right);
        bottom = Math.min(bottom, shown.bottom);
      }
      return right > left && bottom > top
        ? { x: (left + right) / 2, y: (top + bottom) / 2 }
        : whole;
    }, middle);
  // Measured in the page, given in Playwright's coordinates, as a box's.
  const first = await locator.evaluate((element) => {
    const line = element.getClientRects()[0];
    const offset = window.visualViewport;
    return (
      line && {
        x: line.left + line.width / 2 - (offset?.offsetLeft ?? 0),
        y: line.top + line.height / 2 - (offset?.offsetTop ?? 0),
      }
    );
  });
  return first ?? middle;
}

/**
 * Where the next pressHere presses: the mouse moves there on the desktop
 * (and hovers), and a phone only remembers it, since a finger hovers over
 * nothing before it touches.
 */
let pointed = null;
async function pointAt(page, x, y) {
  if (PHONE) pointed = { x, y };
  else await page.mouse.move(x, y);
}

/** A press where pointAt pointed: the mouse's down and up, or a tap. */
async function pressHere(page) {
  if (!PHONE) {
    await page.mouse.down();
    await page.mouse.up();
    return;
  }
  await pressAt(page, pointed.x, pointed.y);
}

/** Every control the story draws now, as tap targets. */
const drawnTargets = (page) =>
  page.evaluate(
    (selectors) => window.__kozmosVue.tapTargets(selectors),
    exceptionSelectors,
  );

/**
 * A finger held on a point (Chromium's own touch input, through the
 * DevTools protocol: Playwright's touchscreen only taps), long enough for a
 * long press to open what it opens (Reka's ContextMenu waits 700 ms).
 */
async function longPress(page, x, y) {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    await page.waitForTimeout(900);
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await cdp.detach();
  }
}

/**
 * A finger's swipe over a point, through Chromium's own touch input (as
 * longPress): a finger drawn across it in ten moves, and, if that has not
 * scrolled `scrolled()` within a second, Chromium's synthesized touch
 * scroll gesture. Linux's headless Chromium in CI scrolled nothing for the
 * gesture alone (#640's Pixel shard), where the Mac's did. Says which one
 * scrolled it, or null for neither.
 */
async function swipe(page, x, y, dx, dy, scrolled) {
  const moved = async () => {
    for (let i = 0; i < 10; i++) {
      if (await scrolled()) return true;
      await page.waitForTimeout(100);
    }
    return scrolled();
  };
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 10; step++) {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [{ x: x + (dx * step) / 10, y: y + (dy * step) / 10 }],
      });
      await page.waitForTimeout(16);
    }
    await cdp.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    if (await moved()) return "a finger's drag";
    await cdp.send("Input.synthesizeScrollGesture", {
      x,
      y,
      xDistance: dx,
      yDistance: dy,
      gestureSourceType: "touch",
      speed: 800,
    });
    if (await moved()) return "Chromium's touch scroll gesture";
    return null;
  } finally {
    await cdp.detach();
  }
}

/** Settles hover and focus: the transitions they start, and a frame. */
async function settle(page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity)
        .map((a) => a.finished.catch(() => {})),
    ),
  );
  await settleLayout(page);
}

/**
 * Reads the last `selector` in every frame from the first it is drawn in, and
 * gives a check to call once it is open: these stories are drawn under
 * reduced motion, so what opens over the page is opaque, its full size and in
 * its place from the first (GAP-589, GAP-590).
 */
async function arriving(page, selector) {
  await page.evaluate((selector) => {
    const frames = (window.__kozmosVueFrames = []);
    const drawn = document.querySelectorAll(selector).length;
    const read = () => {
      if (window.__kozmosVueFrames !== frames) return;
      const all = document.querySelectorAll(selector);
      if (all.length > drawn) {
        const list = all[all.length - 1];
        const { x, y, width, height } = list.getBoundingClientRect();
        // Above the window, the popper has not placed it yet.
        if (y + height > 0)
          frames.push(
            [x, y, width, height, getComputedStyle(list).opacity].map(
              (value) => Math.round(value * 100) / 100,
            ),
          );
      }
      requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  }, selector);
  return async (what) => {
    await settle(page);
    const [frames, pixel] = await page.evaluate(() => {
      const read = window.__kozmosVueFrames;
      window.__kozmosVueFrames = null;
      return [read, 1 / devicePixelRatio];
    });
    assert(frames.length > 0, `${what} was read as it was drawn`);
    // Its popper places it again as the control under a press springs back,
    // which can round to the next pixel of the screen: one is no motion.
    const rest = frames.at(-1);
    assert.deepEqual(
      frames.filter(
        (frame) =>
          frame[4] !== rest[4] ||
          frame.some((value, i) => Math.abs(value - rest[i]) > pixel + 0.01),
      ),
      [],
      `${what} moves as it opens (x, y, width, height and opacity, frame by frame)`,
    );
  };
}

/**
 * Counts the frames `selector` is still drawn in once it is told to close,
 * and gives a check to call after: none, under reduced motion (GAP-590).
 */
async function leaving(page, selector) {
  await page.evaluate((selector) => {
    const leaving = (window.__kozmosVueLeaving = { frames: 0 });
    const read = () => {
      if (window.__kozmosVueLeaving !== leaving) return;
      if (document.querySelector(`:is(${selector})[data-state="closed"]`))
        leaving.frames += 1;
      requestAnimationFrame(read);
    };
    requestAnimationFrame(read);
  }, selector);
  return async (what) => {
    await settle(page);
    const frames = await page.evaluate(() => {
      const read = window.__kozmosVueLeaving.frames;
      window.__kozmosVueLeaving = null;
      return read;
    });
    assert.equal(frames, 0, `${what} is gone as it closes, not frames later`);
  };
}

/** Puts focus at the page's start, so the next Tab is the story's first stop. */
/**
 * Puts a focusable stand-in after the story, so a Tab out of its last stop
 * has somewhere to land. Without one, Chromium hands focus to the page and
 * Firefox wraps it round to the first stop again, the very element a
 * "Tab leaves the group" check is watching. Returns a check that focus is
 * on the stand-in, and takes the stand-in away.
 */
async function standInAfterStory(page) {
  await page.evaluate(() => {
    const stand = document.createElement("button");
    stand.type = "button";
    stand.dataset.kozmosStandIn = "";
    stand.textContent = "After the story";
    document.body.append(stand);
  });
  return async () => {
    const there = await page.evaluate(
      () =>
        document.activeElement?.hasAttribute("data-kozmos-stand-in") ?? false,
    );
    await page.evaluate(() =>
      document.querySelector("[data-kozmos-stand-in]")?.remove(),
    );
    return there;
  };
}

async function focusStart(page) {
  await page.evaluate(() => {
    document.activeElement?.blur?.();
    window.getSelection()?.removeAllRanges();
  });
  // A tap moves WebKit's sequential focus starting point to where it
  // landed, and a blur leaves it there: a tap on the backdrop sends the next
  // Tab out of the page. On a phone, start from the page's top again.
  if (PHONE) await fromTheTop(page);
  await away(page);
}

/** A route's places, from its start to its end, as their fields are named (RoutingInputGroup). */
const routePlaces = (page) =>
  controls(page, '[role="listitem"]').evaluateAll((rows) =>
    rows.map(
      (row) =>
        row.querySelector("button, input").getAttribute("aria-label") ?? "",
    ),
  );

/** Tab, from the page's start, reaches each of these, in their order. */
async function tabThrough(page, stops) {
  await focusStart(page);
  for (const [index, stop] of stops.entries()) {
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await stop.evaluate((el) => el === document.activeElement),
      true,
      `Tab ${index + 1} reaches ${await stop.evaluate((el) => window.__kozmosVue.describe(el))} (focus is on ${await focused(page)})`,
    );
  }
}

/**
 * A phone's keyboard, up: the page keeps what is over it, as Android's
 * resizes its window and as much as an iPhone's leaves in view. Playwright
 * draws no keyboard, so its room is taken from the viewport: 336 on the
 * iPhone (its portrait keyboard with the suggestions), and 300 on the Pixel.
 * `down` gives it back.
 */
async function phoneKeyboard(page) {
  const { width, height } = page.viewportSize();
  const left = height - (CHROMIUM ? 300 : 336);
  await page.setViewportSize({ width, height: left });
  await settle(page);
  return { height: left, down: () => page.setViewportSize({ width, height }) };
}

/**
 * Where a horizontal scroller of options rests: at its start, at its end or
 * between, whether it is right to left or not, how far it can go, and which
 * option's start edge is on its own (its snap), or null for none.
 */
const carouselRest = (list) =>
  list.evaluate((el) => {
    const rtl = getComputedStyle(el).direction === "rtl";
    const room = el.scrollWidth - el.clientWidth;
    const from = Math.abs(el.scrollLeft);
    const box = el.getBoundingClientRect();
    const snapped = [...el.children].findIndex((item) => {
      const own = item.getBoundingClientRect();
      return Math.abs(rtl ? box.right - own.right : own.left - box.left) <= 1.5;
    });
    return {
      room,
      from,
      place: from <= 1.5 ? "start" : from >= room - 1.5 ? "end" : "between",
      snapped: snapped < 0 ? null : snapped,
    };
  });

/**
 * A route's options scroll sideways (RoutePreviewPanel), and Firefox makes a
 * scroll container a Tab stop of its own, before what it holds: the
 * platform's, and kept, as a scrolling overlay's is
 * (buttons-in-scrolling-overlay). After a Tab toward `control`, goes on from
 * that stop, and returns 1 when there was one.
 */
async function pastRouteScroller(page, control) {
  const stopped = await control.evaluate((el) => {
    const list = el.closest(".kozmos-route-preview ul");
    return list !== null && list === document.activeElement;
  });
  if (!stopped) return 0;
  assert.equal(ENGINE, "firefox", `no Tab stop on the options in ${ENGINE}`);
  await page.keyboard.press("Tab");
  await settle(page);
  return 1;
}

/**
 * Runs `act`, and waits for a horizontal scroller to come to rest. With
 * `moves`, it must have moved first: a key's scroll may start after the
 * press returns, and a scroller yet to start is at rest too.
 */
async function listRests(list, act, { moves } = {}) {
  const rest = await readingSettled(list, (el) => el.scrollLeft, {
    act,
    moves,
  });
  assert(rest.settled, `the options ${rest.why}: ${rest.timeline}`);
}

/**
 * A button drawn as a place's buttons are (decisions 303 and 319): 44 square,
 * its corner 16, its icon 20 and black in the pale edge, so the one button in
 * colour is the one that goes on.
 */
async function drawnAsAPlaces(button) {
  const [drawn, held] = await button.evaluate((el) => {
    const role = (name) => {
      const probe = document.createElement("i");
      probe.style.color = `var(${name})`;
      el.parentElement.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    };
    const style = getComputedStyle(el);
    const box = el.getBoundingClientRect();
    const icon = el.querySelector("svg").getBoundingClientRect();
    return [
      {
        size: [box.width, box.height],
        corner: style.borderTopLeftRadius,
        edge: `${style.borderTopWidth} ${style.borderTopColor}`,
        ink: style.color,
        icon: [icon.width, icon.height],
      },
      {
        size: [44, 44],
        corner: "16px",
        edge: `1px ${role("--semantics-border-subtle")}`,
        ink: role("--primitives-colors-foreground-0"),
        icon: [20, 20],
      },
    ];
  });
  assert.deepEqual(
    drawn,
    held,
    "the button is black in the pale edge, as a place's are",
  );
}

/**
 * A route's marks (RoutingInputGroup, decision 320): each stands level with
 * its own field, and the line from one to the next, drawn in halves, runs
 * from 8 under the first to 8 over the second with no gap in it.
 */
async function marksStandLevel(page) {
  const rows = await controls(page, "input").evaluateAll((fields) =>
    fields.map((field) => {
      const { top, bottom } = field.getBoundingClientRect();
      const rail = field.closest("label").previousElementSibling;
      const mark = rail?.querySelector("svg, .border-2");
      if (!mark) return { field: [top, bottom], mark: null, lines: [] };
      const box = mark.getBoundingClientRect();
      return {
        field: [top, bottom],
        mark: [box.top, box.bottom],
        lines: [...rail.querySelectorAll(".bg-border")].map((line) => {
          const own = line.getBoundingClientRect();
          return [own.top, own.bottom];
        }),
      };
    }),
  );
  const near = (a, b) => Math.abs(a - b) <= 0.5;
  for (const [index, { field, mark, lines }] of rows.entries()) {
    const at = `point ${index + 1} of ${rows.length} (${JSON.stringify(rows)})`;
    assert(mark, `a mark stands in its field's row: ${at}`);
    assert(
      near(mark[0] + mark[1], field[0] + field[1]),
      `the mark is level with its field: ${at}`,
    );
    if (index === 0) continue;
    const from = rows[index - 1];
    const under = from.lines.at(-1);
    assert(
      near(under[0], from.mark[1] + 8) &&
        near(under[1], lines[0][0]) &&
        near(lines[0][1], mark[0] - 8),
      `a whole line comes down to it, 8 clear of both marks: ${at}`,
    );
  }
  return rows.length;
}

/**
 * The next Tab starts at the top of the page, wherever focus or a press was
 * last: a blur alone leaves the starting point there. A stand-in at the
 * page's start is focused and taken away.
 */
async function fromTheTop(page) {
  await page.evaluate(() => {
    const start = document.createElement("span");
    start.tabIndex = -1;
    document.body.prepend(start);
    start.focus();
    start.remove();
  });
}

/** Tab, from the top of the page, until it reaches `control`. */
async function tabTo(page, control, what) {
  await focusStart(page);
  await fromTheTop(page);
  const here = () => control.evaluate((el) => el === document.activeElement);
  for (let stops = 0; stops < 20 && !(await here()); stops++) {
    await page.keyboard.press("Tab");
    await settle(page);
  }
  assert.equal(
    await here(),
    true,
    `Tab reaches ${what} (focus is on ${await focused(page)})`,
  );
}

/** The element focus is on, as the probes name it. */
const focused = (page) =>
  page.evaluate(() =>
    document.activeElement && document.activeElement !== document.body
      ? window.__kozmosVue.describe(document.activeElement)
      : "the page",
  );

/**
 * What draws a button's hover where the button itself does not: a part of it
 * that covers it.
 */
const HOVER_DRAWN_ON = {
  // AISearchButton's disc, under its ring and its mark (decision 292).
  ".kozmos-ai-search": ".kozmos-ai-search-disc",
  // CategoryTile's square, over its label (decision 292).
  ".kozmos-category-tile": ".kozmos-category-tile-square",
};

/**
 * The buttons that draw no hover, which is then held too: a chosen route
 * option, whose fill and line already say it is the chosen one, as React's
 * (recipes/route-option-card.ts).
 */
const DRAWS_NO_HOVER = '.kozmos-route-option[aria-pressed="true"]';

/** What a hover may change of a button: its look, or its covering part's. */
async function hoverLookOf(button) {
  for (const [selector, part] of Object.entries(HOVER_DRAWN_ON))
    if (await button.evaluate((el, own) => el.matches(own), selector))
      return lookOf(button.locator(part));
  return lookOf(button);
}

/**
 * One enabled button: Tab reaches it and draws a focus that differs from its
 * rest; Enter and Space each fire one click; the pointer's hover changes its
 * look, unless it draws none (DRAWS_NO_HOVER, or `hovers: false`, as React's
 * does not); a click fires one click. `tabbed` says Tab already put focus on
 * it.
 */
async function pressButton(
  page,
  button,
  { tabbed = false, hovers = true } = {},
) {
  const name = await button.evaluate((el) => window.__kozmosVue.describe(el));
  await away(page);
  if (!tabbed) {
    await focusStart(page);
    await page.keyboard.press("Tab");
  }
  await settle(page);
  assert.equal(
    await button.evaluate((el) => el === document.activeElement),
    true,
    `Tab reaches ${name} (focus is on ${await focused(page)})`,
  );
  const focusLook = await lookOf(button);
  await button.evaluate((el) => el.blur());
  await settle(page);
  const rest = await lookOf(button);
  assert(
    !same(focusLook, rest),
    `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
  );
  await button.focus();
  for (const key of ["Enter", " "]) {
    const before = await clicks(page);
    await page.keyboard.press(key === " " ? "Space" : key);
    await settle(page);
    assert.equal(
      (await clicks(page)) - before,
      1,
      `${key === " " ? "Space" : key} on ${name} fires one click`,
    );
  }
  await button.evaluate((el) => el.blur());
  await settle(page);
  const unpointed = await hoverLookOf(button);
  const at = await middleOf(button);
  await pointAt(page, at.x, at.y);
  await settle(page);
  if (PHONE) skip(`${name}'s hover`, NO_HOVER);
  else {
    const draws =
      hovers &&
      !(await button.evaluate((el, own) => el.matches(own), DRAWS_NO_HOVER));
    assert.equal(
      !same(await hoverLookOf(button), unpointed),
      draws,
      draws
        ? `${name} draws no hover: its look is the same under the pointer and at rest`
        : `${name} draws a hover, which React's does not`,
    );
  }
  const before = await clicks(page);
  await pressHere(page);
  await settle(page);
  assert.equal(
    (await clicks(page)) - before,
    1,
    `a click on ${name} fires one click`,
  );
  await away(page);
  return name;
}

/**
 * A result card's select, focused by Tab: it draws its focus, Enter and
 * Space each fire one click, and so does a press. The pointer's hover is
 * the card's look, the card being the surface, where the card draws one
 * (an available, unselected card in the SDK's presentation), and nothing
 * where it does not.
 */
async function pressSelect(page, select, name) {
  const card = select.locator("xpath=..");
  const focusLook = await lookOf(select);
  await select.evaluate((el) => el.blur());
  await settle(page);
  assert(
    !same(focusLook, await lookOf(select)),
    `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
  );
  await select.focus();
  for (const key of ["Enter", "Space"]) {
    const before = await clicks(page);
    await page.keyboard.press(key);
    await settle(page);
    assert.equal(
      (await clicks(page)) - before,
      1,
      `${key} on ${name} fires one click`,
    );
  }
  await select.evaluate((el) => el.blur());
  await away(page);
  await settle(page);
  const hovers = await card.evaluate((el) =>
    el.matches(
      '[data-presentation-style="sdk"][data-available="true"]:not([data-selected])',
    ),
  );
  const rest = await lookOf(card);
  const at = await middleOf(select);
  await pointAt(page, at.x, at.y);
  await settle(page);
  let hover;
  if (PHONE) {
    skip(`${name}'s card's hover`, NO_HOVER);
    hover = "its card's hover not checked";
  } else if (hovers) {
    assert(
      !same(await lookOf(card), rest),
      `${name}'s card draws no hover: its look is the same under the pointer and at rest`,
    );
    hover = "its card hovered";
  } else {
    assert(
      same(await lookOf(card), rest),
      `${name}'s card draws a hover, which a selected or legacy card does not`,
    );
    hover = "no hover, as a selected or legacy card draws none";
  }
  const before = await clicks(page);
  await pressHere(page);
  await settle(page);
  assert.equal(
    (await clicks(page)) - before,
    1,
    `a press on ${name} fires one click`,
  );
  await away(page);
  return `its select focused, Enter, Space and a press one click each, ${hover}`;
}

/** A disabled or loading button: no stop for Tab, no click for the pointer. */
async function unavailable(page) {
  const button = controls(page, "button").first();
  assert.equal(await button.isDisabled(), true, "the button is disabled");
  await focusStart(page);
  await page.keyboard.press("Tab");
  await settle(page);
  assert.equal(
    await button.evaluate((el) => el === document.activeElement),
    false,
    "Tab passes the unavailable button",
  );
  const box = await button.boundingBox();
  const before = await clicks(page);
  await pressAt(page, box.x + box.width / 2, box.y + box.height / 2);
  await settle(page);
  const landed = await page.evaluate(
    (from) => window.__kozmosVue.clicks.slice(from),
    before,
  );
  assert(
    !landed.some((target) => target.includes("button.")),
    `a click on the unavailable button reaches it (${landed.join("; ")})`,
  );
  return "unavailable to Tab and to a click";
}

/**
 * One link: Tab put focus on it, which draws a look that differs from its
 * rest; Enter fires one click; the pointer's hover changes its look; a click
 * fires one click. What the click would open is not followed: the story
 * stays on its page.
 */
async function followLink(page, link) {
  const name = await link.evaluate((el) => window.__kozmosVue.describe(el));
  await away(page);
  await settle(page);
  const focusLook = await lookOf(link);
  await link.evaluate((el) => el.blur());
  await settle(page);
  const rest = await lookOf(link);
  assert(
    !same(focusLook, rest),
    `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
  );
  await link.focus();
  await settle(page);
  let before = await clicks(page);
  await page.keyboard.press("Enter");
  await settle(page);
  assert.equal(
    (await clicks(page)) - before,
    1,
    `Enter on ${name} fires one click`,
  );
  await link.evaluate((el) => el.blur());
  const at = await middleOf(link);
  await pointAt(page, at.x, at.y);
  await settle(page);
  if (PHONE) skip(`${name}'s hover`, NO_HOVER);
  else
    assert(
      !same(await lookOf(link), rest),
      `${name} draws no hover: its look is the same under the pointer and at rest`,
    );
  before = await clicks(page);
  await pressHere(page);
  await settle(page);
  assert.equal(
    (await clicks(page)) - before,
    1,
    `a click on ${name} fires one click`,
  );
  await away(page);
  return name;
}

/** Keeps the story on its page: a link's click is heard, and not followed. */
const stayOnPage = (page) =>
  page.evaluate(() => {
    if (window.__kozmosStays) return;
    window.__kozmosStays = true;
    addEventListener("click", (event) => {
      if (event.target.closest?.("a[href]")) event.preventDefault();
    });
  });

/**
 * axe at WCAG 2.2 AA over the page: what it finds, by rule and node, but
 * the rules `except` names.
 */
async function axeFinds(page, except = []) {
  const builder = new AxeBuilder({ page }).withTags([
    "wcag2a",
    "wcag2aa",
    "wcag21aa",
    "wcag22aa",
  ]);
  if (except.length) builder.disableRules(except);
  const { violations } = await builder.analyze();
  return violations.map(
    (v) =>
      `${v.id}: ${v.nodes.map((n) => `${n.target} (${n.failureSummary?.split("\n").slice(1).join(" ").trim()})`).join(", ")}`,
  );
}

/**
 * Puts a field's caret after its text, so what is typed is added at its
 * end: End would go to the end of a wrapped textarea's line. A number
 * field takes no selection; its caret is at its end already.
 */
const caretAtEnd = (field) =>
  field.evaluate((el) => {
    try {
      el.setSelectionRange(el.value.length, el.value.length);
    } catch {
      // A number field has no selection to set.
    }
  });

/** The fields' values, in order. */
const values = (page) =>
  controls(page, "input").evaluateAll((inputs) => inputs.map((i) => i.value));

/** The overlays open: dialogs, drawers, sheets and popovers. */
const overlayCount = (page) => page.locator("[role=dialog]").count();

/** Opens a story's overlay from its "Open" trigger, by the keyboard. */
async function openHost(page) {
  const open = controls(page, "button").filter({ hasText: "Open" }).first();
  await open.focus();
  await page.keyboard.press("Enter");
  await settle(page);
  assert((await overlayCount(page)) > 0, "Enter on Open opens the overlay");
}

/**
 * A modal overlay from its trigger, the story's first button: Tab reaches
 * it, Enter opens the overlay with focus inside, Tab keeps it inside,
 * Escape closes it back to the trigger, a click opens it and a click on its
 * close named `closeName` closes it.
 */
async function modal(page, closeName) {
  const trigger = controls(page, "button").first();
  const overlay = page.locator("[role=dialog]");
  const inside = () =>
    page.evaluate(() => !!document.activeElement?.closest("[role=dialog]"));
  await focusStart(page);
  await page.keyboard.press("Tab");
  await settle(page);
  assert.equal(
    await trigger.evaluate((el) => el === document.activeElement),
    true,
    `Tab reaches the trigger (focus is on ${await focused(page)})`,
  );
  const whole = await arriving(page, "[role=dialog]");
  await page.keyboard.press("Enter");
  await settle(page);
  assert.equal(await overlay.count(), 1, "Enter opens it");
  await whole("the overlay");
  assert.equal(
    await inside(),
    true,
    `focus moves in (focus is on ${await focused(page)})`,
  );
  for (let i = 0; i < 8; i++) await page.keyboard.press("Tab");
  await settle(page);
  assert.equal(
    await inside(),
    true,
    `Tab stays inside (focus is on ${await focused(page)})`,
  );
  const gone = await leaving(page, "[role=dialog], .kozmos-modal-overlay");
  await page.keyboard.press("Escape");
  await settle(page);
  assert.equal(await overlay.count(), 0, "Escape closes it");
  await gone("the overlay, or its scrim,");
  assert.equal(
    await trigger.evaluate((el) => el === document.activeElement),
    true,
    `Escape hands focus back to the trigger (focus is on ${await focused(page)})`,
  );
  await press(trigger);
  await settle(page);
  assert.equal(await overlay.count(), 1, "a click opens it");
  await press(overlay.getByRole("button", { name: closeName }));
  await settle(page);
  assert.equal(await overlay.count(), 0, `a click on ${closeName} closes it`);
  return `Tab to the trigger, Enter opened it with focus inside, Tab stayed inside, Escape closed it to the trigger, a click opened it and ${closeName} closed it`;
}

/** The day focus is on in a calendar (`data-day`), or null. */
const focusedDay = (page) =>
  page.evaluate(
    () => document.activeElement?.closest?.("[data-day]")?.dataset.day ?? null,
  );

/** A `YYYY-MM-DD` day `by` days on, read as UTC. */
const daysOn = (day, by) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000)
    .toISOString()
    .slice(0, 10);

/**
 * A Calendar story's keyboard and pointer (wave V5): Tab reaches the grid's
 * one stop; forward (ArrowRight, ArrowLeft right to left) a day, ArrowDown
 * a week; then, one day chosen, Enter chooses it unless closed; a range,
 * a click starts it, the pointer over a later day draws the days between,
 * a click ends it. Page Down then shows the next month with focus on its
 * date, and the previous month's button shows this month again.
 */
async function calendarSteps(page, { range }) {
  const grid = controls(page, "[role=grid]").first();
  const title = controls(page, ".kozmos-calendar-title").first();
  await focusStart(page);
  for (let i = 0; i < 4 && !(await focusedDay(page)); i++) {
    await page.keyboard.press("Tab");
    await settle(page);
  }
  const start = await focusedDay(page);
  assert(start, `Tab reaches a day (focus is on ${await focused(page)})`);
  assert.equal(
    await page.evaluate(() => document.activeElement?.getAttribute("tabindex")),
    "0",
    "the day Tab reaches is the grid's one stop",
  );
  const rtl = await grid.evaluate(
    (el) => getComputedStyle(el).direction === "rtl",
  );
  await page.keyboard.press(rtl ? "ArrowLeft" : "ArrowRight");
  await settle(page);
  assert.equal(
    await focusedDay(page),
    daysOn(start, 1),
    `${rtl ? "ArrowLeft, right to left," : "ArrowRight"} moves a day on`,
  );
  await page.keyboard.press("ArrowDown");
  await settle(page);
  const reached = daysOn(start, 8);
  assert.equal(await focusedDay(page), reached, "ArrowDown moves a week on");
  const cell = (day) => page.locator(`[data-day="${day}"]`).first();
  let did;
  if (!range) {
    await page.keyboard.press("Enter");
    await settle(page);
    const closed =
      (await cell(reached).getAttribute("aria-disabled")) === "true";
    assert.equal(
      await cell(reached).getAttribute("aria-selected"),
      closed ? "false" : "true",
      closed
        ? `Enter leaves ${reached}, closed, unchosen`
        : `Enter chooses ${reached}`,
    );
    did = `Enter ${closed ? "left closed" : "chose"} ${reached}`;
  } else {
    const days = controls(page, "[data-day]:not([aria-disabled])");
    const first = await days.nth(2).getAttribute("data-day");
    const last = daysOn(first, 4);
    await cell(first).click();
    await settle(page);
    assert.equal(
      await cell(first).getAttribute("data-selected"),
      "true",
      `a click starts the range on ${first}`,
    );
    await cell(last).hover();
    await settle(page);
    assert.equal(
      await cell(daysOn(first, 2)).getAttribute("data-in-range"),
      "true",
      "the pointer over a later day draws the days between",
    );
    await cell(last).click();
    await settle(page);
    for (let by = 0; by <= 4; by++)
      assert.equal(
        await cell(daysOn(first, by)).getAttribute("aria-selected"),
        "true",
        `a second click ends it: ${daysOn(first, by)} is chosen`,
      );
    did = `a click started a range on ${first}, the pointer drew it, a click ended it on ${last}`;
    await cell(last).focus();
  }
  const month = await title.textContent();
  const from = await focusedDay(page);
  await page.keyboard.press("PageDown");
  await settle(page);
  const next = await focusedDay(page);
  // A month on, or as far as the latest day allows (Bounds).
  assert(next > from, `Page Down moves focus on from ${from} (to ${next})`);
  if ((await title.textContent()) !== month) {
    await controls(page, "button.kozmos-calendar-nav-button").first().click();
    await settle(page);
    assert.equal(
      await title.textContent(),
      month,
      "the previous month's button shows the month again",
    );
  }
  return `Tab to ${start}, ${rtl ? "ArrowLeft" : "ArrowRight"} and ArrowDown to ${reached}, ${did}, Page Down to ${next}, the previous month's button back to ${month}`;
}

/**
 * A date or time field that holds nothing writes its "dd/mm/yyyy" in the
 * hint's grey, and a value in full ink (GAP-580).
 */
async function inkOfItsValue(field) {
  const { value, colour, wanted } = await field.evaluate((input) => {
    const probe = document.createElement("span");
    probe.style.color = `var(--primitives-colors-foreground-${input.value ? 0 : 400})`;
    input.parentElement.append(probe);
    const wanted = getComputedStyle(probe).color;
    probe.remove();
    return {
      value: input.value,
      // The fill, which WebKit draws an empty part in, not `color`.
      colour: getComputedStyle(input).webkitTextFillColor,
      wanted,
    };
  });
  assert.equal(
    colour,
    wanted,
    `the field's words are ${value ? `${value}, in full ink` : "a hint, in its grey"}`,
  );
}

/**
 * A focused control's ring is drawn at both its sides, 2 to 4 out from it,
 * over the controls beside it (GAP-592). Read from the picture: the computed
 * shadow is whole however much of it a neighbour covers.
 */
async function ringAtBothSides(control, what) {
  const { x, y, width, height } = await control.boundingBox();
  const png = await control.page().screenshot({
    clip: { x: x - 8, y: y + height / 2, width: width + 16, height: 1 },
  });
  const cut = await control.evaluate(async (element, png) => {
    const ring = getComputedStyle(element).boxShadow.match(
      /rgb\((\d+), (\d+), (\d+)\) 0px 0px 0px 4px/,
    );
    if (!ring) return ["no ring"];
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = 1;
    const context = canvas.getContext("2d");
    context.drawImage(image, 0, 0);
    const scale = image.width / (element.getBoundingClientRect().width + 16);
    return Object.entries({ left: 5, right: image.width / scale - 5 })
      .filter(([, at]) => {
        const drawn = context.getImageData(at * scale, 0, 1, 1).data;
        return ring.slice(1).some((value, i) => Math.abs(value - drawn[i]) > 8);
      })
      .map(([side]) => side);
  }, png.toString("base64"));
  assert.deepEqual(cut, [], `${what}'s focus ring is cut: ${cut.join(", ")}`);
}

/**
 * The browser's own date field, where its picker button cannot give way
 * (Firefox 146): no button of Kozmos's is drawn, and Tab reaches the field.
 */
async function browserDateField(page, field) {
  assert.equal(
    await controls(page, ".kozmos-date-picker-trigger").count(),
    0,
    "the browser's field draws no button of Kozmos's",
  );
  await inkOfItsValue(field);
  await focusStart(page);
  for (let i = 0; i < 3; i++) {
    if (await field.evaluate((el) => el === document.activeElement)) break;
    await page.keyboard.press("Tab");
    await settle(page);
  }
  assert.equal(
    await field.evaluate((el) => el === document.activeElement),
    true,
    `Tab reaches the field (focus is on ${await focused(page)})`,
  );
  return "the browser's own field, with no button of Kozmos's: Tab reaches it";
}

/** A calendar drawn open, focus on `day`; Escape closes it to `trigger`. */
async function openOnItsDay(page, trigger, day, what) {
  const panel = page.locator("[role=dialog]");
  assert.equal(await panel.count(), 1, "the calendar is drawn open");
  assert.equal(
    await focusedDay(page),
    day,
    `it opens on ${what}, ${day} (focus is on ${await focused(page)})`,
  );
  await page.keyboard.press("Escape");
  await settle(page);
  assert.equal(await panel.count(), 0, "Escape closes it");
  assert.equal(
    await trigger.evaluate((el) => el === document.activeElement),
    true,
    `Escape hands focus to the button (focus is on ${await focused(page)})`,
  );
  return `open on ${what}, ${day}, with focus there; Escape closed it to the button`;
}

/** The map shell's sheet: its panel, its handle and what scrolls in it. */
const SHEET = ".kozmos-map-sheet";
const HANDLE = ".kozmos-map-sheet-handle";

/** Where the sheet is, in its shell, and how far its content is scrolled. */
const sheetAt = (page) =>
  controls(page, SHEET).evaluate((node) => {
    const box = node.getBoundingClientRect();
    const shell = node.parentElement.getBoundingClientRect();
    return {
      top: box.top,
      height: box.height,
      room: shell.height,
      x: box.left + box.width / 2,
      detent: node.dataset.detent,
      scrolled: node.querySelector("[data-kozmos-scroller]").scrollTop,
    };
  });

/**
 * Runs `act` and waits for the sheet and its content to come to rest, by
 * their readings (lib/motion-waits.mjs), never by a time: `moves` says
 * whether either must have moved, or must both have stayed.
 */
async function sheetRests(page, act, { moves }) {
  const rest = await readingSettled(
    controls(page, SHEET),
    (node) => [
      node.getBoundingClientRect().height,
      node.querySelector("[data-kozmos-scroller]").scrollTop,
      // An open result group scrolls inside the list (decision 293).
      ...[...node.querySelectorAll(".kozmos-poi-result-group > ul")].map(
        (members) => members.scrollTop,
      ),
    ],
    { act, moves, animations: true },
  );
  assert(
    rest.settled,
    `the sheet ${rest.why}: [height, scrollTop] ${rest.timeline}`,
  );
  return sheetAt(page);
}

/**
 * A drag on the sheet from a point, `dy` down: two small moves first, as a
 * finger's are, so the sheet takes the pointer while it is still over it,
 * and a rest before it lets go, so the distance decides and not the speed.
 * By the mouse; `finger` draws it with Chromium's own touch input instead.
 */
async function dragSheet(page, x, y, dy, { moves, finger = false }) {
  const sign = Math.sign(dy);
  const path = [
    3,
    8,
    ...Array.from(
      { length: 10 },
      (_, i) => 8 + (dy * sign - 8) * ((i + 1) / 10),
    ),
  ].map((step) => y + sign * step);
  if (!finger)
    return sheetRests(
      page,
      async () => {
        await page.mouse.move(x, y);
        await page.mouse.down();
        for (const at of path) {
          await page.mouse.move(x, at);
          await page.waitForTimeout(16);
        }
        await page.waitForTimeout(150);
        await page.mouse.up();
      },
      { moves },
    );
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, touchPoints) =>
    cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
  try {
    return await sheetRests(
      page,
      async () => {
        await touch("touchStart", [{ x, y }]);
        for (const at of path) {
          await touch("touchMove", [{ x, y: at }]);
          await page.waitForTimeout(16);
        }
        await page.waitForTimeout(150);
        await touch("touchEnd", []);
      },
      { moves },
    );
  } finally {
    await cdp.detach();
  }
}

/**
 * The sheet's handle, focused by Tab: its grip draws the focus; Home and End
 * take the sheet to its shortest and tallest detents and the arrows a detent
 * each way, said by the handle; a press walks up a detent, or round to the
 * shortest from the tallest, and a drag takes the sheet with it.
 */
async function driveHandle(page, handle) {
  const grip = handle.locator(":scope > *");
  const focusLook = await lookOf(grip);
  await handle.evaluate((el) => el.blur());
  await settle(page);
  assert(
    !same(focusLook, await lookOf(grip)),
    "the sheet's grip draws no focus: its look is the same focused from the keyboard and at rest",
  );
  await handle.focus();
  const last = Number(await handle.getAttribute("aria-valuemax"));
  assert(last > 0, "a sheet with a handle has more than one detent");
  const heights = [];
  const at = async (index, sheet, by) => {
    assert.equal(
      Number(await handle.getAttribute("aria-valuenow")),
      index,
      `${by} takes the sheet to detent ${index + 1} of ${last + 1}`,
    );
    assert.equal(
      await handle.getAttribute("aria-valuetext"),
      sheet.detent,
      `the handle says the detent the sheet is at after ${by}`,
    );
    heights[index] ??= sheet.height;
    assert(
      Math.abs(sheet.height - heights[index]) <= 1.5,
      `${by} rests the sheet at ${heights[index]}, not ${sheet.height}`,
    );
  };
  const key = (name) => sheetRests(page, () => page.keyboard.press(name), {});
  await at(0, await key("Home"), "Home");
  for (let index = 1; index <= last; index++)
    await at(index, await key("ArrowUp"), "ArrowUp");
  await at(last, await key("ArrowUp"), "ArrowUp at the tallest");
  await at(last - 1, await key("ArrowDown"), "ArrowDown");
  await at(last, await key("End"), "End");
  assert(
    heights.every((height, index) => !index || height > heights[index - 1]),
    `the detents grow: ${heights.map(Math.round).join(", ")}`,
  );
  const round = await sheetRests(page, () => press(handle), { moves: true });
  await at(0, round, "a press at the tallest");
  await at(
    1,
    await sheetRests(page, () => press(handle), { moves: true }),
    "a press",
  );
  const box = await handle.boundingBox();
  await at(
    0,
    await dragSheet(
      page,
      box.x + box.width / 2,
      box.y + box.height / 2,
      heights[1] - heights[0],
      { moves: true },
    ),
    "a drag down by its handle",
  );
  return heights.map(Math.round);
}

const INTERACTIONS = {
  /**
   * Decision 238: every icon, counter and remove at a pill's end sits
   * concentric with the pill's round end, as far from that end as from the
   * top and bottom, measured from the pill's outer edge in the reading
   * direction. React's stories measure the same in their play checks
   * (scripts/lib/concentric-ends.mjs).
   */
  async "concentric-ends"(page) {
    const { measured, problems } = await page.evaluate(measureConcentricEnds);
    assert(measured > 0, "the story draws a part at a pill's end");
    assert.deepEqual(problems, [], "every end part is concentric");
    return `${measured} end parts concentric with their pills' ends`;
  },
  /**
   * A value held to its first lines (GAP-331): the link under it, there for
   * the long value alone, shows the rest by keyboard and folds it by
   * pointer, and keeps the focus as its words change.
   */
  async "read-more"(page) {
    const link = controls(page, "button");
    assert.equal(await link.count(), 1, "only the long value has a link");
    const value = page.locator(
      `[id="${await link.getAttribute("aria-controls")}"]`,
    );
    const read = async () => {
      await settle(page);
      return {
        tall: await value.evaluate((el) => el.clientHeight),
        name: (await link.textContent()).trim(),
        expanded: await link.getAttribute("aria-expanded"),
        focused: await link.evaluate((el) => el === document.activeElement),
      };
    };
    const folded = await read();
    assert.equal(folded.name, "Read more");
    assert.equal(folded.expanded, "false");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    const open = await read();
    assert(open.tall > folded.tall, "the rest of the value shows");
    assert.equal(open.name, "Read less");
    assert.equal(open.expanded, "true");
    assert.equal(open.focused, true, "the focus stays on the link");
    await press(link);
    const again = await read();
    assert.equal(again.tall, folded.tall, "it is folded as it was");
    assert.equal(again.name, "Read more");
    return `${folded.tall} tall, ${open.tall} by Tab and Enter, ${again.tall} by a press`;
  },
  /** The story's one button, by keyboard and pointer. */
  async button(page) {
    const buttons = controls(page, "button");
    assert.equal(await buttons.count(), 1, "the story draws one button");
    const name = await pressButton(page, buttons.first());
    return `${name}: Tab, a focus, Enter, Space, a hover and a click`;
  },

  /** A disabled button: no stop for Tab, no click for the pointer, no loader. */
  async "button-disabled"(page) {
    const did = await unavailable(page);
    const loader = await controls(page, "button")
      .first()
      .evaluate((el) => !!el.querySelector(".kozmos-button-loader"));
    assert.equal(loader, false, "a disabled button draws no loading arc");
    return did;
  },

  /**
   * A loading button: unavailable as a disabled one is, and its arc leads
   * the label, hidden from assistive technology. A loading story with no
   * arc fails.
   */
  async "button-loading"(page) {
    const did = await unavailable(page);
    const arc = await controls(page, "button")
      .first()
      .evaluate((el) => {
        const loader = el.querySelector(".kozmos-button-loader");
        // The arc is the loader's own <svg> (SpinnerArc.ts).
        return {
          drawn: !!loader,
          first: el.firstElementChild === loader && !!loader,
          hidden: loader?.getAttribute("aria-hidden"),
        };
      });
    assert.equal(arc.drawn, true, "the loading button draws its arc");
    assert.equal(arc.first, true, "the loading arc leads the label");
    assert.equal(
      arc.hidden,
      "true",
      "the loading arc is hidden from assistive technology",
    );
    return `${did}, its arc before the label`;
  },

  /**
   * Icon buttons that load: each unavailable and still named, and its spinner
   * the one thing drawn in it but its count, in the middle, where the icon
   * was (GAP-594).
   */
  async "loading-marks"(page) {
    const buttons = await controls(page, "button").evaluateAll((all) =>
      all.map((button) => {
        const box = button.getBoundingClientRect();
        const drawn = [...button.childNodes].flatMap((node) => {
          const range = document.createRange();
          range.selectNode(node);
          const { x, y, width, height } =
            node instanceof Element
              ? node.getBoundingClientRect()
              : range.getBoundingClientRect();
          // What is hidden but read is 1 square.
          return width <= 1 || node.dataset?.slot === "counter"
            ? []
            : [
                {
                  loader: !!node.matches?.(".kozmos-button-loader"),
                  size: [width, height],
                  off: [
                    x + width / 2 - box.x - box.width / 2,
                    y + height / 2 - box.y - box.height / 2,
                  ].map((value) => Math.round(value * 10) / 10 + 0),
                },
              ];
        });
        return {
          disabled: button.disabled,
          name: button.getAttribute("aria-label"),
          square: box.width === box.height,
          drawn,
        };
      }),
    );
    assert(buttons.length > 1, "the story draws more than one button");
    for (const button of buttons)
      assert.deepEqual(
        { ...button, name: !!button.name },
        {
          disabled: true,
          name: true,
          square: true,
          drawn: [{ loader: true, size: [16, 16], off: [0, 0] }],
        },
        `${button.name}: named, unavailable, its spinner alone in the middle`,
      );
    return `${buttons.length} loading buttons, each named, its spinner alone in the middle`;
  },

  /** Every button, Tab after Tab in reading order, each pressed and hovered. */
  async "buttons-in-order"(page) {
    const buttons = await controls(page, "button:not([disabled])").all();
    assert(buttons.length > 1, "the story draws more than one button");
    await focusStart(page);
    for (const button of buttons) {
      await page.keyboard.press("Tab");
      await settle(page);
      await pressButton(page, button, { tabbed: true });
      // Focus back on it, so the next Tab is the next button's.
      await button.focus();
    }
    return `${buttons.length} buttons, Tab after Tab in reading order, each pressed and hovered`;
  },

  /**
   * Every button of a MapOverlay whose stack is taller than the map leaves
   * room for, so it scrolls (`[data-scrolls]`), as buttons-in-order: POICard
   * InsideMapOverlay, as React's story draws it. Firefox makes a scroll
   * container a Tab stop of its own, before what it holds, and that stop is
   * kept: it is the platform's, and no key of Kozmos's is lost on it, where
   * GAP-312's tree scroller held the rows' keys. `tabindex="-1"` on the
   * stack would also take Chromium's keyboard-focusable scroller from a
   * stack that holds only text (axe's scrollable-region-focusable). So in
   * Firefox the first Tab lands on the stack itself and the next reaches the
   * first button; in Chromium and WebKit no Tab lands on the stack. A stack
   * that does not scroll, a stop on anything else, or a stop on the stack
   * in another engine, fails.
   */
  async "buttons-in-scrolling-overlay"(page) {
    const stack = controls(page, ".kozmos-map-overlay-stack");
    assert.equal(await stack.count(), 1, "the story draws one overlay stack");
    assert.equal(
      await stack.evaluate((el) => el.hasAttribute("data-scrolls")),
      true,
      "the overlay stack scrolls (data-scrolls)",
    );
    const onStack = () => stack.evaluate((el) => el === document.activeElement);
    const buttons = await controls(page, "button:not([disabled])").all();
    assert(buttons.length > 1, "the story draws more than one button");
    await focusStart(page);
    let stops = 0;
    for (const [index, button] of buttons.entries()) {
      await page.keyboard.press("Tab");
      await settle(page);
      if (index === 0 && ENGINE === "firefox") {
        assert.equal(
          await onStack(),
          true,
          `Firefox's first Tab stop is the scrolling stack (focus is on ${await focused(page)})`,
        );
        stops++;
        await page.keyboard.press("Tab");
        await settle(page);
      }
      assert.equal(
        await onStack(),
        false,
        `no Tab stop on the stack before ${await button.evaluate((el) => window.__kozmosVue.describe(el))} in ${ENGINE}`,
      );
      await pressButton(page, button, { tabbed: true });
      await button.focus();
    }
    return `${buttons.length} buttons, Tab after Tab in reading order, each pressed and hovered, ${stops ? "after Firefox's stop on the scrolling stack" : "with no stop on the scrolling stack"}`;
  },

  /**
   * ThemeProvider's demo: its three buttons, Tab after Tab, each pressed by
   * Enter, set the theme of the provider the story draws (useTheme's
   * setTheme): Light and Dark their own, System the page's colour scheme.
   * A button that sets nothing, or another theme, fails.
   */
  async "theme-switch"(page) {
    const buttons = await controls(page, "button").all();
    assert.equal(buttons.length, 3, "the demo draws three buttons");
    const themeOf = () =>
      buttons[0].evaluate((el) =>
        el.closest("[data-kozmos-root]")?.getAttribute("data-theme"),
      );
    const system = await page.evaluate(() =>
      matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light",
    );
    const wanted = ["light", "dark", system];
    await focusStart(page);
    const did = [];
    for (const [index, button] of buttons.entries()) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await button.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      assert.equal(
        await button.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      // From the other theme, so each press is seen to change it.
      await buttons[index === 1 ? 0 : 1].evaluate((el) => el.click());
      await settle(page);
      await button.focus();
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(
        await themeOf(),
        wanted[index],
        `Enter on ${name} sets the provider's theme to ${wanted[index]}`,
      );
      did.push(`${name} ${wanted[index]}`);
    }
    return `Tab, then Enter on each: ${did.join(", ")}`;
  },

  /**
   * Every link, button and field, Tab after Tab in reading order: each link
   * followed by Enter and by a click (heard, not followed), each button
   * pressed and hovered, each field typed into, a read-only one holding its
   * value. A story's controls are reached in the order they are drawn,
   * whatever kind each is.
   */
  async "controls-in-order"(page) {
    await stayOnPage(page);
    // One selector, so every kind is looked for inside the story's surface.
    const all = await controls(
      page,
      ":is(a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]))",
    ).all();
    assert(all.length > 0, "the story draws a link, a button or a field");
    await focusStart(page);
    const done = { link: 0, button: 0, field: 0 };
    for (const control of all) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await control.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      const tag = await control.evaluate((el) => el.localName);
      if (tag === "a") {
        await followLink(page, control);
        done.link++;
      } else if (tag === "button") {
        await pressButton(page, control, { tabbed: true });
        done.button++;
      } else if (await control.evaluate((el) => el.readOnly)) {
        const before = await control.inputValue();
        await page.keyboard.type("4");
        await settle(page);
        assert.equal(
          await control.inputValue(),
          before,
          `${name} is read only, and holds its value`,
        );
        done.field++;
      } else {
        await caretAtEnd(control);
        await page.keyboard.type("4");
        await settle(page);
        assert.match(
          await control.inputValue(),
          /4$/,
          `${name} holds what was typed`,
        );
        done.field++;
      }
      // Focus back on it, so the next Tab is the next control's.
      await control.focus();
    }
    return `${done.link} link(s), ${done.button} button(s) and ${done.field} field(s), Tab after Tab in reading order`;
  },

  /**
   * A NumberInput with its steppers: every control as `controls-in-order`
   * reads it, and the number's focus ring whole between the two steppers.
   */
  async "number-input"(page) {
    const done = await INTERACTIONS["controls-in-order"](page);
    const number = controls(page, "input[type=number]").first();
    await number.focus();
    await settle(page);
    await ringAtBothSides(number, "the number");
    return `${done}; the number's ring is whole`;
  },

  /**
   * Navigation (NavigationItem, Sidebar, Navbar, BottomNavigation): every
   * link and button, Tab after Tab in reading order. An item (a
   * NavigationItem or a bar's item) draws a focus that differs from its
   * rest; Enter fires one click, and Space a button's; a click fires one;
   * the pointer's hover changes its look but on the selected item, which
   * keeps its fill as React's does. It is the page (`aria-current="page"`)
   * exactly when it is selected, and the story marks one so. A selected rail
   * item's 2px bar runs down its inline end: its right edge left to right,
   * its left edge right to left. The other controls (a Navbar's Buttons) are
   * pressed and hovered, as `controls-in-order` presses them, and a story's
   * own plain element pressed only.
   */
  async "navigation-items"(page) {
    await stayOnPage(page);
    const all = await controls(
      page,
      ":is(a[href], button:not([disabled]))",
    ).all();
    assert(all.length > 0, "the story draws a link or a button");
    await focusStart(page);
    const done = { items: 0, current: 0, bars: 0, other: 0 };
    for (const control of all) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await control.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      const item = await control.evaluate((el) => ({
        is: el.matches("[data-placement], [data-slot=bottom-navigation-item]"),
        link: el.localName === "a",
        selected: el.hasAttribute("data-selected"),
        current: el.getAttribute("aria-current"),
      }));
      if (!item.is) {
        // A Kozmos control (a Button) is pressed and hovered; the story's own
        // plain element (Contextual's context switcher, a bare <button> in
        // React's story too) draws no hover of its own, so it is pressed by
        // Enter, Space and a click only.
        if (await control.evaluate((el) => /\bkozmos-/.test(el.className)))
          if (item.link) await followLink(page, control);
          else await pressButton(page, control, { tabbed: true });
        else
          for (const key of item.link ? ["Enter"] : ["Enter", "Space"]) {
            const before = await clicks(page);
            await page.keyboard.press(key);
            await settle(page);
            assert.equal(
              (await clicks(page)) - before,
              1,
              `${key} on ${name} fires one click`,
            );
          }
        done.other++;
        await control.focus();
        continue;
      }
      assert.equal(
        item.current === "page",
        item.selected,
        `${name} is the page exactly when it is selected (aria-current ${item.current})`,
      );
      if (item.selected) done.current++;
      await away(page);
      const focusLook = await lookOf(control);
      await control.evaluate((el) => el.blur());
      await settle(page);
      const rest = await lookOf(control);
      assert(
        !same(focusLook, rest),
        `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
      );
      await control.focus();
      for (const key of item.link ? ["Enter"] : ["Enter", "Space"]) {
        const before = await clicks(page);
        await page.keyboard.press(key);
        await settle(page);
        assert.equal(
          (await clicks(page)) - before,
          1,
          `${key} on ${name} fires one click`,
        );
      }
      await control.evaluate((el) => el.blur());
      const at = await middleOf(control);
      await pointAt(page, at.x, at.y);
      await settle(page);
      if (PHONE) {
        if (!item.selected) skip(`${name}'s hover`, NO_HOVER);
      } else if (!item.selected)
        assert(
          !same(await lookOf(control), rest),
          `${name} draws no hover: its look is the same under the pointer and at rest`,
        );
      const before = await clicks(page);
      await pressHere(page);
      await settle(page);
      assert.equal(
        (await clicks(page)) - before,
        1,
        `a click on ${name} fires one click`,
      );
      await away(page);
      const bar = await control.evaluate((el) => {
        const indicator = el.querySelector(
          "[data-slot=navigation-item-indicator]",
        );
        if (!indicator) return null;
        const own = el.getBoundingClientRect();
        const drawn = indicator.getBoundingClientRect();
        return {
          rtl: getComputedStyle(el).direction === "rtl",
          width: drawn.width,
          height: drawn.height - own.height,
          start: drawn.left - own.left,
          end: own.right - drawn.right,
        };
      });
      if (bar) {
        assert(
          Math.abs(bar.width - 2) < 0.5 && Math.abs(bar.height) < 0.5,
          `${name}'s bar is 2px wide and its full height (${JSON.stringify(bar)})`,
        );
        assert(
          Math.abs(bar.rtl ? bar.start : bar.end) < 0.5,
          `${name}'s bar runs down its inline end, the ${bar.rtl ? "left" : "right"} (${JSON.stringify(bar)})`,
        );
        done.bars++;
      }
      done.items++;
      await control.focus();
    }
    assert(done.current > 0, "the story marks the current page");
    return `${done.items} item(s), ${done.current} the page, ${done.bars} bar(s) at the inline end, and ${done.other} other control(s), Tab after Tab in reading order`;
  },

  /**
   * The buttons at fields' ends (GAP-154, GAP-212): Enter on each fires one
   * click, and a toggle's pressed state flips; then each field is typed
   * into, a read-only one holding its value. An edit the story answers by
   * making its field editable (EditAction's Map Style) is seen so: the
   * field takes what is typed.
   */
  async "field-actions"(page) {
    const buttons = await controls(page, "button.kozmos-input-action").all();
    assert(buttons.length > 0, "the story draws a button at a field's end");
    for (const button of buttons) {
      const name = await button.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      const pressed = await button.getAttribute("aria-pressed");
      await button.focus();
      await settle(page);
      const before = await clicks(page);
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(
        (await clicks(page)) - before,
        1,
        `Enter on ${name} fires one click`,
      );
      if (pressed !== null)
        assert.equal(
          await button.getAttribute("aria-pressed"),
          pressed === "true" ? "false" : "true",
          `Enter on ${name} flips its pressed state`,
        );
    }
    let editable = 0;
    for (const field of await controls(page, "input").all()) {
      const name = await field.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      const readOnly = await field.evaluate((el) => el.readOnly);
      const before = await field.inputValue();
      await field.focus();
      await caretAtEnd(field);
      await page.keyboard.type("4");
      await settle(page);
      if (readOnly)
        assert.equal(
          await field.inputValue(),
          before,
          `${name} is read only, and holds its value`,
        );
      else {
        assert.equal(
          await field.inputValue(),
          `${before}4`,
          `${name} holds what was typed`,
        );
        editable++;
      }
    }
    return `${buttons.length} field-end button(s), each by Enter, then ${editable} editable field(s) typed into`;
  },

  /**
   * A mixed field (GAP-153): it shows "Multiple values" and none of its
   * own; typed into, it holds the number or text typed, is no longer mixed
   * and offers its reset; the reset takes it back to mixed, empty, with the
   * focus on the field, not lost to the page.
   */
  async "mixed-field"(page) {
    const field = controls(page, "input[data-mixed]").first();
    assert.equal(
      (await controls(page, "input[data-mixed]").count()) > 0,
      true,
      "the story draws a mixed field",
    );
    const id = await field.getAttribute("id");
    const own = controls(page, `input[id="${id}"]`);
    assert.equal(
      await own.getAttribute("placeholder"),
      "Multiple values",
      "the mixed field shows Multiple values",
    );
    assert.equal(await own.inputValue(), "", "the mixed field shows no value");
    await own.focus();
    await page.keyboard.type("4");
    await settle(page);
    assert.equal(await own.inputValue(), "4", "the field holds what was typed");
    assert.equal(
      await own.getAttribute("data-mixed"),
      null,
      "an edited field is no longer mixed",
    );
    const reset = own
      .locator("xpath=ancestor::*[contains(@class, 'kozmos-field')][1]")
      .locator("[data-slot=reset-mixed]");
    assert.equal(await reset.count(), 1, "the edited field offers its reset");
    await reset.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await own.getAttribute("data-mixed"),
      "",
      "the reset takes the field back to mixed",
    );
    assert.equal(await own.inputValue(), "", "a mixed field shows no value");
    assert.equal(
      await own.evaluate((el) => el === document.activeElement),
      true,
      `the reset hands the focus to its field (focus is on ${await focused(page)})`,
    );
    return "typed into the mixed field, which took the edit and offered its reset; the reset took it back, the focus on the field";
  },

  /**
   * A list of long names (decision 352), worked as any Listbox: a name takes
   * up to three lines and then ends in "…", its detail stays at the row's
   * end, and a word wider than its line is marked, which ends it in "…" on
   * that line. Unmarked, WebKit and Firefox cut it through a letter.
   */
  async "option-names"(page) {
    const names = await controls(page, "[role=option]").evaluateAll((rows) =>
      rows.map((row) => {
        const name = row.querySelector(".kozmos-option-label");
        const detail = row.querySelector(".kozmos-option-trailing");
        const style = getComputedStyle(name);
        return {
          words: name.textContent,
          lines:
            name.getBoundingClientRect().height / parseFloat(style.lineHeight),
          more: name.scrollHeight > name.clientHeight + 1,
          wide: name.scrollWidth > name.clientWidth,
          ends: style.display === "block" && style.textOverflow === "ellipsis",
          beside:
            detail.getBoundingClientRect().left >=
            name.getBoundingClientRect().right,
        };
      }),
    );
    for (const name of names) {
      assert(name.lines <= 3.01, `${name.words}: three lines at most`);
      assert(name.beside, `${name.words}: its detail stays beside it`);
      assert.equal(
        name.ends,
        name.wide && !name.more,
        `${name.words}: a word wider than its line, and only one, ends in "…"`,
      );
    }
    assert(
      names.some((name) => name.lines > 1.5 && !name.wide),
      "a name goes on under itself",
    );
    assert(
      names.some((name) => name.ends),
      "the story has a word wider than its line",
    );
    const lines = names.map((name) => Math.round(name.lines)).join(", ");
    return `names of ${lines} lines; ${await INTERACTIONS.listbox(page)}`;
  },

  /**
   * A native list (wave V2): Tab reaches it, ArrowDown moves its active row
   * (aria-activedescendant, focus staying on the list) and draws the
   * keyboard's ring, Enter chooses the active row, and a click chooses
   * another; a multiple list toggles each in. A list that ignores a key or
   * a press fails.
   */
  async listbox(page) {
    const list = controls(page, "[role=listbox]").first();
    const multiple =
      (await list.getAttribute("aria-multiselectable")) === "true";
    const activeId = () => list.getAttribute("aria-activedescendant");
    const chosen = () =>
      list.evaluate((el) =>
        [...el.querySelectorAll("[role=option][aria-selected=true]")].map(
          (row) => row.querySelector(".kozmos-option-label")?.textContent,
        ),
      );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await list.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the list (focus is on ${await focused(page)})`,
    );
    const start = await activeId();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const moved = await activeId();
    assert.notEqual(moved, start, "ArrowDown moves the active row");
    assert.equal(
      await list.evaluate((el) => el === document.activeElement),
      true,
      "focus stays on the list as its active row moves",
    );
    assert.equal(
      await list.getAttribute("data-modality"),
      "keyboard",
      "the keyboard's ring is drawn on the active row",
    );
    const label = await page
      .locator(`[id="${moved}"] .kozmos-option-label`)
      .textContent();
    const before = await chosen();
    await page.keyboard.press("Enter");
    await settle(page);
    const after = await chosen();
    assert.equal(
      after.includes(label),
      !before.includes(label) || !multiple,
      `Enter chooses ${label}`,
    );
    const rows = controls(page, "[role=listbox] [role=option]");
    const other = (await rows.count()) - 1;
    const otherLabel = await rows
      .nth(other)
      .locator(".kozmos-option-label")
      .textContent();
    const held = (await chosen()).includes(otherLabel);
    await press(rows.nth(other));
    await settle(page);
    // A multiple list's click toggles the row; a single list's chooses it.
    assert.equal(
      (await chosen()).includes(otherLabel),
      multiple ? !held : true,
      `a click ${multiple && held ? "takes out" : "chooses"} ${otherLabel}`,
    );
    if (!multiple)
      assert.deepEqual(await chosen(), [otherLabel], "one option is chosen");
    return `Tab to the list, ArrowDown to ${label} with the ring, Enter on it, a click on ${otherLabel}${multiple ? ", each toggled in" : ""}`;
  },

  /**
   * A native Select (wave V2): Tab reaches its trigger, Enter opens its
   * list (in the theme's portal) with focus on a row, ArrowDown and Enter
   * choose the next row, closing the list and handing focus back, and the
   * trigger shows the row's words; then a click opens it and a click on
   * the last row chooses that one. A select that ignores a key or a press
   * fails.
   */
  async select(page) {
    const trigger = controls(page, "[role=combobox]").first();
    const list = page.locator("[role=listbox]");
    const words = async () => (await trigger.textContent()).trim();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the trigger (focus is on ${await focused(page)})`,
    );
    const before = await words();
    const whole = await arriving(page, "[role=listbox]");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 1, "Enter opens the list");
    await whole("the list");
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? "",
      ),
      "option",
      `the open list has focus on a row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const row = await page.evaluate(() =>
      document.activeElement
        ?.querySelector(".kozmos-option-content")
        ?.textContent?.trim(),
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 0, "Enter on a row closes the list");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `the choice hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    assert.equal(await words(), row, `the trigger shows ${row}`);
    assert.notEqual(await words(), before, "the choice changed the value");
    await press(trigger);
    await settle(page);
    assert.equal(await list.count(), 1, "a click opens the list");
    const last = list.locator("[role=option]").last();
    const lastWords = (
      await last.locator(".kozmos-option-content").textContent()
    ).trim();
    await press(last);
    await settle(page);
    assert.equal(await list.count(), 0, "a click on a row closes the list");
    assert.equal(await words(), lastWords, `a click chose ${lastWords}`);
    return `Tab to the trigger, Enter to open, ArrowDown and Enter to choose ${row}, a click to open and a click on ${lastWords}`;
  },

  /** A disabled Select: no stop for Tab, and a press opens nothing. */
  async "select-disabled"(page) {
    const trigger = controls(page, "[role=combobox]").first();
    assert.equal(await trigger.isDisabled(), true, "the trigger is disabled");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      false,
      "Tab passes the disabled trigger",
    );
    const box = await trigger.boundingBox();
    await pressAt(page, box.x + box.width / 2, box.y + box.height / 2);
    await settle(page);
    assert.equal(
      await page.locator("[role=listbox]").count(),
      0,
      "a press on the disabled trigger opens nothing",
    );
    return "unavailable to Tab, and a press opens nothing";
  },

  /**
   * A Select drawn open: its rows are named by their words and counts, a
   * row has focus, and Escape closes the list, handing focus back to the
   * trigger.
   */
  async "select-open"(page) {
    const list = page.locator("[role=listbox]");
    assert.equal(await list.count(), 1, "the list is drawn open");
    assert.equal(
      await list.locator('[role=option][aria-label="POI, 96"]').count(),
      1,
      "a row is named by its words and its count",
    );
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? "",
      ),
      "option",
      `a row has focus (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes the list");
    assert.equal(
      await controls(page, "[role=combobox]")
        .first()
        .evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    return "open with a row focused, each named by its words and count, Escape closes it and focus goes back";
  },

  /**
   * A mixed Select (GAP-153): a choice edits it, offering its reset, and the
   * reset takes it back to mixed with the focus on its trigger.
   */
  async "select-mixed"(page) {
    const trigger = controls(page, "[role=combobox][data-mixed]").first();
    const id = await trigger.getAttribute("id");
    const own = controls(page, `[role=combobox][id="${id}"]`);
    await own.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await own.getAttribute("data-mixed"),
      null,
      "a choice edits the mixed field",
    );
    const reset = own
      .locator("xpath=ancestor::*[contains(@class, 'kozmos-field')][1]")
      .locator("[data-slot=reset-mixed]");
    assert.equal(await reset.count(), 1, "the edited field offers its reset");
    await reset.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await own.getAttribute("data-mixed"),
      "",
      "the reset takes the field back to mixed",
    );
    assert.equal(
      await own.evaluate((el) => el === document.activeElement),
      true,
      `the reset hands the focus to its trigger (focus is on ${await focused(page)})`,
    );
    return "chose in the mixed field, which took the edit and offered its reset; the reset took it back, the focus on the trigger";
  },

  /**
   * A native Combobox (wave V2): Tab reaches its field and opens its list
   * (in the theme's portal), focus staying in the field; typing filters the
   * list and makes the first match active; ArrowDown moves the active row
   * (aria-activedescendant); Enter chooses it, closing the list, and the
   * field shows its label; opened again, the list holds every option, the
   * chosen one marked, active and in view (GAP-588); Escape closes it. The
   * press that brings the focus back selects the chosen name, so a letter
   * replaces it, and a second one puts the caret (GAP-593). A field that
   * ignores a key or a press fails.
   */
  /**
   * TreeSelect (GAP-322): its field opens a tree at the choice, or the first
   * row. The arrows move and never choose; Escape closes, a row chosen shows
   * its path, and both give focus back; a press opens it, one outside closes.
   */
  async "tree-select"(page) {
    const field = controls(page, "[role=combobox][aria-haspopup=tree]").first();
    const tree = page.locator("[role=tree]");
    const words = async () => (await field.textContent()).trim();
    const onField = async (when) =>
      assert.equal(
        await field.evaluate((el) => el === document.activeElement),
        true,
        `${when} gives focus to the field (focus is on ${await focused(page)})`,
      );
    const active = () =>
      page.evaluate(() => {
        const row = document.activeElement?.closest("[role=treeitem]");
        return (
          row && {
            words: row.textContent.trim(),
            chosen: row.getAttribute("aria-selected") === "true",
          }
        );
      });
    if (await tree.count()) {
      assert.equal((await active())?.chosen, true, "it starts at the choice");
      await page.keyboard.press("Escape");
      await settle(page);
      assert.equal(await tree.count(), 0, "Escape closes the list");
      await onField("Escape");
    } else {
      await focusStart(page);
      await page.keyboard.press("Tab");
      await settle(page);
      await onField("Tab");
    }
    const before = await words();
    const whole = await arriving(page, ".kozmos-popover");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await tree.count(), 1, "Enter opens the list");
    await whole("the list");
    const first = await active();
    assert(first, `focus is on a row (it is on ${await focused(page)})`);
    if (first.chosen)
      assert(before.endsWith(first.words), `the row is the choice, ${before}`);
    await page.keyboard.press("End");
    await settle(page);
    assert.notEqual((await active()).words, first.words, "End moves");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await tree.count(), 0, "Escape closes the list");
    await onField("Escape");
    assert.equal(await words(), before, "moving chose nothing");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    await page.keyboard.press("Home");
    await settle(page);
    const top = await active();
    if (!top.chosen) {
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(await tree.count(), 0, "Enter on a row closes the list");
      await onField("a choice");
      assert.equal(await words(), top.words, "the field shows the choice");
    }
    await press(field);
    await settle(page);
    assert.equal(await tree.count(), 1, "a press opens the list");
    await page.mouse.click(2, page.viewportSize().height - 2);
    await settle(page);
    assert.equal(await tree.count(), 0, "a press outside closes it");
    return `opened at ${first.words}, chose ${top.words}, closed by Escape and a press outside`;
  },

  async combobox(page) {
    const field = controls(page, "input[role=combobox]").first();
    const list = page.locator("[role=listbox]");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the field (focus is on ${await focused(page)})`,
    );
    assert.equal(await list.count(), 1, "focus opens the list");
    const labels = await list
      .locator("[role=option] .kozmos-option-label")
      .allTextContents();
    assert(labels.length > 1, "the list draws its options");
    await field.fill("");
    await settle(page);
    // The grouped story opens on a query: every option is here.
    const every = await list
      .locator("[role=option] .kozmos-option-label")
      .allTextContents();
    const query = labels[1].slice(0, 2);
    await page.keyboard.type(query);
    await settle(page);
    const shown = await list
      .locator("[role=option] .kozmos-option-label")
      .allTextContents();
    assert(
      shown.every((label) =>
        label.toLowerCase().includes(query.toLowerCase()),
      ) || shown.length < labels.length,
      `typing "${query}" filters the list (${shown.join(", ")})`,
    );
    const activeId = await field.getAttribute("aria-activedescendant");
    assert(activeId, "typing makes the first match active");
    if (shown.length > 1) {
      await page.keyboard.press("ArrowDown");
      await settle(page);
      assert.notEqual(
        await field.getAttribute("aria-activedescendant"),
        activeId,
        "ArrowDown moves the active row",
      );
    }
    const chosen = await page
      .locator(
        `[id="${await field.getAttribute("aria-activedescendant")}"] .kozmos-option-label`,
      )
      .textContent();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 0, "Enter chooses and closes the list");
    assert.equal(await field.inputValue(), chosen, `the field shows ${chosen}`);
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(await list.count(), 1, "ArrowDown opens the list again");
    // GAP-588: the chosen option's name searches for nothing, so every
    // option is there, the chosen one marked, active and in view.
    assert.deepEqual(
      await list
        .locator("[role=option] .kozmos-option-label")
        .allTextContents(),
      every,
      `with ${chosen} chosen, the list opens on every option`,
    );
    const kept = list.locator("[role=option][aria-selected=true]");
    const inView = async (where) => {
      const seen = await kept.evaluate((row) => {
        const box = row.closest("[role=listbox]").getBoundingClientRect();
        const at = row.getBoundingClientRect();
        return {
          above: box.top - at.top,
          below: at.bottom - Math.min(box.bottom, innerHeight),
        };
      });
      assert(
        seen.above <= 0.5 && seen.below <= 0.5,
        `the chosen option is in view${where} (${JSON.stringify(seen)})`,
      );
    };
    assert.equal(
      await kept.locator(".kozmos-option-label").textContent(),
      chosen,
      "the chosen option is marked",
    );
    assert.equal(
      await field.getAttribute("aria-activedescendant"),
      await kept.getAttribute("id"),
      "the list starts on the chosen option",
    );
    await inView("");
    // The last option chosen, and a window too short for the list: it is
    // fitted to the room as it is placed, after it is drawn.
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await settle(page);
    const size = page.viewportSize();
    const under = await field.evaluate(
      (el) => el.getBoundingClientRect().bottom,
    );
    await page.setViewportSize({
      width: size.width,
      height: Math.ceil(under) + 110,
    });
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(await list.count(), 1, "the list opens in a short window");
    await inView(" in a short window");
    await page.setViewportSize(size);
    await settle(page);
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes the list");
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      "focus stays in the field",
    );
    const name = await field.inputValue();
    const selected = () =>
      field.evaluate((el) =>
        el.value.slice(el.selectionStart, el.selectionEnd),
      );
    await field.evaluate((el) => el.blur());
    await settle(page);
    await press(field);
    await settle(page);
    assert.equal(await selected(), name, "a press into the field selects it");
    // Each past a double click's time, which would select a word. A finger's
    // first tap on selected words keeps them in Chromium, in any field, and
    // draws their handles; the next puts the caret.
    for (let taps = PHONE && CHROMIUM ? 2 : 1; taps; taps--) {
      await page.waitForTimeout(600);
      await press(field);
    }
    await settle(page);
    assert.equal(await selected(), "", "the next press puts the caret");
    await field.evaluate((el) => el.blur());
    await settle(page);
    await press(field);
    await page.keyboard.type(query[0]);
    await settle(page);
    assert.equal(await field.inputValue(), query[0], "a letter replaces it");
    return `Tab to the field and its list, "${query}" typed and filtered, ArrowDown and Enter to choose ${chosen}, ArrowDown and Escape; a press selected ${name}, the next put the caret, a letter replaced it`;
  },

  /**
   * A mixed Combobox (GAP-153): a query keeps it mixed, a choice edits it,
   * offering its reset, and the reset takes it back to mixed with the focus
   * on its field.
   */
  async "combobox-mixed"(page) {
    const field = controls(page, "input[role=combobox][data-mixed]").first();
    const id = await field.getAttribute("id");
    const own = controls(page, `input[id="${id}"]`);
    await own.focus();
    await page.keyboard.type("d");
    await settle(page);
    assert.equal(
      await own.getAttribute("data-mixed"),
      "",
      "a query keeps the field mixed",
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await own.getAttribute("data-mixed"),
      null,
      "a choice edits the mixed field",
    );
    const reset = own
      .locator("xpath=ancestor::*[contains(@class, 'kozmos-field')][1]")
      .locator("[data-slot=reset-mixed]");
    assert.equal(await reset.count(), 1, "the edited field offers its reset");
    await reset.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await own.getAttribute("data-mixed"),
      "",
      "the reset takes the field back to mixed",
    );
    assert.equal(await own.inputValue(), "", "a mixed field shows no value");
    assert.equal(
      await own.evaluate((el) => el === document.activeElement),
      true,
      `the reset hands the focus to its field (focus is on ${await focused(page)})`,
    );
    return "typed a query that kept the field mixed, chose, which edited it and offered its reset; the reset took it back, the focus on the field";
  },

  /**
   * A ToggleButton: Tab reaches it and draws a focus that differs from its
   * rest; Space and Enter each flip aria-pressed, and a click flips it back
   * and forth, its pressed look differing from its unpressed one.
   */
  async "toggle-button"(page) {
    const toggle = controls(page, "button[aria-pressed]").first();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await toggle.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the toggle (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(toggle);
    const start = await toggle.getAttribute("aria-pressed");
    const flipped = start === "true" ? "false" : "true";
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(
      await toggle.getAttribute("aria-pressed"),
      flipped,
      "Space flips it",
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await toggle.getAttribute("aria-pressed"),
      start,
      "Enter flips it back",
    );
    await toggle.evaluate((el) => el.blur());
    await away(page);
    await settle(page);
    const rest = await lookOf(toggle);
    assert(
      !same(focusLook, rest),
      "it draws a focus that differs from its rest",
    );
    await press(toggle);
    await away(page);
    await toggle.evaluate((el) => el.blur());
    await settle(page);
    assert.equal(
      await toggle.getAttribute("aria-pressed"),
      flipped,
      "a click flips it",
    );
    assert(
      !same(rest, await lookOf(toggle)),
      "pressed, it looks unlike unpressed",
    );
    return `Tab reached it, Space and Enter flipped aria-pressed from ${start}, a click flipped it again, each look its own`;
  },

  /**
   * A FeedbackCard: Tab reaches the scale's one stop, a second Tab the
   * comment, which holds what is typed, and the submit stays disabled until
   * a click chooses an answer. Then Enter on the submit thanks the visitor,
   * the question gone, and a Submitting card's submit stays disabled
   * whatever is chosen.
   */
  async "feedback-card"(page) {
    const radios = controls(page, "[role=radio]");
    const comment = controls(page, "textarea");
    const submit = controls(page, "button").last();
    assert((await radios.count()) >= 2, "the card draws a scale");
    assert.equal(
      await submit.isDisabled(),
      true,
      "the submit waits for an answer",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await radios.evaluateAll((all) => all.includes(document.activeElement)),
      true,
      `Tab reaches the scale (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await comment.evaluate((el) => el === document.activeElement),
      true,
      `a second Tab reaches the comment (focus is on ${await focused(page)})`,
    );
    await page.keyboard.type("Clear signage.");
    await settle(page);
    assert.equal(
      await comment.inputValue(),
      "Clear signage.",
      "the comment holds what was typed",
    );
    await radios.last().click();
    await settle(page);
    assert.equal(
      await radios.last().getAttribute("aria-checked"),
      "true",
      "a click chooses the answer",
    );
    const words = (await submit.textContent()).trim();
    if (/Submitting/.test(words)) {
      assert.equal(
        await submit.isDisabled(),
        true,
        "a submitting card's submit stays disabled",
      );
      return "Tab to the scale, then the comment, typed into; a click chose the top answer, and the submitting card's submit stayed disabled";
    }
    assert.equal(
      await submit.isDisabled(),
      false,
      "answered, the submit can be pressed",
    );
    await submit.focus();
    const still = await arriving(
      page,
      '#storybook-root :has(> [tabindex="-1"]:is(h2, h3, h4))',
    );
    await page.keyboard.press("Enter");
    await still("the thanks");
    assert.equal(await radios.count(), 0, "sent, the question goes");
    assert.equal(
      await controls(page, ":is(h2, h3, h4, h5, h6)").count(),
      1,
      "sent, the card thanks the visitor under its heading",
    );
    return `Tab to the scale, then the comment, typed into; a click chose the top answer, and Enter on "${words}" sent it, the thanks in its place, still under reduced motion`;
  },

  /**
   * SettingsRow: each row's control is named by its row's name and
   * described by its description and state; Tab reaches each enabled
   * control and each Reset to default in reading order, and a disabled
   * row's control is passed. Enter on a reset hands focus to its control
   * and, where the row then turns inherited, the reset goes.
   */
  async "settings-row"(page) {
    const rows = await controls(page, "li.kozmos-settings-row").all();
    assert(rows.length > 0, "the story draws a settings row");
    const named = [];
    for (const row of rows) {
      const read = await row.evaluate((li) => {
        const field = li.querySelector(
          '.kozmos-settings-row-control :is(input, button, [role="switch"])',
        );
        const text = (ids) =>
          (ids ?? "")
            .split(/\s+/)
            .filter(Boolean)
            .map((id) => document.getElementById(id)?.textContent ?? "")
            .join(" | ");
        return {
          name: text(field?.getAttribute("aria-labelledby")),
          label: li.querySelector("[data-slot=title] span")?.textContent,
          described: text(field?.getAttribute("aria-describedby")),
          state: li.querySelector(".kozmos-settings-row-state")?.textContent,
          disabled: field?.disabled ?? false,
          rowDisabled: li.hasAttribute("data-disabled"),
        };
      });
      assert.equal(
        read.name,
        read.label,
        `the control is named "${read.label}"`,
      );
      if (read.state)
        assert(
          read.described.includes(read.state),
          `"${read.label}" is described by its state, ${read.state} (${read.described})`,
        );
      assert.equal(
        read.disabled,
        read.rowDisabled,
        `"${read.label}"'s control is disabled exactly when its row is`,
      );
      named.push(read.label);
    }
    const stops = await controls(
      page,
      ".kozmos-settings-row :is(button:not([disabled]), input:not([disabled]))",
    ).all();
    await focusStart(page);
    for (const stop of stops) {
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(
        await stop.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${await stop.evaluate((el) => window.__kozmosVue.describe(el))} (focus is on ${await focused(page)})`,
      );
    }
    const resets = controls(page, "button[data-slot=reset]");
    let reset = 0;
    while ((await resets.count()) > reset) {
      const button = resets.nth(reset);
      // The row by its place, not through the reset, which may go.
      const at = await button.evaluate((el) =>
        [
          ...document.querySelectorAll(
            ".kozmos-story-surface li.kozmos-settings-row",
          ),
        ].indexOf(el.closest("li")),
      );
      const row = controls(page, "li.kozmos-settings-row").nth(at);
      const control = row.locator(
        '.kozmos-settings-row-control :is(input, button, [role="switch"])',
      );
      await button.focus();
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Enter on Reset to default hands focus to the row's control (focus is on ${await focused(page)})`,
      );
      if ((await row.getAttribute("data-state")) === "overridden") reset++;
      else
        assert.equal(
          await row.locator("button[data-slot=reset]").count(),
          0,
          "inherited again, the row offers no reset",
        );
      if (reset > 8) break;
    }
    return `${rows.length} row(s) named by their names and described by their states (${named.join(", ")}); Tab reached ${stops.length} stop(s) in order; each reset handed focus to its control`;
  },

  /**
   * ColorPicker: the invalid flag says the field's error; Tab reaches the
   * swatch, the hex field and the toggle in turn, the toggle drawing a
   * focus; a hex typed whole reaches the swatch; Enter on the toggle opens
   * the panel (aria-expanded), whose colour area moves its thumb by the
   * arrow keys (Shift by ten) and by a press, whose hue and opacity sliders
   * step by the arrow keys, whose format list shows RGB's and HEX's fields,
   * and whose presets choose and press their colour; Enter closes it. A
   * story that starts open is worked the same way.
   */
  async "color-picker"(page) {
    const field = controls(page, "input[type=text]:not([aria-label])").first();
    const swatch = controls(page, "input[type=color]").first();
    const toggle = controls(page, "button[aria-expanded]").first();
    const named = (label) => controls(page, `[aria-label="${label}"]`).first();
    const errorShown = (await controls(page, "[role=alert]").count()) > 0;
    assert.equal(
      (await field.getAttribute("aria-invalid")) === "true",
      errorShown,
      "the field is invalid exactly when it says an error",
    );
    await focusStart(page);
    // WebKit's Tab passes a native colour input, as it passes a link
    // (Link's, Breadcrumb's): there, and only there, Tab may go from the
    // page straight to the hex field. React's swatch is the same input.
    let swatchSkipped = false;
    if (ENGINE === "webkit") {
      await page.keyboard.press("Tab");
      await settle(page);
      swatchSkipped = await field.evaluate(
        (el) => el === document.activeElement,
      );
      if (!swatchSkipped) await focusStart(page);
    }
    for (const [stop, name] of [
      ...(swatchSkipped ? [] : [[swatch, "the swatch"]]),
      [field, "the hex field"],
      [toggle, "the toggle"],
    ]) {
      if (swatchSkipped && stop === field) continue;
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(
        await stop.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
    }
    const focusLook = await lookOf(toggle);
    await toggle.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(toggle)),
      "the toggle draws no focus: its look is the same focused and at rest",
    );
    await field.fill("#0F766E");
    await settle(page);
    assert.equal(
      (await swatch.inputValue()).toUpperCase(),
      "#0F766E",
      "a hex typed whole reaches the swatch",
    );
    const startedOpen = (await toggle.getAttribute("aria-expanded")) === "true";
    if (!startedOpen) {
      await toggle.focus();
      await page.keyboard.press("Enter");
      await settle(page);
    }
    assert.equal(
      await toggle.getAttribute("aria-expanded"),
      "true",
      "the panel is open",
    );
    const area = named("Choose saturation and lightness");
    const thumb = area.locator("span");
    const place = () =>
      thumb.evaluate((el) => `${el.style.left} ${el.style.top}`);
    let before = await place();
    await area.focus();
    await page.keyboard.press("ArrowLeft");
    await settle(page);
    assert.notEqual(await place(), before, "ArrowLeft moves the area's thumb");
    before = await place();
    await page.keyboard.press("Shift+ArrowUp");
    await settle(page);
    assert.notEqual(
      await place(),
      before,
      "Shift+ArrowUp moves the area's thumb",
    );
    await area.scrollIntoViewIfNeeded();
    const box = await area.boundingBox();
    before = await field.inputValue();
    await pressAt(page, box.x + box.width * 0.9, box.y + box.height * 0.2);
    await settle(page);
    assert.notEqual(
      await field.inputValue(),
      before,
      "a press on the area picks its colour",
    );
    for (const [label, key] of [
      ["Hue", "ArrowRight"],
      ["Opacity", "ArrowLeft"],
    ]) {
      const slider = named(label);
      const value = await slider.getAttribute("aria-valuenow");
      await slider.focus();
      await page.keyboard.press(key);
      await settle(page);
      assert.notEqual(
        await slider.getAttribute("aria-valuenow"),
        value,
        `${key} steps the ${label} slider`,
      );
    }
    const format = named("Color format");
    const choose = async (name) => {
      await format.focus();
      await page.keyboard.press("Enter");
      const option = page.getByRole("option", { name, exact: true });
      await option.focus();
      await page.keyboard.press("Enter");
      await option.waitFor({ state: "detached" });
      await settle(page);
    };
    await choose("RGB");
    assert.equal(await named("Red value").isVisible(), true, "RGB shows Red");
    await choose("HEX");
    assert.equal(
      (await named("Hex value").inputValue()).toUpperCase(),
      (await field.inputValue()).toUpperCase(),
      "HEX shows the field's value",
    );
    let pressed = "no presets";
    const presets = controls(page, "[role=group] button");
    if ((await presets.count()) > 0) {
      const preset = presets.nth(2);
      const color = (await preset.getAttribute("aria-label")).replace(
        "Use ",
        "",
      );
      await press(preset);
      await settle(page);
      assert.equal(await field.inputValue(), color, `${color} is chosen`);
      assert.equal(
        await preset.getAttribute("aria-pressed"),
        "true",
        `${color} is pressed`,
      );
      pressed = `${color} chosen and pressed`;
    }
    await toggle.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await toggle.getAttribute("aria-expanded"),
      "false",
      "Enter on the toggle closes the panel",
    );
    if (startedOpen) {
      await page.keyboard.press("Enter");
      await settle(page);
    }
    return `Tab to ${swatchSkipped ? "the field (WebKit passing the swatch)" : "the swatch, the field"} and the toggle, a focus; a hex typed reached the swatch; the panel ${startedOpen ? "open from the start" : "opened by Enter"}: the area moved by keys and a ${PHONE ? "tap" : "click"}, hue and opacity stepped, RGB and HEX shown, ${pressed}; Enter closed it`;
  },

  /**
   * ImageCropper: once its image has loaded, Tab reaches the frame, its one
   * stop, which draws a focus; the arrow keys move the image under it and
   * plus and minus zoom, each said in its live region; a drag moves it and
   * is said once let go; Zoom in grows it and moves the zoom Slider, whose
   * own keys zoom quietly; and the story's crop readout follows. Disabled,
   * the frame is no stop and its keys do nothing.
   */
  async "image-cropper"(page, scope = page.locator(".kozmos-story-surface")) {
    const frame = scope.locator("[role=application]").first();
    const image = frame.locator("img");
    await page.waitForFunction(
      (el) => el.complete && el.naturalWidth > 0 && el.style.width !== "",
      await image.elementHandle(),
    );
    await settle(page);
    const status = scope.locator("[role=status]").first();
    const drawnAt = () =>
      image.evaluate(
        (el) => `${el.style.left} ${el.style.top} ${el.style.width}`,
      );
    const readout = scope.locator("text=/of the image/");
    if ((await frame.getAttribute("aria-disabled")) === "true") {
      assert.equal(await frame.getAttribute("tabindex"), "-1", "no tab stop");
      const at = await drawnAt();
      await frame.focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("+");
      await settle(page);
      assert.equal(await drawnAt(), at, "its keys do nothing while disabled");
      assert.equal(
        await scope.locator("button[aria-label='Zoom in']").isDisabled(),
        true,
        "Zoom in is disabled",
      );
      return "disabled: no tab stop, its keys move nothing, Zoom in disabled";
    }
    await focusStart(page);
    await frame.evaluate((el) => {
      // Tab from just before the frame: its own stop, whatever the page holds.
      const before = document.createElement("button");
      before.dataset.kozmosStandIn = "";
      before.textContent = "Before the cropper";
      el.parentElement.insertBefore(before, el);
      before.focus();
    });
    await page.keyboard.press("Tab");
    await settle(page);
    await page.evaluate(() =>
      document.querySelector("[data-kozmos-stand-in]")?.remove(),
    );
    assert.equal(
      await frame.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the frame (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(frame);
    await frame.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(frame)),
      "the frame draws no focus: its look is the same focused and at rest",
    );
    await frame.focus();
    const readBefore = (await readout.count())
      ? await readout.textContent()
      : null;
    let at = await drawnAt();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowRight");
    await settle(page);
    assert.notEqual(await drawnAt(), at, "the arrow keys move the image");
    assert.match(await status.textContent(), /Frame/, "the move is said");
    at = await drawnAt();
    const moveSaid = await status.textContent();
    await page.keyboard.press("+");
    await settle(page);
    assert.notEqual(await drawnAt(), at, "plus zooms in");
    const zoomSaid = await status.textContent();
    assert(
      /zoom \d+%/.test(zoomSaid) && zoomSaid !== moveSaid,
      `the zoom is said (${zoomSaid})`,
    );
    await page.keyboard.press("-");
    await settle(page);
    await frame.scrollIntoViewIfNeeded();
    // A drag away from the image's edges, where it has room to move: the
    // image follows the pointer, so a drag right needs image beyond the
    // frame's left, and so on. Zoomed in first when it fills the frame.
    const room = () =>
      frame.evaluate((el) => {
        const view = el.getBoundingClientRect();
        const drawn = el.querySelector("img").getBoundingClientRect();
        const towards = (before, after) =>
          before > 1 ? 20 : after > 1 ? -20 : 0;
        return {
          x: towards(view.left - drawn.left, drawn.right - view.right),
          y: towards(view.top - drawn.top, drawn.bottom - view.bottom),
        };
      });
    let by = await room();
    if (!by.x && !by.y) {
      await page.keyboard.press("+");
      await settle(page);
      by = await room();
    }
    assert(by.x || by.y, "zoomed in, the image has room to move");
    at = await drawnAt();
    const box = await frame.boundingBox();
    const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    let dragged = "not dragged";
    if (!PHONE) {
      await page.mouse.move(middle.x, middle.y);
      await page.mouse.down();
      await page.mouse.move(middle.x + by.x, middle.y + by.y, { steps: 4 });
      await page.mouse.up();
      await settle(page);
      assert.notEqual(
        await drawnAt(),
        at,
        `a drag of ${by.x}, ${by.y}, away from the image's edges, moves it`,
      );
      dragged = `of ${by.x}, ${by.y} moved it`;
    } else if (CHROMIUM) {
      // A finger drawn across the frame, through Chromium's own touch input
      // (Playwright's touchscreen only taps): the frame takes no touch
      // scroll (touch-action: none), so its pointer events move it.
      const cdp = await page.context().newCDPSession(page);
      try {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [middle],
        });
        for (let step = 1; step <= 4; step++)
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: [
              {
                x: middle.x + (by.x / 4) * step,
                y: middle.y + (by.y / 4) * step,
              },
            ],
          });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } finally {
        await cdp.detach();
      }
      await settle(page);
      assert.notEqual(
        await drawnAt(),
        at,
        `a finger's drag of ${by.x}, ${by.y}, away from the image's edges, moves it`,
      );
      dragged = `by a finger, ${by.x}, ${by.y}, moved it`;
    } else
      skip(
        "a drag of the image",
        `Playwright has no touch drag in ${ENGINE} (its touchscreen only taps); Chromium's phone run drags it`,
      );
    let zoomed = "no zoom row";
    const zoomIn = scope.locator("button[aria-label='Zoom in']");
    if ((await zoomIn.count()) > 0) {
      const thumb = scope.locator("[role=slider]").first();
      const now = await thumb.getAttribute("aria-valuenow");
      await press(zoomIn);
      await settle(page);
      assert.notEqual(
        await thumb.getAttribute("aria-valuenow"),
        now,
        "Zoom in moves the zoom Slider",
      );
      const said = await status.textContent();
      await thumb.focus();
      await page.keyboard.press("ArrowRight");
      await settle(page);
      assert.equal(
        await status.textContent(),
        said,
        "the Slider's zoom is quiet in the live region",
      );
      zoomed = `Zoom in and the Slider zoomed (${await thumb.getAttribute("aria-valuetext")})`;
    }
    if (readBefore !== null)
      assert.notEqual(
        await readout.textContent(),
        readBefore,
        "the crop readout follows",
      );
    return `the image loaded; Tab to the frame, a focus; the arrow keys and plus and minus moved and zoomed it, said; a drag ${dragged}; ${zoomed}${readBefore !== null ? "; the readout followed" : ""}`;
  },

  /**
   * ImageCropper in a Dialog: Enter on the trigger opens it with the
   * cropper inside, worked as `image-cropper` works one; Escape closes it
   * and hands focus back to the trigger.
   */
  async "image-cropper-dialog"(page) {
    const trigger = controls(page, "button").first();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    const dialog = page.locator("[role=dialog]");
    assert.equal(await dialog.count(), 1, "Enter opens the dialog");
    const did = await INTERACTIONS["image-cropper"](page, dialog);
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await dialog.count(), 0, "Escape closes it");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `focus is back on the trigger (focus is on ${await focused(page)})`,
    );
    return `Enter opened the dialog; ${did}; Escape closed it, focus back on the trigger`;
  },

  /**
   * FileUpload: Tab reaches its control (the drop area, or Change on a
   * chosen image) and draws a focus; Enter opens the picker, and the files
   * chosen there are listed (or previewed), each with its remove button;
   * removing the last brings back what picks. An error says so on the
   * control (aria-invalid). Every file chosen is small and of the kind
   * asked for.
   */
  async "file-upload"(page) {
    const control = () =>
      controls(page, "button:not([aria-label^='Remove'])").first();
    const removes = controls(page, "button[aria-label^='Remove']");
    const invalid = await control().getAttribute("aria-invalid");
    const errorShown = (await controls(page, "[role=alert]").count()) > 0;
    assert.equal(
      invalid === "true",
      errorShown,
      "the control is invalid exactly when the field says an error",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await control().evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the control (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(control());
    await control().evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(control())),
      "the control draws no focus: its look is the same focused and at rest",
    );
    const image = await controls(page, "input[type=file]").getAttribute(
      "accept",
    );
    const file = /image/.test(image ?? "")
      ? {
          name: "plan.svg",
          mimeType: "image/svg+xml",
          buffer: Buffer.from(
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 4"><rect width="4" height="4"/></svg>',
          ),
        }
      : {
          name: "plan.pdf",
          mimeType: "application/pdf",
          buffer: Buffer.from("%PDF"),
        };
    const before = await removes.count();
    await control().focus();
    const [chooser] = await Promise.all([
      page.waitForEvent("filechooser"),
      page.keyboard.press("Enter"),
    ]);
    await chooser.setFiles(file);
    await settle(page);
    assert.equal(
      (await controls(page, `button[aria-label$=': ${file.name}']`).count()) >
        0,
      true,
      `${file.name} is shown with its remove button`,
    );
    const after = await removes.count();
    assert(after >= 1, "the file chosen can be removed");
    while ((await removes.count()) > 0) {
      await removes.first().click();
      await settle(page);
    }
    assert.equal(
      await controls(page, "ul[aria-label='Selected files']").count(),
      0,
      "with each removed, no file is listed",
    );
    assert.equal(await control().isVisible(), true, "what picks is back");
    return `Tab to the control, a focus of its own; Enter opened the picker, ${file.name} was shown (${before} remove button(s) before, ${after} after), and removing brought back what picks`;
  },

  /**
   * Filter chips and a removable one (Chip's Default): Tab reaches each
   * toggle in reading order and draws a focus; Enter presses it, which the
   * story answers by selecting it (aria-pressed true); a click presses
   * another; then the removable chip's remove, by Enter, takes the chip
   * away. A chip that ignores a key or a press fails.
   */
  async "chip-toggles"(page) {
    const toggles = await controls(page, "button[aria-pressed]").all();
    assert(toggles.length > 1, "the story draws toggle chips");
    await focusStart(page);
    for (const toggle of toggles) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await toggle.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      assert.equal(
        await toggle.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      const focusLook = await lookOf(toggle);
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(
        await toggle.getAttribute("aria-pressed"),
        "true",
        `Enter on ${name} selects it`,
      );
      await toggle.evaluate((el) => el.blur());
      await settle(page);
      assert(
        !same(focusLook, await lookOf(toggle)),
        `${name} draws a focus that differs from its rest`,
      );
      await toggle.focus();
    }
    await press(toggles[0]);
    await settle(page);
    assert.equal(
      await toggles[0].getAttribute("aria-pressed"),
      "true",
      "a click selects a chip",
    );
    const removes = controls(page, "button.kozmos-chip-remove");
    const count = await removes.count();
    assert(count > 0, "the story draws a removable chip");
    const chips = await controls(page, "[data-slot=chip]").count();
    await removes.first().focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await controls(page, "[data-slot=chip]").count(),
      chips - 1,
      "Enter on a chip's remove takes the chip away",
    );
    return `${toggles.length} toggle chips, Tab after Tab, each selected by Enter, one by a click; a remove by Enter took its chip away`;
  },

  /**
   * A MultiSelect: focus on its input opens the list (in the theme's
   * portal), focus staying in the input; ArrowDown moves the active row;
   * Enter toggles it, a chip coming or going, the list staying open;
   * Backspace in the empty input removes the last chip; Escape closes the
   * list; a chip's remove by Enter removes its chip, focus back in the
   * input. A field that ignores a key or a press fails.
   */
  async multiselect(page) {
    const field = controls(page, "input[role=combobox]").first();
    const list = page.locator("[role=listbox]");
    const chips = () => controls(page, "[data-slot=chip]").count();
    await focusStart(page);
    await field.focus();
    await settle(page);
    assert.equal(await list.count(), 1, "focus opens the list");
    assert.equal(
      await list.getAttribute("aria-multiselectable"),
      "true",
      "the list is multi-selectable",
    );
    const before = await chips();
    const activeBefore = await field.getAttribute("aria-activedescendant");
    assert(activeBefore, "the list makes an option active");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.notEqual(
      await field.getAttribute("aria-activedescendant"),
      activeBefore,
      "ArrowDown moves the active row",
    );
    const id = await field.getAttribute("aria-activedescendant");
    const wasChosen = await page
      .locator(`[id="${id}"]`)
      .getAttribute("aria-selected");
    await page.keyboard.press("Enter");
    await settle(page);
    const after = await chips();
    assert.equal(
      after,
      wasChosen === "true" ? before - 1 : before + 1,
      "Enter toggles the active option, a chip coming or going",
    );
    assert.equal(await list.count(), 1, "the list stays open after a choice");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes the list");
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      "focus stays in the input",
    );
    if (after > 0) {
      await page.keyboard.press("Backspace");
      await settle(page);
      assert.equal(
        await chips(),
        after - 1,
        "Backspace in the empty input removes the last chip",
      );
    }
    // A chip to remove by its button.
    if ((await chips()) === 0) {
      await page.keyboard.press("ArrowDown");
      await settle(page);
      await page.keyboard.press("Enter");
      await settle(page);
      await page.keyboard.press("Escape");
      await settle(page);
    }
    const left = await chips();
    assert(left > 0, "a choice draws a chip");
    await controls(page, "button.kozmos-chip-remove").first().focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await chips(), left - 1, "a chip's remove removes its chip");
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `the remove hands focus to the input (focus is on ${await focused(page)})`,
    );
    return "focus opened the list, ArrowDown moved its active row, Enter toggled it, Escape closed it; Backspace and a chip's remove each took a chip away, focus in the input";
  },

  /**
   * A ChipInput: typed text and Enter add an entry as a chip, the field
   * emptied; a comma adds another; Backspace in the empty field removes the
   * last; a chip's remove by Enter removes its chip, focus back in the
   * field.
   */
  async "chip-input"(page) {
    const field = controls(page, "input").first();
    const labels = () =>
      controls(page, "[data-slot=chip-label]").allTextContents();
    await focusStart(page);
    await field.focus();
    const before = await labels();
    await page.keyboard.type("tea");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.deepEqual(
      await labels(),
      [...before, "tea"],
      "Enter adds the typed text as a chip",
    );
    assert.equal(await field.inputValue(), "", "the field is emptied");
    await page.keyboard.type("cake,");
    await settle(page);
    assert.deepEqual(
      await labels(),
      [...before, "tea", "cake"],
      "a comma adds the text before it",
    );
    await page.keyboard.press("Backspace");
    await settle(page);
    assert.deepEqual(
      await labels(),
      [...before, "tea"],
      "Backspace in the empty field removes the last chip",
    );
    await controls(page, "button.kozmos-chip-remove").first().focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      (await labels()).length,
      before.length,
      "a chip's remove removes its chip",
    );
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `the remove hands focus to the field (focus is on ${await focused(page)})`,
    );
    return "Enter and a comma added entries, Backspace and a chip's remove took them away, focus in the field";
  },

  /** Typing into the search field, its value held in Vue. */
  async "search-typing"(page) {
    const field = controls(page, "input").first();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the search field (focus is on ${await focused(page)})`,
    );
    await page.keyboard.type("Gate 4");
    await settle(page);
    assert.equal(
      await field.inputValue(),
      "Gate 4",
      "the field holds what was typed",
    );
    await page.keyboard.press("Backspace");
    await settle(page);
    assert.equal(
      await field.inputValue(),
      "Gate ",
      "Backspace takes the last letter",
    );
    return "Tab to the field, typed and corrected, the value held by v-model";
  },

  /** Label's field: a click on the words moves focus into the field it names. */
  async "label-focuses-field"(page) {
    const label = controls(page, "label").first();
    const field = controls(page, "input").first();
    const id = await field.getAttribute("id");
    assert(id, "the field has an id for the label to name");
    assert.equal(
      await label.getAttribute("for"),
      id,
      "the label names its field (for = the field's id)",
    );
    await focusStart(page);
    await press(label);
    await settle(page);
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `a click on the label focuses its field (focus is on ${await focused(page)})`,
    );
    return "a click on the label moved focus into the field it names";
  },

  /**
   * WayfindingCard's close, black in the pale edge (decision 319), and its
   * swap, in Vue's state through @swap and v-model.
   */
  async "wayfinding-swap"(page) {
    const [origin, destination] = await values(page);
    assert(origin && destination, "the card shows an origin and a destination");
    await drawnAsAPlaces(
      page.getByRole("button", { name: "Close navigation" }),
    );
    const swap = page.getByRole("button", { name: /swap/i });
    await press(swap);
    await settle(page);
    assert.deepEqual(
      await values(page),
      [destination, origin],
      "the swap button swaps origin and destination",
    );
    await swap.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.deepEqual(
      await values(page),
      [origin, destination],
      "Enter on the swap button swaps them back",
    );
    const field = controls(page, "input").first();
    await field.fill("");
    await field.pressSequentially("Gate 42");
    await settle(page);
    assert.equal(
      await field.inputValue(),
      "Gate 42",
      "the origin field holds what was typed",
    );
    await press(swap);
    await settle(page);
    assert.deepEqual(
      await values(page),
      [destination, "Gate 42"],
      "what was typed is what the swap moves: Vue holds it (v-model:originValue)",
    );
    const last = controls(page, "input").nth(1);
    await last.fill("");
    await last.pressSequentially("Lounge");
    await press(swap);
    await settle(page);
    assert.deepEqual(
      await values(page),
      ["Lounge", destination],
      "and the other end is Vue's too (v-model:destinationValue)",
    );
    return "the close drawn as a place's; swapped by pointer and by Enter, and what was typed at either end swapped from Vue's state";
  },

  /**
   * A route's two points (RoutingInputGroup, SDK S6): Tab reaches each
   * field, then the swap, then the add; the swap turns them round by a press
   * and by Enter; what is typed is the product's; a stop is added between
   * them, which takes the swap away, and typed in. Each point's mark is level
   * with its field, before the stop and after (decision 320).
   */
  async "routing-points"(page) {
    const swap = page.getByRole("button", { name: "Swap route points" });
    const add = page.getByRole("button", { name: "Add route point" });
    const fields = controls(page, "input");
    const [origin, destination] = await values(page);
    await marksStandLevel(page);
    await tabThrough(page, [fields.nth(0), fields.nth(1), swap, add]);
    await press(swap);
    await settle(page);
    assert.deepEqual(
      await values(page),
      [destination, origin],
      "the swap turns the two points round",
    );
    await swap.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.deepEqual(
      await values(page),
      [origin, destination],
      "Enter on the swap turns them back",
    );
    await fields.nth(0).fill("");
    await fields.nth(0).pressSequentially("Lobby");
    await press(add);
    await settle(page);
    assert.deepEqual(
      await values(page),
      ["Lobby", "", destination],
      "a stop is added between what was typed and the destination",
    );
    assert.equal(await swap.count(), 0, "three points draw no swap");
    assert.equal(await marksStandLevel(page), 3, "three points, three marks");
    await fields.nth(1).pressSequentially("Coffee bar");
    await settle(page);
    assert.deepEqual(
      await values(page),
      ["Lobby", "Coffee bar", destination],
      "the stop holds what is typed in it",
    );
    return "the marks level with their fields, two and three; Tab to both fields, the swap and the add; swapped by a press and by Enter; typed; a stop added and typed in";
  },

  /**
   * A route between two places (RoutingInputGroup, decision 345): Tab reaches
   * each field, the swap and the add; the swap turns the two round; a place
   * is changed from its own field, by words and Enter; and a stop is added,
   * chosen by a press and taken out.
   */
  async "routing-places"(page) {
    const named = (name) => page.getByRole("button", { name });
    const add = named("Add a stop");
    const swap = named("Swap route points");
    const [from, to] = await routePlaces(page);
    await tabThrough(page, [named(from), named(to), swap, add]);
    await press(swap);
    await settle(page);
    assert.deepEqual(
      (await routePlaces(page)).map((name) => name.replace(/^\w+, /, "")),
      [to, from].map((name) => name.replace(/^\w+, /, "")),
      "the swap turns the two places round",
    );
    await press(named(/^To, /));
    await settle(page);
    const field = page.getByRole("combobox", { name: "To" });
    assert(
      await field.evaluate((input) => input === document.activeElement),
      "the field opens with the focus in it",
    );
    await field.pressSequentially("lect");
    await page.keyboard.press("Enter");
    await settle(page);
    const changed = named("To, Lecture theatre, Level 1");
    assert(
      await changed.evaluate((button) => button === document.activeElement),
      `the place found is chosen by Enter, and its field has the focus (it is on ${await focused(page)})`,
    );
    await press(add);
    await settle(page);
    await press(page.getByRole("option", { name: /Library/ }));
    await settle(page);
    assert.equal((await routePlaces(page))[1], "Stop, Library, Level 2");
    assert.equal(await swap.count(), 0, "three points draw no swap");
    await press(named("Remove Library"));
    await settle(page);
    assert.equal((await routePlaces(page)).length, 2, "the stop is taken out");
    return "Tab to both fields, the swap and the add; swapped; a place changed by words and Enter; a stop added by a press on a place, and taken out";
  },

  /**
   * A stop being looked for (RoutingInputGroup, decision 345): what is on the
   * way is offered under the points, the arrows go through it from the field
   * and round its ends, and Escape takes the stop away.
   */
  async "routing-search"(page) {
    const field = page.getByRole("combobox", { name: "Stop" });
    const options = page.getByRole("option");
    await tabThrough(page, [
      page.getByRole("button", { name: /^From/ }),
      field,
      page.getByRole("button", { name: "Cancel Stop" }),
      page.getByRole("button", { name: /^To/ }),
    ]);
    const active = async () => {
      const id = await field.getAttribute("aria-activedescendant");
      return id
        ? options.evaluateAll(
            (all, id) => all.findIndex((one) => one.id === id),
            id,
          )
        : null;
    };
    await field.focus();
    assert.equal(
      await active(),
      null,
      "nothing is picked before it is moved to",
    );
    const moves = [];
    for (const key of ["ArrowDown", "ArrowDown", "ArrowUp"]) {
      await page.keyboard.press(key);
      await settle(page);
      moves.push(await active());
    }
    assert.deepEqual(moves, [0, 1, 0], "the arrows go through the places");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(
      (await routePlaces(page)).length,
      2,
      "Escape takes the stop away",
    );
    assert(
      await page
        .getByRole("button", { name: "Add a stop" })
        .evaluate((button) => button === document.activeElement),
      `and the add has the focus again (it is on ${await focused(page)})`,
    );
    return "Tab to the ends, the search and its close; nothing picked, then the places by the arrows; Escape takes the stop away and gives the add the focus";
  },

  /**
   * A route with stops (RoutingInputGroup, decision 345): a handle dragged
   * moves its point where it is let go, the arrows on it move the point and
   * keep the focus, and a press gives Move up and Move down, which move it too.
   */
  async "routing-move"(page) {
    const handle = (place) =>
      page.getByRole("button", { name: `Move ${place}`, exact: true });
    const order = async () =>
      (await routePlaces(page)).map((name) => name.split(", ")[1]);
    const start = await order();
    assert.deepEqual(start, ["Door 6", "Coffee", "Library", "Dining Hall"]);
    const dragged = !PHONE || CHROMIUM;
    if (dragged) {
      await handle("Coffee").scrollIntoViewIfNeeded();
      const box = await handle("Coffee").boundingBox();
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      if (PHONE) await swipe(page, x, y, 0, 70, async () => true);
      else {
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x, y + 70, { steps: 8 });
        await page.mouse.up();
      }
      await settle(page);
      assert.deepEqual(
        await order(),
        ["Door 6", "Library", "Coffee", "Dining Hall"],
        "a drag moves the point where it is let go",
      );
      assert.equal(
        await page.getByRole("button", { name: "Move down" }).count(),
        0,
        "and is no press on its handle",
      );
      await handle("Coffee").focus();
      await page.keyboard.press("ArrowUp");
      await settle(page);
    }
    await handle("Coffee").focus();
    await page.keyboard.press("ArrowUp");
    await settle(page);
    assert.deepEqual(
      await order(),
      ["Coffee", "Door 6", "Library", "Dining Hall"],
      "ArrowUp moves the point up",
    );
    assert(
      await handle("Coffee").evaluate((one) => one === document.activeElement),
      `and keeps its focus (it is on ${await focused(page)})`,
    );
    assert.equal(
      await page.getByText("Coffee moved to 1 of 4").count(),
      1,
      "where it went is said",
    );
    await press(handle("Coffee"));
    await settle(page);
    await press(page.getByRole("button", { name: "Move down" }));
    await settle(page);
    assert.deepEqual(await order(), start, "Move down moves it down");
    return `${dragged ? `dragged by ${PHONE ? "a finger" : "the mouse"}, ` : ""}moved by ArrowUp with the focus kept and its place said, and by Move down`;
  },

  /**
   * A route with a stop (RoutingInputGroup, SDK S6): Tab reaches the stop's
   * remove between its field and the next, and Enter on it takes the stop
   * away, its field and its remove with it. Each point's mark is level with
   * its field, with the stop and without (decision 320).
   */
  async "routing-stop"(page) {
    const remove = page.getByRole("button", { name: /^Remove/ });
    const fields = controls(page, "input");
    const [origin, stop, destination] = await values(page);
    assert(stop, "the story draws a stop");
    await marksStandLevel(page);
    assert.equal(await remove.count(), 1, "the stop alone has a remove");
    await tabThrough(page, [
      fields.nth(0),
      fields.nth(1),
      remove,
      fields.nth(2),
    ]);
    if (PHONE) await press(remove);
    else {
      await remove.focus();
      await page.keyboard.press("Enter");
    }
    await settle(page);
    assert.deepEqual(
      await values(page),
      [origin, destination],
      "the stop is gone, and the ends are kept",
    );
    assert.equal(await remove.count(), 0, "and its remove with it");
    assert.equal(await marksStandLevel(page), 2, "two points, two marks");
    return `the marks level with their fields, with the stop and without; Tab over the stop's remove, and ${PHONE ? "a tap" : "Enter"} on it took the stop away`;
  },

  /**
   * A place searched for (RouteLocationField, SDK S6), its options in the
   * flow under it: Tab reaches the field and ArrowDown opens them, End is on
   * the last, the map, and Escape closes them; what is typed filters the
   * places and never the map; a press chooses one, which is drawn in the
   * search's place; its clear gives the empty search back, and the keyboard
   * alone chooses it again. A phone's keyboard then covers the foot of the
   * page (phoneKeyboard): the field and its first option stay in view above it.
   * Clear search comes with the first letter, on the label's line: the field
   * stays where it was, and a press on the clear reaches 44 (decision 321).
   */
  async "route-search"(page) {
    const field = controls(page, "input[role=combobox]");
    const options = controls(page, "[role=option]");
    const active = () =>
      field.evaluate(
        (el) =>
          document
            .getElementById(el.getAttribute("aria-activedescendant") ?? "")
            ?.textContent?.trim() ?? "nothing",
      );
    const map = "Select from the map";
    const clearSearch = page.getByRole("button", { name: "Clear search" });
    // From the top of its label's line: what is typed may scroll the page.
    const top = () =>
      field.evaluate(
        (el) =>
          el.getBoundingClientRect().top -
          el.labels[0].parentElement.getBoundingClientRect().top,
      );
    assert.equal(await clearSearch.count(), 0, "nothing typed, no clear");
    const before = await top();
    await tabThrough(page, [field]);
    await field.focus();
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await options.count(), 0, "Escape closes the options");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const all = await options.count();
    assert(all > 1, `ArrowDown opens the options (${all})`);
    await page.keyboard.press("End");
    await settle(page);
    assert.equal(await active(), map, "End is on the last option, the map");
    await page.keyboard.type("zzz");
    await settle(page);
    assert(
      (await options.allTextContents()).every(
        (words) => !words.includes("lobby"),
      ) && (await options.allTextContents()).includes(map),
      "what matches no place leaves the map, and no place",
    );
    assert.equal(await clearSearch.count(), 1, "what is typed has a clear");
    assert.equal(await top(), before, "the clear does not move the field");
    // Its target goes 12 over it, past the top of a phone's page.
    const target = await clearSearch.evaluate((el) => {
      const { describe, tapTargetsInView } = window.__kozmosVue;
      return tapTargetsInView([describe(el)])[0];
    });
    assert(
      target.width >= TAP_TARGET_PX && target.height >= TAP_TARGET_PX,
      `the clear takes a press over 44 (${target.width}×${target.height}, ${target.from})`,
    );
    await field.fill("");
    await page.keyboard.type("North");
    await settle(page);
    const place = options.filter({ hasText: "North terminal lobby" });
    if (PHONE) {
      const lift = await phoneKeyboard(page);
      await field.evaluate((el) => el.scrollIntoView({ block: "nearest" }));
      await settle(page);
      for (const [what, box] of [
        ["the field", await field.boundingBox()],
        ["the place", await place.boundingBox()],
      ])
        assert(
          box.y >= 0 && box.y + box.height <= lift.height,
          `${what} is in view over the keyboard (${box.y.toFixed(0)} to ${(box.y + box.height).toFixed(0)} of ${lift.height})`,
        );
      await press(place);
      await lift.down();
    } else await press(place);
    await settle(page);
    const clear = page.getByRole("button", { name: "Clear location" });
    assert.equal(await field.count(), 0, "the place takes the search's place");
    assert.match(
      await controls(page, "p").first().textContent(),
      /North terminal lobby/,
      "the place chosen is drawn",
    );
    await press(clear);
    await settle(page);
    assert.equal(await field.inputValue(), "", "its clear empties the search");
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Home");
    await settle(page);
    const first = await active();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await field.count(),
      0,
      `Enter chooses the first option (${first})`,
    );
    return `the field still under its clear, which takes ${target.width}×${target.height}; Tab to the field, ${all} options opened by ArrowDown, End on the map, filtered by what was typed, a place chosen by a press${PHONE ? " over the phone's keyboard" : ""}, cleared, and the first chosen by Enter`;
  },

  /**
   * A search the host answers (RouteLocationField HostFiltered, SDK S6): a
   * place whose words hold nothing of the query is offered as the host found
   * it, and chosen by a press.
   */
  async "route-search-host"(page) {
    const field = controls(page, "input[role=combobox]");
    const options = controls(page, "[role=option]");
    assert.equal(await field.inputValue(), "lift", "the story searches: lift");
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const found = options.filter({ hasText: "Elevator" });
    assert.equal(await found.count(), 1, "the host's place is offered");
    await press(found);
    await settle(page);
    assert.match(
      await controls(page, "p").first().textContent(),
      /Elevator/,
      "the place chosen is drawn",
    );
    return "Elevator offered for lift, as the host found it, and chosen";
  },

  /**
   * A search with no place to offer (RouteLocationField Loading, Empty and
   * Error, SDK S6): Tab reaches its clear, then the field; the map is the
   * only option, whatever the search's state, and Enter on it closes the
   * options.
   */
  async "route-search-waiting"(page) {
    const field = controls(page, "input[role=combobox]");
    const options = controls(page, "[role=option]");
    const clear = page.getByRole("button", { name: "Clear search" });
    await tabThrough(page, [clear, field]);
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.deepEqual(
      (await options.allTextContents()).map((words) => words.trim()),
      ["Select from the map"],
      "the map is the only option",
    );
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await options.count(), 0, "Enter on it closes the options");
    return "Tab to the clear and the field, the map its one option, chosen by Enter";
  },

  /**
   * A route with stops set up (RouteSetupPanel, decision 345): while a stop
   * is being looked for the panel says so and has nothing to go on with; once
   * it is chosen, Show route is there again.
   */
  async "route-stops"(page) {
    const title = controls(page, "h2");
    const go = page.getByRole("button", { name: "Show route" });
    assert.equal(await title.textContent(), "Directions");
    assert(await go.isEnabled(), "two places can be gone on with");
    await press(page.getByRole("button", { name: "Add a stop" }));
    await settle(page);
    assert.equal(await title.textContent(), "Add a stop", "the title says so");
    assert.equal(await go.count(), 0, "a search is not gone on with");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await title.textContent(), "Directions", "the stop is chosen");
    assert(await go.isEnabled(), "the route is, with its stop");
    assert.equal((await routePlaces(page)).length, 3, "three points are drawn");
    return "the title and Show route follow the stop being added";
  },

  /**
   * A route set up (RouteSetupPanel, SDK S6): Tab reaches Close, each
   * place's clear and Continue; clearing a place turns Continue off, and
   * finding one again turns it on.
   */
  async "route-setup"(page) {
    const close = page.getByRole("button", { name: "Close route setup" });
    const clear = page.getByRole("button", { name: "Clear origin" });
    const other = page.getByRole("button", { name: "Clear destination" });
    const go = page.getByRole("button", { name: "Continue" });
    const field = controls(page, "input[role=combobox]");
    await tabThrough(page, [close, clear, other, go]);
    await press(clear);
    await settle(page);
    assert.equal(await go.isDisabled(), true, "no origin: Continue is off");
    await field.focus();
    await page.keyboard.type("Gall");
    await settle(page);
    await press(controls(page, "[role=option]").filter({ hasText: "Gallery" }));
    await settle(page);
    assert.equal(await go.isDisabled(), false, "an origin found: it is on");
    const before = await clicks(page);
    await press(go);
    await settle(page);
    assert.equal((await clicks(page)) - before, 1, "Continue is pressed once");
    return "Tab to Close, both clears and Continue; the origin cleared, Continue off; found again, on and pressed";
  },

  /**
   * One button to press among some that are not available (a route being
   * worked out, whose Cancel alone is left; SDK S6): Tab reaches it alone,
   * it is pressed, and no other takes a press.
   */
  async "one-button-available"(page) {
    const buttons = await controls(page, "button").all();
    const open = [];
    const shut = [];
    for (const button of buttons)
      ((await button.isDisabled()) ? shut : open).push(button);
    assert.equal(open.length, 1, "one button is available");
    assert(shut.length > 0, "another is not");
    await tabThrough(page, open);
    const name = await pressButton(page, open[0], { tabbed: true });
    await open[0].focus();
    await page.keyboard.press("Tab");
    await settle(page);
    for (const button of shut) {
      assert.equal(
        await button.evaluate((el) => el === document.activeElement),
        false,
        "Tab passes over an unavailable button",
      );
      await button.scrollIntoViewIfNeeded();
      const box = await button.boundingBox();
      const before = await clicks(page);
      await pressAt(page, box.x + box.width / 2, box.y + box.height / 2);
      await settle(page);
      const landed = await page.evaluate(
        (from) => window.__kozmosVue.clicks.slice(from),
        before,
      );
      assert(
        !landed.some((target) => target.includes("button.")),
        `a press on an unavailable button reaches it (${landed.join("; ")})`,
      );
    }
    return `${name} alone reached and pressed, ${shut.length} unavailable`;
  },

  /**
   * The ways to a place (RoutePreviewPanel, SDK S6): Tab reaches each
   * option, Back and Continue, each pressed. Back is black in the pale edge
   * (decision 319). The options are the browser's
   * own scroller: with focus in it the arrow that reads forward moves to
   * the last option and the other back to the first, and a scroll that stops
   * between two rests on one of them, where it snaps, left to right and
   * right to left; so does a finger's swipe.
   */
  async "route-preview"(page) {
    const list = controls(page, "ul");
    const options = await controls(page, "ul button").all();
    const back = page.getByRole("button", { name: "Back" });
    const go = page.getByRole("button", { name: "Continue" });
    assert(options.length > 1, "the story draws more than one option");
    await drawnAsAPlaces(back);
    await focusStart(page);
    let stops = 0;
    for (const button of [...options, back, go]) {
      await page.keyboard.press("Tab");
      await settle(page);
      stops += await pastRouteScroller(page, button);
      // An option that showed in part is whole in view once Tab is on it
      // (GAP-587), so a finger reaches its middle on an iPhone too.
      await listRests(list, () => {});
      const past = await button.evaluate((el) => {
        const item = el.closest("li")?.getBoundingClientRect();
        const box = el.closest("ul")?.getBoundingClientRect();
        return item
          ? Math.max(0, box.left - item.left, item.right - box.right)
          : 0;
      });
      assert(
        past <= 1.5,
        `Tab brings ${await button.textContent()} whole into view (${past} past the edge)`,
      );
      await pressButton(page, button, { tabbed: true });
      await button.focus();
    }
    assert.equal(
      stops,
      ENGINE === "firefox" ? 1 : 0,
      "the scroller is a stop of its own in Firefox alone, once",
    );
    const did = [];
    // Two share the row in a panel under 381 wide, whole (GAP-653): only a
    // wider phone has anything to scroll.
    if (!(await carouselRest(list)).room) {
      for (const button of options) {
        const [own, room] = [
          await button.boundingBox(),
          await list.boundingBox(),
        ];
        assert(
          own.x >= room.x - 1 && own.x + own.width <= room.x + room.width + 1,
          `${await button.textContent()} is whole in a narrow panel`,
        );
      }
      assert.equal(options.length, 2, "only two options share the row");
      did.push("nothing at this width, where both are whole");
      await page.setViewportSize({ ...page.viewportSize(), width: 430 });
      await settle(page);
    }
    for (const dir of ["ltr", "rtl"]) {
      // Turned round, they start again from their new start, in WebKit too,
      // which snapped them to their far end (GAP-587).
      await listRests(list, () =>
        list.evaluate((el, dir) => {
          el.scrollLeft = 0;
          el.closest("[data-kozmos-root]").setAttribute("dir", dir);
        }, dir),
      );
      const at = () => carouselRest(list);
      const start = await at();
      assert(start.room > 0, "the options are wider than the panel");
      assert.equal(
        start.snapped,
        0,
        `${dir}: it starts on the first option (${JSON.stringify(start)})`,
      );
      const [on, off] =
        dir === "rtl"
          ? ["ArrowLeft", "ArrowRight"]
          : ["ArrowRight", "ArrowLeft"];
      await options[0].focus();
      for (const [key, end] of [
        [on, "end"],
        [off, "start"],
      ]) {
        await listRests(list, () => page.keyboard.press(key), {
          moves: true,
        });
        const now = await at();
        assert.equal(
          now.place,
          end,
          `${dir}: ${key} takes it to its ${end} (${JSON.stringify(now)})`,
        );
      }
      did.push(`${on} and ${off} ${dir}`);
      for (const [share, end] of [
        [0.7, "end"],
        [0.3, "start"],
      ]) {
        await listRests(list, () =>
          list.evaluate((el, share) => {
            const way = getComputedStyle(el).direction === "rtl" ? -1 : 1;
            el.scrollLeft = way * share * (el.scrollWidth - el.clientWidth);
          }, share),
        );
        const now = await at();
        assert.equal(
          now.place,
          end,
          `${dir}: stopped at ${share} of its way, it rests at its ${end} (${JSON.stringify(now)})`,
        );
      }
      if (!PHONE) continue;
      if (!CHROMIUM) {
        skip(
          "a finger's swipe over the options",
          "Playwright has no touch swipe in WebKit",
        );
        continue;
      }
      await list.evaluate((el) => {
        document.activeElement?.blur();
        el.scrollLeft = 0;
      });
      await settle(page);
      const box = await list.boundingBox();
      const way = await swipe(
        page,
        box.x + box.width / 2,
        box.y + 40,
        dir === "rtl" ? 140 : -140,
        0,
        async () => (await at()).place !== "start",
      );
      assert(way, `${dir}: a finger's swipe moves the options`);
      await listRests(list);
      assert.equal(
        (await at()).place,
        "end",
        `${dir}: and they rest on the last (${JSON.stringify(await at())})`,
      );
      did.push(`${way} ${dir}`);
    }
    return `${options.length} options, Back and Continue, Tab after Tab, each pressed; the options moved by ${did.join(", ")}`;
  },

  /**
   * A virtualized Grid (GAP-172): it draws fewer items than it holds, from
   * the first; Tab reaches its scroller, End scrolls it to the bottom, and
   * the rows drawn follow, the last item among them and the first gone,
   * still in reading order.
   */
  async "virtual-grid"(page) {
    const scroller = controls(page, "[data-virtual-scroller]");
    const items = controls(page, "[role=listitem]");
    const places = () =>
      items.evaluateAll((all) =>
        all.map((item) => Number(item.getAttribute("aria-posinset"))),
      );
    const size = Number(await items.first().getAttribute("aria-setsize"));
    const first = await places();
    assert.equal(first[0], 1, "it draws from the first item");
    assert(
      first.length < size,
      `it draws fewer items than it holds (${first.length} of ${size})`,
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await scroller.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the scroller (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("End");
    // Keyboard scrolling is smooth: wait for it to reach the bottom, or 5 s.
    await scroller.evaluate(
      (el) =>
        new Promise((resolve) => {
          const deadline = performance.now() + 5000;
          const check = () =>
            el.scrollTop + el.clientHeight >= el.scrollHeight - 1 ||
            performance.now() > deadline
              ? resolve()
              : requestAnimationFrame(check);
          check();
        }),
    );
    await settle(page);
    const last = await places();
    assert.equal(last.at(-1), size, "End draws the last item");
    assert(!last.includes(1), "the first row is no longer drawn");
    assert.deepEqual(
      last,
      [...last].sort((a, b) => a - b),
      "the items drawn are in reading order",
    );
    return `Tab to the scroller; End scrolls it, and the rows drawn follow to item ${size}`;
  },

  /**
   * Notice's disclosure (KozmosNotice): Tab reaches More, Enter and Space
   * each open or close the detail, as a click does, and the detail's
   * `hidden` follows `aria-expanded` every time.
   */
  async "notice-disclosure"(page) {
    const more = controls(page, "button[aria-expanded]");
    assert.equal(await more.count(), 1, "the notice offers one disclosure");
    const id = await more.getAttribute("aria-controls");
    assert(id, "More names the detail it controls");
    const state = async () => ({
      expanded: (await more.getAttribute("aria-expanded")) === "true",
      shown: await page.evaluate(
        (detail) => !document.getElementById(detail)?.hidden,
        id,
      ),
    });
    const start = await state();
    assert.equal(start.shown, start.expanded, "the detail shows as More says");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await more.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches More (focus is on ${await focused(page)})`,
    );
    let expected = start.expanded;
    const steps = [
      ["Enter", () => page.keyboard.press("Enter")],
      ["Space", () => page.keyboard.press("Space")],
      ["a click", () => press(more)],
      ["a second click", () => press(more)],
    ];
    for (const [how, act] of steps) {
      await act();
      await settle(page);
      expected = !expected;
      assert.deepEqual(
        await state(),
        { expanded: expected, shown: expected },
        `${how} on More ${expected ? "opens" : "closes"} the detail`,
      );
    }
    return "Tab to More; Enter, Space and two clicks each open or close the detail, hidden as aria-expanded says";
  },

  /**
   * Notice's close (KozmosNotice with @dismiss, decision 243): one close at
   * the end of the first row, after More; Tab reaches More and then it, and
   * as a button it draws focus and hover and fires one click for Enter,
   * Space and a press. Its × draws in the notice's own text colour (the
   * tone's), and its 44 target reaches no further inward than More's edge.
   */
  async "notice-dismiss"(page) {
    const close = controls(page, "button.kozmos-notice-dismiss");
    assert.equal(await close.count(), 1, "the notice draws one close");
    const more = controls(page, "button[aria-expanded]");
    assert.equal(await more.count(), 1, "the notice offers one disclosure");
    const label = await close.getAttribute("aria-label");
    assert(label, "the close is named");
    const read = await close.evaluate((el) => {
      const notice = el.closest("[data-tone]");
      const row = el.parentElement;
      const after = getComputedStyle(el, "::after");
      const svg = el.querySelector("svg");
      const box = el.getBoundingClientRect();
      const moreBox = row
        .querySelector("button[aria-expanded]")
        .getBoundingClientRect();
      const rtl = getComputedStyle(row).direction === "rtl";
      return {
        last: row.lastElementChild === el,
        first: row === notice.firstElementChild,
        colour: getComputedStyle(svg).color,
        tone: getComputedStyle(notice).color,
        width: after.width,
        height: after.height,
        // How far the target's inner edge sits from More's: never inside it.
        // The target is set toward the notice's end (More's box reaches 4
        // past its chevron), so its inner edge is read from its own inset.
        clear: rtl
          ? moreBox.left - (box.right - parseFloat(after.right))
          : box.left + parseFloat(after.left) - moreBox.right,
      };
    });
    assert(read.first && read.last, "the close ends the notice's first row");
    assert.equal(
      read.colour,
      read.tone,
      "the close draws in the notice's text colour",
    );
    assert.deepEqual(
      [read.width, read.height],
      ["44px", "44px"],
      "the close's target is 44 square",
    );
    assert(
      read.clear >= -0.5,
      `the close's target stays off More (it reaches ${-read.clear}px into it)`,
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await more.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches More first (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Tab");
    await settle(page);
    const name = await pressButton(page, close, { tabbed: true });
    return `Tab to More, then the close; ${name}, named "${label}", in the tone's colour with a 44 target clear of More, draws focus and hover and fires one click for Enter, Space and a press`;
  },

  /**
   * An accordion's triggers (KozmosAccordion): Tab reaches the first;
   * Enter opens its section, its region shown and measured
   * (`--radix-collapsible-content-height` set, as React's keyframes read
   * it), and Space closes it; ArrowDown, End and Home move focus along
   * the triggers that can be pressed, past a disabled or loading one; a
   * click opens another. A story whose sections close only by opening
   * another is `accordion-boxed`'s.
   */
  async accordion(page) {
    const triggers = controls(page, "button[aria-expanded]");
    const count = await triggers.count();
    assert(count > 1, "the story draws its triggers");
    const usable = await triggers.evaluateAll((all) =>
      all.map((el, index) => (el.disabled ? -1 : index)).filter((i) => i >= 0),
    );
    assert(usable.length > 1, "two triggers or more can be pressed");
    const at = () =>
      triggers.evaluateAll((all) => all.indexOf(document.activeElement));
    const expanded = (index) =>
      triggers
        .nth(index)
        .evaluate((el) => el.getAttribute("aria-expanded") === "true");
    const region = (index) =>
      triggers.nth(index).evaluate((el) => {
        const content = document.getElementById(
          el.getAttribute("aria-controls"),
        );
        return {
          hidden: !content || content.hidden,
          height: content?.getBoundingClientRect().height ?? 0,
          measured:
            content?.style.getPropertyValue(
              "--radix-collapsible-content-height",
            ) ?? "",
        };
      });
    const first = usable[0];
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await at(),
      first,
      `Tab reaches the first trigger (focus is on ${await focused(page)})`,
    );
    if (await expanded(first)) {
      await page.keyboard.press("Enter");
      await settle(page);
    }
    assert.equal(await expanded(first), false, "the first section is closed");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await expanded(first), true, "Enter opens the section");
    const open = await region(first);
    assert.equal(open.hidden, false, "the open section's region is shown");
    assert(open.height > 0, "the open section's region has its height");
    assert.match(
      open.measured,
      /^\d+(\.\d+)?px$/,
      "the region is measured for React's keyframes",
    );
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await expanded(first), false, "Space closes the section");
    assert.equal((await region(first)).hidden, true, "its region is hidden");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(
      await at(),
      usable[1],
      `ArrowDown moves to the next trigger that can be pressed (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("End");
    await settle(page);
    assert.equal(await at(), usable.at(-1), "End moves to the last");
    await page.keyboard.press("Home");
    await settle(page);
    assert.equal(await at(), first, "Home moves to the first");
    await press(triggers.nth(usable[1]));
    await settle(page);
    assert.equal(await expanded(usable[1]), true, "a click opens a section");
    return `Tab to the first of ${count} triggers; Enter opened it, measured, Space closed it; ArrowDown, End and Home moved over the ${usable.length} that can be pressed; a click opened another`;
  },

  /**
   * The boxed story's building flow (React's GAP-209 check): Tab from the
   * open section's trigger reaches its field and Continue; Enter on
   * Continue opens the next section, closes this one, and puts focus on
   * the next section's trigger.
   */
  async "accordion-boxed"(page) {
    const triggers = controls(page, "button[aria-expanded]");
    const expanded = () =>
      triggers.evaluateAll((all) =>
        all.map((el) => el.getAttribute("aria-expanded") === "true"),
      );
    assert.deepEqual(
      (await expanded()).slice(0, 2),
      [true, false],
      "the first section is open",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await triggers.first().evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the first trigger (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await settle(page);
    const onContinue = await page.evaluate(
      () => document.activeElement?.textContent?.trim() === "Continue",
    );
    assert(
      onContinue,
      `Tab reaches Continue (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.deepEqual(
      (await expanded()).slice(0, 2),
      [false, true],
      "Continue opens the next section and closes this one",
    );
    assert.equal(
      await triggers.nth(1).evaluate((el) => el === document.activeElement),
      true,
      `focus goes to the next section's trigger (focus is on ${await focused(page)})`,
    );
    return "Tab to the trigger, its field and Continue; Enter opened the next section, closed this one and took focus to its trigger";
  },

  /**
   * Tabs (KozmosTabs): Tab lands on the chosen tab; the arrows move focus
   * along the list in its writing direction and choose as they go
   * (automatic activation), the chosen tab's panel shown and the others
   * hidden; End and Home go to the last and the first; a click chooses
   * another; Tab from a tab leaves the list for its panel.
   */
  async tabs(page) {
    const tabs = controls(page, "[role=tab]");
    const count = await tabs.count();
    assert(count > 1, "the story draws its tabs");
    const at = () =>
      tabs.evaluateAll((all) => all.indexOf(document.activeElement));
    const chosenAt = () =>
      tabs.evaluateAll((all) =>
        all.findIndex((el) => el.getAttribute("aria-selected") === "true"),
      );
    const panelShown = (index) =>
      tabs.nth(index).evaluate((el) => {
        const panel = document.getElementById(el.getAttribute("aria-controls"));
        return !!panel && !panel.hidden;
      });
    const rtl = await tabs
      .first()
      .evaluate((el) => getComputedStyle(el).direction === "rtl");
    const next = rtl ? "ArrowLeft" : "ArrowRight";
    const back = rtl ? "ArrowRight" : "ArrowLeft";
    const chosen = await chosenAt();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await at(),
      chosen,
      `Tab lands on the chosen tab (focus is on ${await focused(page)})`,
    );
    assert.equal(await panelShown(chosen), true, "its panel is shown");
    await page.keyboard.press(next);
    await settle(page);
    const after = (chosen + 1) % count;
    assert.equal(await at(), after, `${next} moves focus to the next tab`);
    assert.equal(await chosenAt(), after, `${next} chooses it`);
    assert.equal(await panelShown(after), true, "its panel is shown");
    assert.equal(await panelShown(chosen), false, "the last one's is hidden");
    await page.keyboard.press(back);
    await settle(page);
    assert.equal(await chosenAt(), chosen, `${back} chooses the one before`);
    await page.keyboard.press("End");
    await settle(page);
    assert.equal(await chosenAt(), count - 1, "End chooses the last tab");
    await page.keyboard.press("Home");
    await settle(page);
    assert.equal(await chosenAt(), 0, "Home chooses the first tab");
    await press(tabs.nth(count - 1));
    await settle(page);
    assert.equal(await chosenAt(), count - 1, "a click chooses a tab");
    await page.keyboard.press("Tab");
    await settle(page);
    const inPanel = await page.evaluate(
      () => !!document.activeElement?.closest("[role=tabpanel]"),
    );
    assert(
      inPanel,
      `Tab leaves the list for the panel (focus is on ${await focused(page)})`,
    );
    return `Tab to the chosen of ${count} tabs; ${next} and ${back} moved and chose, End and Home too, each panel shown alone; a click chose; Tab left for the panel`;
  },

  /**
   * Tabs wider than their column (GAP-254, decision 182; the 12 Nov
   * ruling): the list scrolls inside its own track, not the page; the
   * chosen tab is in view as it draws, and End brings the last tab into
   * view by scrolling the track, the page left where it was.
   */
  async "tabs-scroll"(page) {
    const list = controls(page, "[role=tablist]").first();
    const tabs = controls(page, "[role=tab]");
    const inView = (index) =>
      tabs.nth(index).evaluate((tab) => {
        const track = tab.closest("[role=tablist]").getBoundingClientRect();
        const box = tab.getBoundingClientRect();
        return box.left >= track.left - 1 && box.right <= track.right + 1;
      });
    assert.equal(
      await list.evaluate((el) => el.hasAttribute("data-scrollable")),
      true,
      "the list is marked scrollable",
    );
    assert.equal(
      await list.evaluate((el) => el.scrollWidth > el.clientWidth),
      true,
      "the list is wider than its track",
    );
    const chosen = await tabs.evaluateAll((all) =>
      all.findIndex((el) => el.getAttribute("aria-selected") === "true"),
    );
    assert.equal(await inView(chosen), true, "the chosen tab is in view");
    const page0 = await page.evaluate(() => [scrollX, scrollY]);
    const count = await tabs.count();
    await tabs.nth(chosen).focus();
    await page.keyboard.press("End");
    await settle(page);
    await page.waitForTimeout(400);
    assert.equal(await inView(count - 1), true, "End brings the last tab in");
    assert.deepEqual(
      await page.evaluate(() => [scrollX, scrollY]),
      page0,
      "the page does not scroll",
    );
    await page.keyboard.press("Home");
    await settle(page);
    await page.waitForTimeout(400);
    assert.equal(await inView(0), true, "Home brings the first tab in");
    return `the list scrolls in its track: the chosen tab in view, End and Home brought the last and the first in, the page still`;
  },

  /**
   * A stepper and its buttons (KozmosStepper's interactive stories): the
   * first step is current and the back button disabled, so Tab reaches
   * Next first; Enter on Next moves the current step on (the dots' group
   * says the new position), and the back button, now enabled, a click
   * moves it back.
   */
  async "stepper-buttons"(page) {
    const buttons = controls(page, "button");
    // The current step, by its words: the numbered step's label, or the
    // dot's name, and the dots' group's position.
    const current = () =>
      page.evaluate(() => {
        const surface = document.querySelector(".kozmos-story-surface");
        const marked = [...surface.querySelectorAll('[aria-current="step"]')];
        return {
          count: marked.length,
          step: marked[0]?.textContent ?? null,
          name:
            surface.querySelector("[role=group]")?.getAttribute("aria-label") ??
            null,
        };
      });
    const start = await current();
    assert.equal(start.count, 1, "one step is current");
    const back = buttons.first();
    const next = buttons.last();
    assert.equal(await back.isDisabled(), true, "the back button is disabled");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await next.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches Next (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await settle(page);
    const moved = await current();
    assert.equal(moved.count, 1, "one step is current");
    assert.notEqual(moved.step, start.step, "Enter on Next moves the step on");
    if (start.name !== null)
      assert.notEqual(moved.name, start.name, "the dots say the new position");
    assert.equal(await back.isDisabled(), false, "the back button is enabled");
    await press(back);
    await settle(page);
    assert.equal(
      (await current()).step,
      start.step,
      "a click on it moves back",
    );
    return `Tab to Next; Enter moved the step on${start.name !== null ? ", its position said" : ""}; a click on the back button moved it back`;
  },

  /**
   * Map Persona Visibility's rows: each row's checkbox, by the pointer and
   * by Space, ticks and unticks it, and the row's tint (data-selected)
   * follows, held in the story's Vue state.
   */
  async "persona-visibility"(page) {
    const boxes = await controls(page, "[role=checkbox]").all();
    assert.equal(boxes.length, 3, "the list draws three checkboxes");
    const look = (box) =>
      box.evaluate((el) => ({
        checked: el.getAttribute("aria-checked") === "true",
        tinted: el.closest("li")?.hasAttribute("data-selected") ?? null,
      }));
    for (const box of boxes) {
      const before = await look(box);
      assert.equal(before.tinted, before.checked, "a ticked row is tinted");
      await press(box);
      await settle(page);
      assert.deepEqual(
        await look(box),
        { checked: !before.checked, tinted: !before.checked },
        "a click ticks or unticks the row, and its tint follows",
      );
      await box.focus();
      await page.keyboard.press("Space");
      await settle(page);
      assert.deepEqual(
        await look(box),
        before,
        "Space puts it back, and its tint follows",
      );
    }
    return "three rows ticked and unticked by a click and by Space, each row's tint following";
  },

  /** A MetaStrip is a stop for Tab, so its facts can be scrolled to. */
  async "meta-strip-focus"(page) {
    const strip = controls(page, "dl[data-slot=meta-strip]");
    assert.equal(await strip.count(), 1, "the story draws one strip");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await strip.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the strip (focus is on ${await focused(page)})`,
    );
    return "Tab to the strip";
  },

  /**
   * A MetaStrip wider than its column: Tab reaches it, and its keys scroll
   * it (End to its end, Home back, ArrowRight a step), as React's do.
   */
  async "meta-strip-scroll"(page) {
    const strip = controls(page, "dl[data-slot=meta-strip]");
    await INTERACTIONS["meta-strip-focus"](page);
    const at = () => strip.evaluate((el) => Math.abs(el.scrollLeft));
    assert(
      await strip.evaluate((el) => el.scrollWidth > el.clientWidth),
      "the strip is wider than its column",
    );
    assert.equal(await at(), 0, "the strip starts at its start");
    await page.keyboard.press("End");
    await settle(page);
    assert((await at()) > 0, "End scrolls the strip to its end");
    await page.keyboard.press("Home");
    await settle(page);
    assert.equal(await at(), 0, "Home scrolls it back to its start");
    await page.keyboard.press("ArrowRight");
    await settle(page);
    assert((await at()) > 0, "ArrowRight scrolls it a step");
    return "Tab to the strip; End, Home and ArrowRight scroll it";
  },

  /**
   * A Table: Tab reaches the box it scrolls in sideways, a stop of its own
   * that holds the table, as React's.
   */
  async "table-scroller"(page) {
    const scroller = controls(page, "div[tabindex='0']:has(> table)");
    assert.equal(await scroller.count(), 1, "the story draws one table");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await scroller.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the table's scroller (focus is on ${await focused(page)})`,
    );
    return "Tab to the table's scroller";
  },

  /**
   * A selectable Table (GAP-171): after the scroller, Tab reaches the
   * header's box, mixed while some rows are selected; Space checks it and
   * every row, and the status says so; Tab reaches the first row's box,
   * Space clears its row and the header's box is mixed again; a click on a
   * row's box selects it.
   */
  async "table-selection"(page) {
    const all = controls(page, "[role=checkbox][aria-label='Select all rows']");
    const status = controls(page, "[role=status]");
    const rows = controls(page, "tbody [role=checkbox]");
    const state = (box) => box.getAttribute("aria-checked");
    await INTERACTIONS["table-scroller"](page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await all.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the header's box (focus is on ${await focused(page)})`,
    );
    assert.equal(await state(all), "mixed", "some rows selected: mixed");
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await state(all), "true", "Space selects every row");
    assert.equal(
      await status.textContent(),
      "3 rows selected",
      "the status says so",
    );
    await page.keyboard.press("Tab");
    await settle(page);
    const first = rows.first();
    assert.equal(
      await first.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the first row's box (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await state(first), "false", "Space clears its row");
    assert.equal(await state(all), "mixed", "the header's box is mixed again");
    await first.click();
    await settle(page);
    assert.equal(await state(first), "true", "a click selects the row");
    assert.equal(
      await controls(page, "tr[data-state=selected]").count(),
      3,
      "every row is drawn selected",
    );
    return "Tab to the header's box, Space selected all, Tab to a row's box, Space cleared it, a click selected it again";
  },

  /**
   * A sortable header (GAP-037): Tab reaches its button past the scroller;
   * Enter and a click each turn the order, said in `aria-sort` and drawn in
   * the rows.
   */
  async "table-sort"(page) {
    const head = controls(page, "th[aria-sort]");
    const button = head.locator("button");
    const firstRow = () => controls(page, "tbody tr td").first().textContent();
    await INTERACTIONS["table-scroller"](page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await button.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the sort button (focus is on ${await focused(page)})`,
    );
    assert.equal(await head.getAttribute("aria-sort"), "descending");
    const before = await firstRow();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await head.getAttribute("aria-sort"),
      "ascending",
      "Enter turns the order",
    );
    assert.notEqual(await firstRow(), before, "and the rows with it");
    await button.click();
    await settle(page);
    assert.equal(
      await head.getAttribute("aria-sort"),
      "descending",
      "a click turns it back",
    );
    assert.equal(await firstRow(), before, "and the rows with it");
    return "Tab to the sort button; Enter and a click each turned the order and the rows";
  },

  /**
   * A Tree from data: one Tab stop on a row; ArrowDown moves on, End to the
   * last row, Home to the first; ArrowRight and ArrowLeft open and close a
   * parent; Enter selects the focused row, as React's.
   */
  async tree(page) {
    const rows = controls(page, "[role=treeitem]");
    const active = () =>
      page.evaluate(() =>
        document.activeElement?.getAttribute("role") === "treeitem"
          ? document.activeElement.getAttribute("data-tree-id")
          : null,
      );
    const ids = () =>
      rows.evaluateAll((all) => all.map((row) => row.dataset.treeId));
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    const start = await active();
    assert(start, `Tab reaches a row (focus is on ${await focused(page)})`);
    assert.equal(
      await controls(page, "[role=treeitem][tabindex='0']").count(),
      1,
      "the tree is one Tab stop",
    );
    await page.keyboard.press("Home");
    await settle(page);
    const drawn = await ids();
    assert.equal(await active(), drawn[0], "Home moves to the first row");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(await active(), drawn[1], "ArrowDown moves to the next row");
    await page.keyboard.press("End");
    await settle(page);
    assert.equal(await active(), drawn.at(-1), "End moves to the last row");
    await page.keyboard.press("Home");
    await settle(page);
    const first = rows.first();
    const open = () => first.getAttribute("aria-expanded");
    const was = await open();
    assert(was !== null, "the first row is a parent");
    const [there, back] =
      was === "true"
        ? ["ArrowLeft", "ArrowRight"]
        : ["ArrowRight", "ArrowLeft"];
    await page.keyboard.press(there);
    await settle(page);
    assert.notEqual(await open(), was, `${there} turns the first row`);
    await page.keyboard.press(back);
    await settle(page);
    assert.equal(await open(), was, `${back} turns it back`);
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await first.getAttribute("aria-selected"),
      "true",
      "Enter selects the focused row",
    );
    return `Tab to ${start}; Home, ArrowDown, End moved; ${there} and ${back} turned the first row; Enter selected it`;
  },

  /**
   * A tree of sections with a set of rows (GAP-151) in a ContextMenu
   * (GAP-155): Tab reaches its first row, the tab stop of a set the app
   * holds, as React's; ArrowDown passes over a section's heading; Shift
   * with ArrowDown takes a range; Ctrl+A selects every enabled row; a right
   * click on the focused row opens the menu for the set, and Escape closes
   * it.
   */
  async "tree-multiple"(page) {
    const selected = () =>
      controls(page, "[role=treeitem][aria-selected=true]").count();
    const enabled = controls(page, "[role=treeitem]:not([aria-disabled])");
    const menus = page.locator("[role=menu]");
    const words = () =>
      page.evaluate(
        () => document.activeElement?.querySelector(".truncate")?.textContent,
      );
    const first = await controls(page, "[role=treeitem]")
      .first()
      .locator(".truncate")
      .first()
      .textContent();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    const start = await words();
    assert.equal(
      start,
      first,
      `Tab reaches the first row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const next = await words();
    assert(
      next && next !== start,
      `ArrowDown passes over the heading to a row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Shift+ArrowDown");
    await settle(page);
    assert.equal(await selected(), 2, "Shift with ArrowDown takes a range");
    await page.keyboard.press("Control+a");
    await settle(page);
    const count = await enabled.count();
    assert.equal(await selected(), count, "Ctrl+A selects every enabled row");
    const box = await page.evaluate(() => {
      const rect = document.activeElement.getBoundingClientRect();
      const offset = window.visualViewport;
      return {
        x: rect.x + 24 - (offset?.offsetLeft ?? 0),
        y: rect.y + rect.height / 2 - (offset?.offsetTop ?? 0),
      };
    });
    await page.mouse.click(box.x, box.y, { button: "right" });
    await settle(page);
    assert.equal(await menus.count(), 1, "a right click opens the menu");
    assert.match(
      await menus.textContent(),
      new RegExp(`${count} features`),
      "for the whole set",
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await menus.count(), 0, "Escape closes the menu");
    return `Tab to ${start}, Shift+ArrowDown took a range, Ctrl+A all ${count}, a right click opened the menu for them, Escape closed it`;
  },

  /**
   * A virtualised tree of 13,031 rows (GAP-151): Tab reaches its first row;
   * End reaches the last, out of view, and draws it focused; Home the
   * first; only the rows in view are drawn. The tree's scroller is never a
   * Tab stop: Firefox made it one, a scroll container with no tabindex,
   * until GAP-312 took it out of the Tab order (tabindex="-1"), in React's
   * tree and Vue's alike. A stop on it, in any browser, fails.
   */
  async "tree-virtual"(page) {
    const words = () =>
      page.evaluate(() =>
        document.activeElement?.getAttribute("role") === "treeitem"
          ? document.activeElement.querySelector(".truncate")?.textContent
          : null,
      );
    const onScroller = () =>
      page.evaluate(
        () =>
          document.activeElement?.hasAttribute("data-tree-scroller") ?? false,
      );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await onScroller(),
      false,
      `Tab goes straight to the row, past the scroller, in every browser (GAP-312; focus is on ${await focused(page)})`,
    );
    assert.equal(await words(), "Level 1", "Tab reaches the first row");
    await page.keyboard.press("End");
    await settle(page);
    assert.equal(await words(), "Virtual 31", "End reaches the last row");
    const drawn = await controls(page, "[role=treeitem]").count();
    assert(drawn < 200, `only the rows in view are drawn (${drawn})`);
    await page.keyboard.press("Home");
    await settle(page);
    assert.equal(await words(), "Level 1", "Home goes back to the first");
    return `Tab to Level 1, no stop on the scroller, End to Virtual 31 with ${drawn} rows drawn, Home back`;
  },

  /**
   * A checkable tree (GAP-277), exclusive: Tab reaches its first row; Space
   * checks a site, then its client, which clears the site; a click on a
   * checked row clears it.
   */
  async "tree-checkable"(page) {
    const row = (name) =>
      controls(page, "[role=treeitem]").filter({ hasText: name }).first();
    const checked = (name) => row(name).getAttribute("aria-checked");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await row("Acme Airports").evaluate(
        (el) => el === document.activeElement,
      ),
      true,
      `Tab reaches the first row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(
      await checked("Istanbul Terminal 1"),
      "true",
      "Space checks a site",
    );
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await checked("Acme Airports"), "true", "and its client");
    assert.equal(
      await checked("Istanbul Terminal 1"),
      "false",
      "which clears its sites",
    );
    await row("Contoso Retail").click();
    await settle(page);
    assert.equal(
      await checked("Contoso Retail"),
      "false",
      "a click clears a checked row",
    );
    return "Tab to the first row; Space checked a site, then its client, clearing the site; a click cleared another";
  },
  /**
   * A row that opens but cannot be checked (GAP-533): the arrows reach it,
   * Space and a click open and close it and never check it, its rows check,
   * and a checked one keeps its check.
   */
  async "tree-check-disabled"(page) {
    const row = (name) =>
      controls(page, "[role=treeitem]").filter({ hasText: name }).first();
    const read = async (name, attribute) => row(name).getAttribute(attribute);
    // The row says its check is off (aria-disabled), and still takes a press.
    const open = (name) => press(row(name), { force: true });
    // The first checked row is the tab stop; Home is the client that is off.
    await focusStart(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Home");
    await settle(page);
    assert.equal(
      await row("Acme Airports").evaluate(
        (el) => el === document.activeElement,
      ),
      true,
      `Home reaches the row that is off (focus is on ${await focused(page)})`,
    );
    assert.equal(await read("Acme Airports", "aria-disabled"), "true");
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(
      await read("Acme Airports", "aria-expanded"),
      "false",
      "Space closes it",
    );
    assert.equal(
      await read("Acme Airports", "aria-checked"),
      "false",
      "and does not check it",
    );
    await open("Acme Airports");
    await settle(page);
    assert.equal(
      await read("Acme Airports", "aria-expanded"),
      "true",
      "a click opens it",
    );
    await press(row("Istanbul Terminal 1"));
    await open("Contoso Retail");
    await settle(page);
    assert.equal(
      await read("Istanbul Terminal 1", "aria-checked"),
      "true",
      "its rows check",
    );
    assert.equal(
      await read("Contoso Retail", "aria-checked"),
      "true",
      "a check that is off keeps what it has",
    );
    return "Home to the row that is off; Space closed it and a click opened it, unchecked; its site checked; a checked one that is off kept its check";
  },

  /**
   * A ScrollArea: Tab reaches its viewport, which draws the keyboard's
   * ring, and the wheel over it scrolls it the way it scrolls (sideways or
   * down).
   */
  async "scroll-area"(page) {
    const viewport = controls(
      page,
      ".overflow-hidden > [tabindex='0']",
    ).first();
    await focusStart(page);
    const rest = await lookOf(viewport);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await viewport.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the viewport (focus is on ${await focused(page)})`,
    );
    assert(!same(rest, await lookOf(viewport)), "it draws the keyboard's ring");
    const sideways = await viewport.evaluate(
      (el) =>
        el.scrollWidth > el.clientWidth && el.scrollHeight <= el.clientHeight,
    );
    const at = () =>
      viewport.evaluate(
        (el, x) => Math.abs(x ? el.scrollLeft : el.scrollTop),
        sideways,
      );
    assert.equal(await at(), 0, "it starts at its start");
    // The wheel over it, the way it scrolls: a snapping row snaps a step on.
    // On a phone, a finger's swipe (toward the start, to scroll on), which
    // Playwright gives only Chromium.
    const box = await viewport.boundingBox();
    if (PHONE && !CHROMIUM) {
      skip(
        "the swipe that scrolls it",
        `Playwright has no touch swipe in ${ENGINE} (its touchscreen only taps, and mobile WebKit takes no wheel); Chromium's phone run swipes it`,
      );
      return `Tab to the viewport, its ring drawn; no swipe in ${ENGINE}`;
    }
    if (PHONE) {
      const by = await swipe(
        page,
        box.x + box.width / 2,
        box.y + box.height / 2,
        sideways ? -Math.min(400, box.width / 2) : 0,
        sideways ? 0 : -Math.min(400, box.height / 2),
        async () => (await at()) !== 0,
      );
      assert(
        by,
        `neither a finger's drag nor Chromium's touch scroll gesture scrolls it ${sideways ? "sideways" : "down"}`,
      );
      return `Tab to the viewport, its ring drawn; ${by} scrolled it ${sideways ? "sideways" : "down"}`;
    }
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(sideways ? 400 : 0, sideways ? 0 : 400);
    await page.waitForFunction(
      ([selector, x]) => {
        const el = document.querySelector(selector);
        return !!el && (x ? el.scrollLeft : el.scrollTop) !== 0;
      },
      [".kozmos-story-surface .overflow-hidden > [tabindex='0']", sideways],
    );
    return `Tab to the viewport, its ring drawn; the wheel scrolled it ${sideways ? "sideways" : "down"}`;
  },

  /**
   * The Backdrop's cut-out lets the lit button through and catches the
   * rest: a click at the ring's middle reaches the button there, one on the
   * dim away from it reaches no button, and Tab reaches the lit button.
   */
  async "backdrop-target"(page) {
    const backdrop = page.locator(".kozmos-backdrop");
    const ring = await page.locator(".kozmos-backdrop-ring").boundingBox();
    assert(ring && ring.width > 0, "the cut-out is ringed");
    // The first button inside the ring: a list's cut-out is the box round
    // them all, its middle perhaps between two. Both measured in the page.
    const lit = await page.evaluate(() => {
      const box = document
        .querySelector(".kozmos-backdrop-ring")
        .getBoundingClientRect();
      return [
        ...document.querySelectorAll(".kozmos-story-surface button"),
      ].findIndex((button) => {
        const at = button.getBoundingClientRect();
        return (
          at.left >= box.left &&
          at.right <= box.right &&
          at.top >= box.top &&
          at.bottom <= box.bottom
        );
      });
    });
    assert(lit >= 0, "a button is inside the cut-out's ring");
    const target = controls(page, "button");
    const litBox = await target.nth(lit).boundingBox();
    const middle = {
      x: litBox.x + litBox.width / 2,
      y: litBox.y + litBox.height / 2,
    };
    const button = target.nth(lit);
    let before = await clicks(page);
    await pressAt(page, middle.x, middle.y);
    await settle(page);
    let landed = await page.evaluate(
      (from) => window.__kozmosVue.clicks.slice(from),
      before,
    );
    assert(
      landed.length === 1 &&
        landed[0].includes("button.kozmos-reset.kozmos-button"),
      `a click on the target through the cut-out reaches it (${landed.join("; ") || "nothing"})`,
    );
    const area = await backdrop.boundingBox();
    before = await clicks(page);
    await pressAt(page, area.x + area.width - 24, area.y + area.height - 24);
    await settle(page);
    landed = await page.evaluate(
      (from) => window.__kozmosVue.clicks.slice(from),
      before,
    );
    assert(
      !landed.some((at) => at.includes("button.kozmos-reset.kozmos-button")),
      `a click on the backdrop away from the target does not reach it (${landed.join("; ")})`,
    );
    await focusStart(page);
    for (let i = 0; i <= lit; i++) await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await button.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the lit target (focus is on ${await focused(page)})`,
    );
    return "the lit button takes a click through the cut-out and Tab; the backdrop takes the rest";
  },

  /**
   * One checkbox that owns its state: Tab reaches it and draws a focus;
   * Space ticks it and a click unticks it; Enter does neither, as Radix's;
   * a click on its label ticks it again.
   */
  async checkbox(page) {
    const box = controls(page, "[role=checkbox]");
    assert.equal(await box.count(), 1, "the story draws one checkbox");
    const checked = () => box.getAttribute("aria-checked");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await box.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the checkbox (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(box);
    await box.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(box)),
      "the checkbox draws no focus: its look is the same focused from the keyboard and at rest",
    );
    await box.focus();
    const start = await checked();
    const flipped = start === "true" ? "false" : "true";
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await checked(), flipped, "Space toggles the checkbox");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await checked(), flipped, "Enter does not toggle it");
    await press(box);
    await settle(page);
    assert.equal(await checked(), start, "a click toggles it back");
    const label = controls(page, "label");
    if (await label.count()) {
      await press(label.first());
      await settle(page);
      assert.equal(await checked(), flipped, "a click on its label toggles it");
    }
    return "Tab to the box, Space and a click toggle it, Enter does not, a click on its label toggles it";
  },

  /**
   * A checkbox its story holds checked: Tab reaches it, and Space and a
   * click ask for a change its owner does not make, so it stays checked.
   */
  async "checkbox-held"(page) {
    const box = controls(page, "[role=checkbox]");
    assert.equal(await box.count(), 1, "the story draws one checkbox");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await box.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the checkbox (focus is on ${await focused(page)})`,
    );
    const held = await box.getAttribute("aria-checked");
    await page.keyboard.press("Space");
    await press(box);
    await settle(page);
    assert.equal(
      await box.getAttribute("aria-checked"),
      held,
      "a held checkbox stays as its owner holds it",
    );
    return `Tab to the box; Space and a click leave it ${held}, as its owner holds it`;
  },

  /** A disabled checkbox: no stop for Tab, and a click leaves it as it is. */
  async "checkbox-disabled"(page) {
    const box = controls(page, "[role=checkbox]");
    assert.equal(await box.isDisabled(), true, "the checkbox is disabled");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await box.evaluate((el) => el === document.activeElement),
      false,
      "Tab passes the disabled checkbox",
    );
    const before = await box.getAttribute("aria-checked");
    await press(box, { force: true });
    await settle(page);
    assert.equal(
      await box.getAttribute("aria-checked"),
      before,
      "a click leaves the disabled checkbox as it is",
    );
    return "unavailable to Tab, and a click leaves it as it is";
  },

  /**
   * A star rating its story holds at a value: Tab reaches the chosen star,
   * the group's one stop; the arrows, Home and End move focus along the
   * scale, in the writing direction, while the value stays its owner's.
   */
  async "rating-held"(page) {
    const radios = controls(page, "[role=radio]");
    const count = await radios.count();
    assert(count > 1, "the story draws a scale");
    const chosen = await radios.evaluateAll((all) =>
      all.findIndex((el) => el.getAttribute("aria-checked") === "true"),
    );
    assert(chosen >= 0, "the story holds a value");
    const at = () =>
      radios.evaluateAll((all) => all.indexOf(document.activeElement));
    const leftFor = await standInAfterStory(page);
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await at(),
      chosen,
      `Tab reaches the chosen option, the group's one stop (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(await at(), -1, "a second Tab leaves the group");
    assert.equal(
      await leftFor(),
      true,
      `a second Tab reaches what follows the group (focus is on ${await focused(page)})`,
    );
    await radios.nth(chosen).focus();
    for (const [key, to] of [
      ["ArrowRight", chosen + 1],
      ["ArrowLeft", chosen],
      ["End", count - 1],
      ["Home", 0],
      ["ArrowLeft", 0],
    ]) {
      await page.keyboard.press(key);
      await settle(page);
      assert.equal(await at(), to, `${key} moves focus to option ${to + 1}`);
    }
    assert.equal(
      await radios.nth(chosen).getAttribute("aria-checked"),
      "true",
      "the value stays its owner's",
    );
    return `Tab to option ${chosen + 1}, the one stop; the arrows, Home and End move along the scale; the value stays held`;
  },

  /**
   * The thumbs, held by v-model: Tab reaches the first, a click chooses up,
   * a second click on it clears the answer, and ArrowRight chooses as it
   * moves; the story's words follow the value.
   */
  async "rating-thumbs"(page) {
    const radios = controls(page, "[role=radio]");
    const words = () => controls(page, "p").first().textContent();
    assert.equal(await radios.count(), 2, "the scale is a choice of two");
    assert.match(await words(), /value: 0/, "it starts unanswered");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await radios.nth(0).evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the first thumb (focus is on ${await focused(page)})`,
    );
    await press(radios.nth(1));
    await settle(page);
    assert.equal(
      await radios.nth(1).getAttribute("aria-checked"),
      "true",
      "a click chooses the thumb",
    );
    assert.match(await words(), /value: 2 \(up\)/, "v-model holds up");
    await press(radios.nth(1));
    await settle(page);
    assert.match(await words(), /value: 0/, "a second click clears it");
    await radios.nth(0).focus();
    await page.keyboard.press("ArrowRight");
    await settle(page);
    assert.match(
      await words(),
      /value: 2 \(up\)/,
      "ArrowRight chooses as it moves",
    );
    return "Tab to the first thumb, a click chooses up and a second clears it, ArrowRight chooses as it moves, held by v-model";
  },

  /**
   * The thumbs drawn up first (GAP-507): Tab reaches up, Enter chooses it as
   * 2, and the arrows, Home and End follow the order drawn, down after up,
   * while each keeps its value.
   */
  async "rating-thumbs-up-first"(page) {
    const radios = controls(page, "[role=radio]");
    const words = () => controls(page, "p").first().textContent();
    assert.deepEqual(
      await radios.evaluateAll((all) =>
        all.map((el) => el.getAttribute("aria-label")),
      ),
      ["Good", "Poor"],
      "up is drawn before down",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.match(await words(), /value: 2 \(up\)/, "Tab reaches up, still 2");
    for (const [key, place, value] of [
      ["ArrowRight", 1, /value: 1 \(down\)/],
      ["ArrowLeft", 0, /value: 2 \(up\)/],
      ["End", 1, /value: 1 \(down\)/],
      ["Home", 0, /value: 2 \(up\)/],
    ]) {
      await page.keyboard.press(key);
      await settle(page);
      assert.equal(
        await radios.nth(place).evaluate((el) => el === document.activeElement),
        true,
        `${key} moves along the order drawn (focus is on ${await focused(page)})`,
      );
      assert.match(await words(), value, `${key} chooses as it moves`);
    }
    return "Tab to thumbs up, drawn first, Enter chose it as 2; the arrows, Home and End followed the order drawn";
  },

  /**
   * One switch that owns its state: Tab reaches it and draws a focus; Space
   * toggles it, and so does Enter (Radix's switch leaves Enter to the
   * button's own click, where a checkbox refuses it); a click toggles it,
   * and so does a click on its label. Its state words, when it draws them,
   * follow it.
   */
  async switch(page) {
    const track = controls(page, "[role=switch]");
    assert.equal(await track.count(), 1, "the story draws one switch");
    const checked = () => track.getAttribute("aria-checked");
    const words = controls(page, "[data-slot=state-label]");
    const said = async () =>
      (await words.count()) ? await words.textContent() : null;
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await track.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the switch (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(track);
    await track.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(track)),
      "the switch draws no focus: its look is the same focused from the keyboard and at rest",
    );
    await track.focus();
    const start = await checked();
    const flipped = start === "true" ? "false" : "true";
    const startWords = await said();
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await checked(), flipped, "Space toggles the switch");
    if (startWords !== null)
      assert.notEqual(await said(), startWords, "its state words follow it");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await checked(), start, "Enter toggles it back");
    await press(track);
    await settle(page);
    assert.equal(await checked(), flipped, "a click toggles it");
    const label = controls(page, "label");
    if (await label.count()) {
      await press(label.first());
      await settle(page);
      assert.equal(await checked(), start, "a click on its label toggles it");
    }
    return "Tab to the switch, Space, Enter, a click and its label each toggle it, its words following";
  },

  /** A disabled switch: no stop for Tab, and a click leaves it as it is. */
  async "switch-disabled"(page) {
    const track = controls(page, "[role=switch]");
    assert.equal(await track.isDisabled(), true, "the switch is disabled");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await track.evaluate((el) => el === document.activeElement),
      false,
      "Tab passes the disabled switch",
    );
    const before = await track.getAttribute("aria-checked");
    await press(track, { force: true });
    await settle(page);
    assert.equal(
      await track.getAttribute("aria-checked"),
      before,
      "a click leaves the disabled switch as it is",
    );
    return "unavailable to Tab, and a click leaves it as it is";
  },

  /**
   * Each radio group of the story that owns its choice: Tab reaches its
   * chosen option, the group's one stop, and draws a focus; a second Tab
   * leaves the group; an arrow moves to the next option and chooses it, in
   * the writing direction, going round from the last; a click on another
   * option chooses it.
   */
  async "radio-choice"(page) {
    const groups = await controls(page, "[role=radiogroup]").all();
    assert(groups.length > 0, "the story draws a radio group");
    // Held as a finger holds a key: Reka and Radix choose the option a tick
    // after its focus, if the arrow is still down, and a press of no length
    // can be over by then (WebKit, 1 run in 10).
    const HELD = { delay: 50 };
    // The last group's second Tab needs somewhere to go: Firefox would wrap
    // it round to the group's own stop (standInAfterStory).
    const takeStandIn = await standInAfterStory(page);
    await focusStart(page);
    for (const group of groups) {
      const radios = group.locator("[role=radio]");
      const count = await radios.count();
      assert(count > 1, "the group draws a choice of options");
      const at = () =>
        radios.evaluateAll((all) => all.indexOf(document.activeElement));
      const chosenAt = () =>
        radios.evaluateAll((all) =>
          all.findIndex((el) => el.getAttribute("aria-checked") === "true"),
        );
      const chosen = await chosenAt();
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(
        await at(),
        chosen >= 0 ? chosen : 0,
        `Tab reaches the chosen option, the group's one stop (focus is on ${await focused(page)})`,
      );
      const focusLook = await lookOf(radios.nth(await at()));
      const from = await at();
      await page.keyboard.press("ArrowRight", HELD);
      await settle(page);
      const next = (from + 1) % count;
      assert.equal(await at(), next, "ArrowRight moves to the next option");
      assert.equal(
        await chosenAt(),
        next,
        "the option an arrow reaches is chosen",
      );
      await press(radios.nth(from));
      await settle(page);
      assert.equal(await chosenAt(), from, "a click chooses an option");
      await radios.nth(from).focus();
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(await at(), -1, "a second Tab leaves the group");
      // Chosen as it was when Tab reached it, and no longer focused.
      assert(
        !same(focusLook, await lookOf(radios.nth(from))),
        "the focused option draws no focus: its look is the same as at rest",
      );
      await page.keyboard.press("Shift+Tab");
      await settle(page);
    }
    await takeStandIn();
    return `${groups.length} group(s): Tab to the chosen option, the one stop; ArrowRight moves and chooses; a click chooses; Tab leaves`;
  },

  /** A disabled radio group: no stop for Tab, and a click chooses nothing. */
  async "radio-disabled"(page) {
    const radios = controls(page, "[role=radio]");
    assert(await radios.count(), "the story draws options");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await radios.evaluateAll((all) => all.includes(document.activeElement)),
      false,
      "Tab passes the disabled options",
    );
    const before = await radios.evaluateAll((all) =>
      all.map((el) => el.getAttribute("aria-checked")),
    );
    await press(radios.last(), { force: true });
    await settle(page);
    assert.deepEqual(
      await radios.evaluateAll((all) =>
        all.map((el) => el.getAttribute("aria-checked")),
      ),
      before,
      "a click on a disabled option chooses nothing",
    );
    return "unavailable to Tab, and a click chooses nothing";
  },

  /**
   * A segmented control that owns its choice: Tab reaches the chosen
   * segment and draws a focus; the arrows move focus along the segments
   * without choosing; Space chooses the focused one and Enter too; a click
   * chooses another, and a click on the chosen one takes the choice back.
   */
  async segmented(page) {
    const segments = controls(page, "[role=radio]");
    const count = await segments.count();
    assert(count > 1, "the story draws its segments");
    const at = () =>
      segments.evaluateAll((all) => all.indexOf(document.activeElement));
    const chosenAt = () =>
      segments.evaluateAll((all) =>
        all.findIndex((el) => el.getAttribute("aria-checked") === "true"),
      );
    const chosen = await chosenAt();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await at(),
      chosen,
      `Tab reaches the chosen segment (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(segments.nth(chosen));
    await segments.nth(chosen).evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(segments.nth(chosen))),
      "the segment draws no focus: its look is the same focused and at rest",
    );
    await segments.nth(chosen).focus();
    await page.keyboard.press("ArrowRight");
    await settle(page);
    const next = (chosen + 1) % count;
    assert.equal(
      await at(),
      next,
      "ArrowRight moves focus to the next segment",
    );
    assert.equal(await chosenAt(), chosen, "moving focus chooses nothing");
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await chosenAt(), next, "Space chooses the focused segment");
    await page.keyboard.press("ArrowLeft");
    await settle(page);
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await chosenAt(), chosen, "Enter chooses the focused segment");
    await press(segments.nth(next));
    await settle(page);
    assert.equal(await chosenAt(), next, "a click chooses a segment");
    await press(segments.nth(next));
    await settle(page);
    assert.equal(
      await chosenAt(),
      -1,
      "a click on the chosen segment takes it back",
    );
    return "Tab to the chosen segment; the arrows move focus, Space and Enter choose, a click chooses and a second takes it back";
  },

  /**
   * A segmented control its story holds at a value: Tab reaches the chosen
   * segment, and a click on another asks for a change its owner does not
   * make, so the choice stays.
   */
  async "segmented-held"(page) {
    const segments = controls(page, "[role=radio]");
    const chosenAt = () =>
      segments.evaluateAll((all) =>
        all.findIndex((el) => el.getAttribute("aria-checked") === "true"),
      );
    const chosen = await chosenAt();
    assert(chosen >= 0, "the story holds a segment");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await segments
        .nth(chosen)
        .evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the chosen segment (focus is on ${await focused(page)})`,
    );
    await press(segments.nth((chosen + 1) % (await segments.count())));
    await settle(page);
    assert.equal(await chosenAt(), chosen, "the choice stays its owner's");
    return "Tab to the chosen segment; a click leaves the choice its owner holds";
  },

  /**
   * A disabled segmented control: the radio group keeps a Tab stop, so its
   * overflowing segments are still reached, and a click on a segment
   * chooses nothing.
   */
  async "segmented-disabled"(page) {
    const group = controls(page, "[role=radiogroup]");
    const segments = controls(page, "[role=radio]");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await group.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the disabled control's group (focus is on ${await focused(page)})`,
    );
    const before = await segments.evaluateAll((all) =>
      all.map((el) => el.getAttribute("aria-checked")),
    );
    await press(segments.last(), { force: true });
    await settle(page);
    assert.deepEqual(
      await segments.evaluateAll((all) =>
        all.map((el) => el.getAttribute("aria-checked")),
      ),
      before,
      "a click on a disabled segment chooses nothing",
    );
    return "Tab to the group, its one stop; a click chooses nothing";
  },

  /**
   * CompletionBurst (GAP-244): a mark 96 across with its sparks inside its
   * box, which no reader meets. A press of the app's button gives it a new
   * key, and the sparks fly out once more: one animation, one time through.
   * With motion reduced nothing plays, and either way they rest as drawn.
   */
  async "completion-burst"(page) {
    const disc = page.locator(".kozmos-completion-burst-disc");
    assert.equal(await disc.count(), 1, "one mark");
    const drawn = await disc.evaluate((el) => {
      const { width, height } = el.getBoundingClientRect();
      const icon = el.firstElementChild.getBoundingClientRect();
      const box = el.parentElement.getBoundingClientRect();
      return {
        hidden: el.parentElement.getAttribute("aria-hidden"),
        disc: [width, height],
        icon: [icon.width, icon.height],
        box: [box.width, box.height],
      };
    });
    assert.deepEqual(drawn, {
      hidden: "true",
      disc: [96, 96],
      icon: [32, 32],
      box: [260, 168],
    });
    const reduced = await page.evaluate(() => {
      window.__kozmosPlayed = [];
      addEventListener("animationstart", (event) => {
        if (!event.target.closest("[aria-hidden]")) return;
        for (const animation of event.target.getAnimations())
          window.__kozmosPlayed.push(animation.effect.getTiming().iterations);
      });
      return matchMedia("(prefers-reduced-motion: reduce)").matches;
    });
    await press(controls(page, "button").first());
    await settle(page);
    await page.waitForTimeout(100);
    assert.deepEqual(
      await page.evaluate(() => window.__kozmosPlayed),
      reduced ? [] : [1],
      reduced ? "nothing plays, motion reduced" : "a new key plays it once",
    );
    await page.waitForFunction(() => {
      const sparks = document
        .querySelector(".kozmos-completion-burst-disc")
        .parentElement.querySelector("svg");
      const { opacity, transform } = getComputedStyle(sparks);
      return opacity === "1" && transform === "none";
    });
    return `a mark and its sparks, ${reduced ? "still, motion reduced" : "played once more by a new key, then still"}`;
  },

  /**
   * ScannerViewfinder (GAP-241): a close button, a title, a named square, a
   * hint and one way on, none meeting another. When the app reads a code the
   * square's edge turns green round a tick, and the hint says so in the same
   * status; the square doesn't move and focus stays on the button pressed.
   */
  async "scanner-viewfinder"(page) {
    const square = page.getByRole("img", {
      name: "Hold the code inside the square",
    });
    const read = () =>
      square.evaluate((el) => {
        const root = el.closest("[data-detected]");
        const part = el.parentElement.parentElement;
        const box = (one) => {
          const { top, bottom, left, width } = one.getBoundingClientRect();
          return { top, bottom, left, width };
        };
        return {
          found: !!root,
          tick: !!el.querySelector("svg"),
          edge: getComputedStyle(el).outlineColor,
          square: box(el),
          header: box(part.querySelector("button")),
          card: box(part.querySelector(".kozmos-card")),
          says: part.querySelector("[role=status]").textContent,
        };
      });
    const apart = ({ header, square, card }) => {
      assert.ok(square.top - 3 > header.bottom, "the square clears the title");
      assert.ok(card.top > square.bottom + 3, "the card clears the square");
      assert.ok(square.width > 90, `a square ${square.width} wide`);
    };
    const first = await read();
    apart(first);
    assert.equal(
      await page.getByRole("button", { name: "Close the scanner" }).count(),
      1,
    );
    if (!first.found) {
      assert.equal(first.tick, false);
      return "a picture dimmed round a clear square, with nothing meeting";
    }
    assert.equal(first.tick, true, "a tick where a code is read");
    assert.equal(first.says, "Code found.");
    await page.evaluate(() => {
      window.__kozmosStatus = document.querySelector("[role=status]");
    });
    const way = page.locator(".kozmos-card button");
    await press(way);
    await page.waitForFunction(
      () => !document.querySelector("[data-detected]"),
    );
    const next = await read();
    apart(next);
    assert.equal(next.tick, false, "no tick once it scans again");
    assert.notEqual(next.edge, first.edge, "the edge is no longer green");
    assert.deepEqual(next.square, first.square, "the square stays");
    assert.notEqual(next.says, first.says);
    assert.ok(
      await page.evaluate(
        () =>
          window.__kozmosStatus.isConnected &&
          window.__kozmosStatus.textContent.startsWith("Point"),
      ),
      "the new hint is in the same status",
    );
    return "a read code's green edge and tick, then scanning again, the square in its place";
  },

  /**
   * CameraViewfinder (GAP-246): the scanner's frame round a wider square, with
   * a shutter 72 across under its card. While the app takes the picture an
   * arc turns on it, still with motion reduced; a press does nothing and
   * leaves focus on it. Closing gives it up here, and the next press starts
   * it again.
   */
  async "camera-viewfinder"(page) {
    const shutter = page.locator(".kozmos-card + div button");
    const read = () =>
      shutter.evaluate((el) => {
        const [ring, frame, header, card] = [
          el,
          document.querySelector("[role=img]"),
          document.querySelector("button"),
          document.querySelector(".kozmos-card"),
        ].map((one) => one.getBoundingClientRect());
        const arc = el.querySelector("svg");
        return {
          name: el.getAttribute("aria-label"),
          under: el.nextElementSibling.textContent,
          hidden: el.nextElementSibling.getAttribute("aria-hidden"),
          busy: el.getAttribute("aria-busy"),
          focused: document.activeElement === el,
          ring: [ring.width, ring.height],
          clear:
            frame.top - 3 > header.bottom &&
            card.top > frame.bottom + 3 &&
            ring.top > card.bottom,
          turns: arc ? arc.getAnimations().length : null,
        };
      });
    const reduced = await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    const first = await read();
    assert.deepEqual(first.ring, [72, 72]);
    assert.ok(first.clear, "nothing meets");
    assert.equal(first.under, first.name, "the words under it are its name");
    assert.equal(first.hidden, "true", "and are read once");
    if (!first.busy) {
      assert.equal(first.turns, null);
      return "a square, a hint and a shutter 72 across, with nothing meeting";
    }
    assert.equal(first.turns, reduced ? 0 : 1, "one arc");
    // By hand and by keyboard: Playwright won't press what says it is off.
    await press(shutter, { force: true });
    await shutter.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    const pressed = await read();
    assert.equal(pressed.name, "Taking the photo", "a press does nothing");
    assert.equal(pressed.focused, true, "and focus stays on the shutter");
    await press(
      page.getByRole("button", { name: "Close the camera without a photo" }),
    );
    await page.waitForFunction(() => !document.querySelector("[aria-busy]"));
    const ready = await read();
    assert.equal(ready.name, "Take the photo");
    assert.equal(ready.turns, null, "no arc once it is given up");
    await press(shutter);
    await page.waitForFunction(() => document.querySelector("[aria-busy]"));
    return "busy, given up and started again, one press at a time";
  },

  /**
   * SignalMeter (GAP-242): one meter in the accessibility tree, whose value is
   * the app's words. A press of the app's button moves the reading: the words
   * and the value change, the bar fills to it from the line's start, at once
   * with motion reduced, and nothing tells a screen reader.
   */
  async "signal-meter"(page) {
    const meter = page.getByRole("meter");
    assert.equal(await meter.count(), 1, "one meter");
    const read = () =>
      meter.evaluate((el) => {
        const track = el.querySelector(".kozmos-progress-bar");
        const bar = track.firstElementChild;
        const rtl = getComputedStyle(el).direction === "rtl";
        const [a, b] = [track, bar].map((box) => box.getBoundingClientRect());
        return {
          now: Number(el.getAttribute("aria-valuenow")),
          says: el.getAttribute("aria-valuetext"),
          fills: Math.round((b.width / a.width) * 100),
          atStart: Math.abs(rtl ? a.right - b.right : a.left - b.left) < 0.6,
          moves: getComputedStyle(bar).transitionProperty !== "none",
        };
      });
    const reduced = await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    const said = await page.evaluate(() => {
      window.__kozmosSaid = 0;
      new MutationObserver((changes) => {
        for (const { target } of changes)
          if (
            (target.closest ? target : target.parentElement)?.closest(
              "[aria-live], [role=status], [role=alert]",
            )
          )
            window.__kozmosSaid++;
      }).observe(document.body, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      return window.__kozmosSaid;
    });
    assert.equal(said, 0);
    const seen = [];
    for (const [now, says] of [
      [12, "Weak"],
      [41, "Fair"],
      [78, "Strong"],
    ]) {
      if (seen.length) await press(controls(page, "button").first());
      await page.waitForFunction(
        (now) =>
          document
            .querySelector("[role=meter]")
            .getAttribute("aria-valuenow") === String(now),
        now,
      );
      if (!reduced) await settle(page);
      const drawn = await read();
      assert.deepEqual(
        drawn,
        { now, says, fills: now, atStart: true, moves: !reduced },
        `the meter at ${now}`,
      );
      seen.push(now);
    }
    assert.equal(
      await page.evaluate(() => window.__kozmosSaid),
      0,
      "no live region changed",
    );
    return `one meter, ${seen.join(", then ")}, its bar and its words with it, told to nobody`;
  },

  /**
   * Each slider of the story: Tab reaches each thumb in turn, and draws a
   * focus; ArrowRight moves it a step up and ArrowLeft back. A click near
   * the track's end moves the nearest thumb there; Home sends the first
   * thumb to the slider's least and End the last to its most, as Radix's.
   */
  async slider(page) {
    const sliders = await controls(
      page,
      "[aria-disabled][data-orientation]",
    ).all();
    assert(sliders.length > 0, "the story draws a slider");
    const now = async (thumb) =>
      Number(await thumb.getAttribute("aria-valuenow"));
    let count = 0;
    await focusStart(page);
    for (const slider of sliders) {
      const thumbs = await slider.locator("[role=slider]").all();
      for (const thumb of thumbs) {
        await page.keyboard.press("Tab");
        await settle(page);
        assert.equal(
          await thumb.evaluate((el) => el === document.activeElement),
          true,
          `Tab reaches the thumb (focus is on ${await focused(page)})`,
        );
        const focusLook = await lookOf(thumb);
        const start = await now(thumb);
        await page.keyboard.press("ArrowRight");
        await settle(page);
        assert((await now(thumb)) > start, "ArrowRight moves the thumb up");
        await page.keyboard.press("ArrowLeft");
        await settle(page);
        assert.equal(await now(thumb), start, "ArrowLeft moves it back");
        await thumb.evaluate((el) => el.blur());
        await settle(page);
        assert(
          !same(focusLook, await lookOf(thumb)),
          "the thumb draws no focus: its look is the same focused and at rest",
        );
        await thumb.focus();
        count++;
      }
      const first = thumbs[0];
      const last = thumbs[thumbs.length - 1];
      const track = slider.locator(":scope > [data-orientation]").first();
      const box = await track.boundingBox();
      const before = await now(last);
      await pressAt(page, box.x + box.width - 2, box.y + box.height / 2);
      await settle(page);
      assert(
        (await now(last)) > before,
        "a click near the track's end moves the nearest thumb there",
      );
      await first.focus();
      await page.keyboard.press("Home");
      await settle(page);
      assert.equal(
        await first.getAttribute("aria-valuenow"),
        await first.getAttribute("aria-valuemin"),
        "Home sends the first thumb to the least",
      );
      await last.focus();
      await page.keyboard.press("End");
      await settle(page);
      assert.equal(
        await last.getAttribute("aria-valuenow"),
        await last.getAttribute("aria-valuemax"),
        "End sends the last thumb to the most",
      );
    }
    return `${count} thumb(s): Tab to each, the arrows move it, a click on the track moves the nearest, Home and End reach the ends`;
  },
  /**
   * A chart: one Tab stop, which draws a focus and says its step. End reads
   * the last step and Home the first, the arrow after Home the second, and
   * Escape puts the reading away with the focus still there. A press on the
   * drawing reads the step under it.
   */
  async "chart-read"(page) {
    const plot = controls(page, "figure.kozmos-chart [role=slider]");
    assert.equal(await plot.count(), 1, "the chart is one stop");
    const said = () => plot.getAttribute("aria-valuetext");
    // A bar's or a line's numbers beside the step, or a donut's part marked.
    const reading = () =>
      page.locator(".kozmos-chart-tip, .kozmos-chart-part[data-read]").count();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await plot.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the chart (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(plot);
    await page.keyboard.press("End");
    await settle(page);
    const last = await said();
    assert.equal(await reading(), 1, "End shows the last step's numbers");
    await page.keyboard.press("Home");
    await settle(page);
    const first = await said();
    assert.notEqual(first, last, "Home reads another step than End");
    const down = (await plot.getAttribute("aria-orientation")) === "vertical";
    await page.keyboard.press(down ? "ArrowDown" : "ArrowRight");
    await settle(page);
    const second = await said();
    assert(
      second !== first && second !== last,
      `the arrow reads the step after the first (${first} → ${second})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await reading(), 0, "Escape puts the numbers away");
    assert.equal(
      await plot.evaluate((el) => el === document.activeElement),
      true,
      "Escape leaves the focus on the chart",
    );
    await plot.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(plot)),
      "the chart draws no focus: its look is the same focused and at rest",
    );
    // Near the start of its foot, where a bar, a line's step, a row or the
    // ring's part is.
    const box = await plot.boundingBox();
    const ring = (await page.locator(".kozmos-chart-ring").count()) > 0;
    await pressAt(
      page,
      ring ? box.x + box.width - 10 : box.x + box.width * 0.6,
      box.y + box.height / 2,
    );
    await settle(page);
    assert.equal(await reading(), 1, "a press reads the step under it");
    return `one stop; End, Home and the arrow read "${last}", "${first}" and "${second}"; Escape puts it away; a press reads`;
  },
  /**
   * A chart's numbers as a table: Tab reaches the room it scrolls in when it
   * is narrow, and every row has a name and its numbers.
   */
  async "chart-table"(page) {
    const room = controls(page, ".kozmos-chart-table-room");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await room.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the table (focus is on ${await focused(page)})`,
    );
    const rows = room.locator("tbody tr");
    const columns = await room.locator("thead tr > *").count();
    assert((await rows.count()) > 0, "the table has rows");
    for (const row of await rows.all()) {
      assert.equal(
        await row.locator("th[scope=row]").count(),
        1,
        "a row's name",
      );
      assert.equal(await row.locator("> *").count(), columns, "a row is whole");
    }
    return `Tab to the table; ${await rows.count()} rows of ${columns}`;
  },
  /** A chart in a card, whose switch shows its numbers as a table and back. */
  async "chart-or-table"(page) {
    const option = (name) =>
      controls(page, "[role=radio]").filter({ hasText: name });
    const table = page.locator(".kozmos-chart-table-room");
    const plot = page.locator(".kozmos-chart [role=slider]");
    assert.equal(await table.count(), 0, "the chart stands first");
    await option("Table").click();
    await settle(page);
    assert.equal(await table.count(), 1, "Table shows the table");
    assert.equal(await plot.count(), 0, "and not the drawing");
    await option("Chart").click();
    await settle(page);
    assert.equal(await table.count(), 0, "Chart puts the table away");
    assert.equal(await plot.count(), 1, "and draws the chart again");
    return "Table shows the numbers, Chart draws them again";
  },
  /**
   * A modal overlay (wave V2): Tab reaches its trigger and Enter opens it,
   * with focus inside; Tab stays inside however often it is pressed; Escape
   * closes it and gives the trigger its focus back; a click opens it again
   * and a click on its close closes it. One that ignores a key or a press
   * fails.
   */
  async dialog(page) {
    return modal(page, "Close dialog");
  },
  /**
   * `show-close` false (decision 245, GAP-360): the same modal, with no
   * close drawn; Escape closes it, and so does the footer's Keep it.
   */
  async "dialog-without-close"(page) {
    const done = await modal(page, "Keep it");
    await press(controls(page, "button").first());
    await settle(page);
    const overlay = page.locator("[role=dialog]");
    assert.equal(await overlay.count(), 1, "a click opens it again");
    assert.equal(
      await overlay.getByRole("button", { name: "Close" }).count(),
      0,
      "no close is drawn",
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await overlay.count(), 0, "Escape closes it");
    return `${done}; no close is drawn`;
  },
  /**
   * A warning's header (GAP-531): the same modal, whose name says the status
   * before the title, the tint reaching the dialog's edges and no further
   * down than the title's own area (decision 323), which ends where the
   * words under it begin, 8 below (decision 325).
   */
  async "dialog-warning"(page) {
    const done = await modal(page, "Close dialog");
    await press(controls(page, "button").first());
    await settle(page);
    const overlay = page.getByRole("dialog", {
      name: "Warning, Leave without saving?",
    });
    assert.equal(await overlay.count(), 1, "its name says the warning");
    const tint = await overlay.evaluate((dialog) => {
      const title = dialog.querySelector(".kozmos-corner-title");
      const { left, right, bottom } = getComputedStyle(title, "::before");
      const reach = (side) => Number.parseFloat(side);
      const words = dialog.querySelector(
        `#${CSS.escape(dialog.getAttribute("aria-describedby"))}`,
      );
      return {
        beside: Math.round(
          dialog.clientWidth - title.offsetWidth + reach(left) + reach(right),
        ),
        under: -reach(bottom),
        words: Math.round(
          words.getBoundingClientRect().top -
            title.getBoundingClientRect().bottom,
        ),
      };
    });
    assert.deepEqual(
      tint,
      { beside: 0, under: 8, words: 8 },
      "the tint's edges",
    );
    await page.keyboard.press("Escape");
    await settle(page);
    return `${done}; named "Warning, Leave without saving?"`;
  },
  /** The four statuses (decision 323): each opens named for its own. */
  async "dialog-statuses"(page) {
    const triggers = controls(page, "button");
    const names = [
      "Warning, Leave without saving?",
      "Critical, Delete this building?",
      "Success, Building published",
      "Information, A new map version is ready",
    ];
    assert.equal(await triggers.count(), names.length, "one trigger each");
    for (const [index, name] of names.entries()) {
      await press(triggers.nth(index));
      await settle(page);
      const overlay = page.getByRole("dialog", { name, exact: true });
      assert.equal(await overlay.count(), 1, `opened as "${name}"`);
      await page.keyboard.press("Escape");
      await settle(page);
      assert.equal(await page.getByRole("dialog").count(), 0, "Escape closes");
    }
    return `opens ${names.join("; ")}`;
  },
  async drawer(page) {
    return modal(page, "Close drawer");
  },
  async "bottom-sheet"(page) {
    return modal(page, "Close bottom sheet");
  },

  /**
   * A panel's edge (GAP-530): Tab reaches it and shows its grip; the arrows
   * move it the way they point, End and Home take it to its limits; a drag
   * takes the panel with it, by the mouse, or a finger in Chromium. One that
   * can be put away goes by a press and by Enter, and comes back as it was.
   */
  async "resize-handle"(page) {
    const handle = controls(page, "[role=separator]");
    const read = async (name) => Number(await handle.getAttribute(name));
    const id = await handle.getAttribute("aria-controls");
    const panel = page.locator(`[id="${id}"]`);
    const at = async (width, by) => {
      await settle(page);
      assert.equal(await read("aria-valuenow"), width, by);
      const drawn = await panel.evaluate((el) => el.offsetWidth);
      assert.equal(drawn, width, `the panel is as wide as it says: ${by}`);
    };
    const grows =
      (await handle.getAttribute("data-panel")) === "end" ? "Left" : "Right";
    const grip = handle.locator("span").nth(1);
    const [least, most, start] = [
      160,
      await read("aria-valuemax"),
      await read("aria-valuenow"),
    ];
    await focusStart(page);
    const atRest = await lookOf(grip);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await handle.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches it (focus is on ${await focused(page)})`,
    );
    assert.equal(
      await handle.getAttribute("aria-label"),
      "Resize the assistant",
      "it is named for the panel",
    );
    assert(!same(atRest, await lookOf(grip)), "its grip shows the focus");
    await page.keyboard.press(`Arrow${grows}`);
    await at(start + 16, "an arrow moves it a step");
    await page.keyboard.press("End");
    await at(most, "End");
    await page.keyboard.press("Home");
    await at(least, "Home");
    const middle = async () => {
      const box = await handle.boundingBox();
      return [box.x + box.width / 2, box.y + box.height / 2];
    };
    const [x, y] = await middle();
    const by = grows === "Right" ? 40 : -40;
    let dragged = "";
    if (!PHONE) {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x + by, y, { steps: 5 });
      await page.mouse.up();
      await at(least + 40, "a drag");
      dragged = ", dragged by the mouse";
    } else if (CHROMIUM) {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, ...touchPoints) =>
        cdp.send("Input.dispatchTouchEvent", { type, touchPoints });
      await touch("touchStart", { x, y });
      for (let step = 1; step <= 5; step++)
        await touch("touchMove", { x: x + (by * step) / 5, y });
      // The finger rests before it lifts, as one that has set a width does.
      // Lifted on the move it flicks, and Chromium on Linux takes a tap in
      // the next 50 ms for the hand that stops the flick: no click follows.
      await page.waitForTimeout(200);
      await touch("touchEnd");
      await cdp.detach();
      await at(least + 40, "a finger's drag");
      dragged = ", dragged by a finger";
    } else skip("a drag", "Playwright draws no finger's drag in WebKit");
    const width = await read("aria-valuenow");
    if ((await read("aria-valuemin")) > 0) {
      await page.keyboard.press("Enter");
      await at(width, "Enter leaves a panel that cannot be put away");
      return `Tab, an arrow, End and Home from ${least} to ${most}${dragged}`;
    }
    const pressed = async () => press(handle);
    await pressed();
    await at(0, "a press puts it away");
    await pressed();
    await at(width, "a press brings it back as it was");
    await handle.focus();
    await page.keyboard.press("Enter");
    await at(0, "Enter puts it away");
    await page.keyboard.press("Enter");
    await at(width, "Enter brings it back");
    return `Tab, an arrow, End and Home from ${least} to ${most}${dragged}; a press and Enter put it away and bring it back at ${width}`;
  },

  /**
   * An inline panel (GAP-198), open from the start: it took no focus, the
   * page beside it stays usable (a press on the header's Help leaves it
   * open), Escape from inside closes it and gives its trigger the focus, and
   * the trigger opens it again.
   */
  async "drawer-inline"(page) {
    const panel = page.locator("[role=complementary]");
    assert.equal(await panel.count(), 1, "the panel is drawn open");
    assert.equal(
      await page.evaluate(
        () => !!document.activeElement?.closest("[role=complementary]"),
      ),
      false,
      "opened by the page, it took no focus",
    );
    const help = page.getByRole("button", { name: "Help" });
    await press(help);
    await settle(page);
    assert.equal(await panel.count(), 1, "a press on the page leaves it open");
    await panel.getByRole("button", { name: "Close drawer" }).focus();
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await panel.count(), 0, "Escape from inside closes it");
    const trigger = controls(page, "button").filter({ hasText: "Get started" });
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `closing hands focus to its trigger (focus is on ${await focused(page)})`,
    );
    await press(trigger);
    await settle(page);
    assert.equal(await panel.count(), 1, "its trigger opens it again");
    return "open without focus, a press on the page left it open, Escape from inside closed it to its trigger, a click opened it";
  },

  /**
   * A Popover: a click on its trigger opens it; Escape closes it, focus back
   * on the trigger; a click outside closes it again.
   */
  /**
   * A menu, as Radix's DropdownMenu: Tab to its trigger, Enter opens it with
   * focus on its first row, the arrows and End move among the rows, Escape
   * closes it and hands focus back to the trigger; a click opens it and a
   * click on a row chooses it and closes it.
   */
  async menu(page) {
    const trigger = controls(page, "[aria-haspopup=menu]").first();
    const menu = page.locator("[role=menu]");
    const row = () =>
      page.evaluate(() =>
        document.activeElement?.getAttribute("role") === "menuitem"
          ? document.activeElement.textContent.trim()
          : null,
      );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the trigger (focus is on ${await focused(page)})`,
    );
    const whole = await arriving(page, "[role=menu]");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await menu.count(), 1, "Enter opens the menu");
    await whole("the menu");
    const first = await row();
    assert(
      first,
      `focus is on the first row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const second = await row();
    assert(second && second !== first, "ArrowDown moves to the next row");
    await page.keyboard.press("End");
    await settle(page);
    const last = await row();
    await page.keyboard.press("Home");
    await settle(page);
    assert.equal(await row(), first, "Home goes back to the first row");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await menu.count(), 0, "Escape closes it");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    await press(trigger);
    await settle(page);
    assert.equal(await menu.count(), 1, "a click opens it");
    await press(menu.locator("[role=menuitem]").first());
    await settle(page);
    assert.equal(await menu.count(), 0, "a click on a row closes it");
    return `Tab to the trigger, Enter opened it on ${first}, ArrowDown to ${second}, End to ${last}, Home back, Escape closed it to the trigger, a click opened it and a click on a row chose it`;
  },

  /**
   * A menu drawn open and not modal (the visual review's): its rows take
   * the arrows from the panel, and Escape closes it to its trigger.
   */
  async "menu-open"(page) {
    const menu = page.locator("[role=menu]");
    const trigger = controls(page, "[aria-haspopup=menu]").first();
    assert.equal(await menu.count(), 1, "the menu is drawn open");
    await menu.focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? "",
      ),
      "menuitem",
      `ArrowDown from the panel focuses a row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await menu.count(), 0, "Escape closes it");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    return "ArrowDown from the open panel focused a row, Escape closed it to its trigger";
  },

  /**
   * A context menu (GAP-155): Tab to its area, Shift+F10 opens it with focus
   * on its first row; the arrows move, ArrowRight (ArrowLeft right to left)
   * opens the submenu on its first row, ArrowLeft closes it back to its row;
   * Escape closes the menu. A right click opens it; the pointer resting on
   * the submenu's row opens the submenu, and crossing diagonally into it,
   * over the menu's next row, keeps it open (the pointer's grace area);
   * a click on a row there chooses it and closes the menu.
   */
  async "context-menu"(page) {
    const area = controls(page, "[tabindex='0']").first();
    const menus = page.locator("[role=menu]");
    const row = () =>
      page.evaluate(() =>
        document.activeElement?.getAttribute("role") === "menuitem"
          ? document.activeElement.textContent.trim()
          : null,
      );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await area.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the area (focus is on ${await focused(page)})`,
    );
    const whole = await arriving(page, "[role=menu]");
    await page.keyboard.press("Shift+F10");
    await settle(page);
    assert.equal(await menus.count(), 1, "Shift+F10 opens the menu");
    await whole("the menu");
    const first = await row();
    assert(
      first,
      `focus is on the first row (focus is on ${await focused(page)})`,
    );
    const rtl = await area.evaluate(
      (el) => getComputedStyle(el).direction === "rtl",
    );
    const [open, close] = rtl
      ? ["ArrowLeft", "ArrowRight"]
      : ["ArrowRight", "ArrowLeft"];
    const subRow = page.locator("[role=menuitem][aria-haspopup=menu]").first();
    const sub = (await subRow.textContent()).trim();
    for (let i = 0; i < 8 && (await row()) !== sub; i++) {
      await page.keyboard.press("ArrowDown");
      await settle(page);
    }
    assert.equal(await row(), sub, `ArrowDown reaches ${sub}`);
    const subWhole = await arriving(page, "[role=menu]");
    await page.keyboard.press(open);
    await settle(page);
    assert.equal(await menus.count(), 2, `${open} opens the submenu`);
    await subWhole("the submenu");
    const inSub = await row();
    assert(inSub && inSub !== sub, "focus moves into the submenu");
    await page.keyboard.press(close);
    await settle(page);
    assert.equal(await menus.count(), 1, `${close} closes the submenu`);
    assert.equal(await row(), sub, `${close} hands focus back to ${sub}`);
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await menus.count(), 0, "Escape closes the menu");
    const box = await area.boundingBox();
    if (PHONE) {
      // A finger has no right button, and rests on no row: a long press
      // opens the menu, a tap on a row its submenu, and a tap chooses.
      if (!CHROMIUM) {
        skip(
          "the long press that opens it, and the taps in it",
          `Playwright has no long press in ${ENGINE} (its touchscreen only taps); Chromium's phone run long-presses it`,
        );
        return `Tab to the area, Shift+F10 opened it on ${first}, ${open} into ${sub}'s submenu and ${close} out, Escape closed it; no long press in ${ENGINE}`;
      }
      noteTargets([await targetOf(area)]);
      await longPress(page, box.x + 24, box.y + 24);
      await settle(page);
      assert.equal(await menus.count(), 1, "a long press opens the menu");
      await press(subRow);
      await settle(page);
      assert.equal(
        await menus.count(),
        2,
        "a tap on its row opens the submenu",
      );
      skip("the pointer's grace area into the submenu", NO_HOVER);
      const deep = menus.nth(1).locator("[role=menuitem]").last();
      const deepWords = (await deep.textContent()).trim();
      await press(deep);
      await settle(page);
      assert.equal(
        await menus.count(),
        0,
        `a tap on ${deepWords} closes the menu`,
      );
      return `Tab to the area, Shift+F10 opened it on ${first}, ${open} into ${sub}'s submenu and ${close} out, Escape closed it; a long press opened it, a tap on ${sub} opened its submenu, and a tap on ${deepWords} chose it`;
    }
    await page.mouse.click(box.x + 24, box.y + 24, { button: "right" });
    await settle(page);
    assert.equal(await menus.count(), 1, "a right click opens the menu");
    const trigger = await subRow.boundingBox();
    await page.mouse.move(trigger.x + 8, trigger.y + trigger.height / 2);
    await page.waitForTimeout(250);
    await settle(page);
    assert.equal(
      await menus.count(),
      2,
      "the pointer resting on its row opens the submenu",
    );
    const panel = await menus.nth(1).boundingBox();
    // Diagonally into the submenu's first row, across the menu's next row.
    const target = {
      x: panel.x + 16,
      y: panel.y + panel.height - 12,
    };
    await page.mouse.move(target.x, target.y, { steps: 12 });
    await settle(page);
    assert.equal(
      await menus.count(),
      2,
      "crossing into the submenu keeps it open (the pointer's grace area)",
    );
    const deep = menus.nth(1).locator("[role=menuitem]").last();
    const deepWords = (await deep.textContent()).trim();
    await press(deep);
    await settle(page);
    assert.equal(
      await menus.count(),
      0,
      `a click on ${deepWords} closes the menu`,
    );
    return `Tab to the area, Shift+F10 opened it on ${first}, ${open} into ${sub}'s submenu and ${close} out, Escape closed it; a right click opened it, resting on ${sub} opened its submenu, a diagonal into it kept it open, and a click on ${deepWords} chose it`;
  },

  /** A context menu drawn open at a right click's point: Escape closes it. */
  async "context-menu-open"(page) {
    const menus = page.locator("[role=menu]");
    assert.equal(await menus.count(), 1, "the menu is drawn open");
    await menus.first().focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? "",
      ),
      "menuitem",
      `ArrowDown from the panel focuses a row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await menus.count(), 0, "Escape closes it");
    return "ArrowDown from the open panel focused a row, Escape closed it";
  },

  /**
   * A context menu headed by the picker of what it acts on (GAP-499): the
   * field has the focus and its list is shut; typing stays in it, Down goes
   * to the first item and Up back; a choice in the list, by keyboard and by
   * press, leaves the menu open, names it anew and says so; an item acts on
   * the one chosen; Escape shuts the list, then the menu.
   */
  async "context-menu-header"(page) {
    const area = controls(page, "[tabindex='0']").first();
    const menu = page.locator("[role=menu]");
    const field = page.locator("input[role=combobox]");
    const said = field.locator(
      "xpath=ancestor::*[@data-reka-menu-content][1]/*[@role='status']",
    );
    const read = async () => ({
      field: await field.evaluate((el) => el === document.activeElement),
      list: await field.getAttribute("aria-expanded"),
      row: await page.evaluate(() =>
        document.activeElement?.getAttribute("role") === "menuitem"
          ? document.activeElement.textContent.trim()
          : null,
      ),
    });
    const inField = { field: true, list: "false", row: null };
    const name = () => menu.getAttribute("aria-label");
    const key = async (pressed) => {
      await page.keyboard.press(pressed);
      await settle(page);
    };
    assert.equal(await menu.count(), 1, "the menu is drawn open");
    assert.equal(
      await menu.locator("input").count(),
      0,
      "the field is outside the menu",
    );
    assert.deepEqual(await read(), inField, "the field has the focus, shut");
    await key("ArrowDown");
    const first = await menu.locator("[role=menuitem]").first().textContent();
    assert.equal((await read()).row, first.trim(), "Down goes to the first");
    await key("ArrowUp");
    assert.deepEqual(await read(), inField, "Up from it goes back, still shut");
    await page.keyboard.type("gate a14");
    await settle(page);
    assert.deepEqual(
      await read(),
      { ...inField, list: "true" },
      "typing stays in the field and opens the list",
    );
    await key("Enter");
    assert.equal(await menu.count(), 1, "a choice leaves the menu open");
    assert.equal(await name(), "Actions for Gate A14", "and names it anew");
    assert.equal(await said.textContent(), "Actions for Gate A14", "said once");
    await press(field);
    await settle(page);
    assert.equal((await read()).list, "true", "a press opens the list");
    await key("Escape");
    assert.deepEqual(await read(), inField, "Escape shuts the list first");
    await press(field);
    await settle(page);
    const options = page.locator("[role=option]");
    assert.equal(await options.count(), 3, "a press lists every feature");
    await press(options.last());
    await settle(page);
    assert.equal(await menu.count(), 1, "a press on a choice leaves it open");
    assert.equal(await name(), "Actions for Security desk");
    if (PHONE) skip("a row the pointer rests on and leaves", NO_HOVER);
    else {
      await menu.locator("[role=menuitem]").nth(1).hover();
      await settle(page);
      assert.match((await read()).row ?? "", /^Copy/, "the pointer takes it");
      await page.mouse.move(2, 2);
      await settle(page);
      assert.deepEqual(await read(), inField, "and gives it back as it leaves");
    }
    await press(menu.locator("[role=menuitem]").first());
    await settle(page);
    assert.equal(await menu.count(), 0, "an item closes the menu");
    assert.match(
      await area.textContent(),
      /Last: Edit Security desk$/,
      "it acted on the one chosen",
    );
    await area.focus();
    await key("Shift+F10");
    assert.deepEqual(await read(), inField, "Shift+F10 opens it at the field");
    await key("Escape");
    assert.equal(await menu.count(), 0, "Escape closes the menu");
    assert.equal(
      await area.evaluate((el) => el === document.activeElement),
      true,
      `and hands the focus back (focus is on ${await focused(page)})`,
    );
    return "the field had the focus; Down went to the first item and Up back; typing chose Gate A14 and a press Security desk, the menu open and named for each; Edit acted on it; Shift+F10 opened it again, Escape closed it";
  },

  /**
   * SplitButton (GAP-168): Tab to its main half, Enter presses it; Tab to its
   * chevron, Enter opens its menu on the first item, Escape closes it back
   * to the chevron; a click on the chevron opens it and a click on an item
   * chooses it.
   */
  async "split-button"(page) {
    const [main, chevron] = await controls(page, "button").all();
    const menu = page.locator("[role=menu]");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await main.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the main half (focus is on ${await focused(page)})`,
    );
    const before = await clicks(page);
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await clicks(page), before + 1, "Enter presses the main half");
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await chevron.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the chevron (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await menu.count(), 1, "Enter on the chevron opens the menu");
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? "",
      ),
      "menuitem",
      `focus is on an item (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await menu.count(), 0, "Escape closes it");
    assert.equal(
      await chevron.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the chevron (focus is on ${await focused(page)})`,
    );
    await press(chevron);
    await settle(page);
    assert.equal(await menu.count(), 1, "a click opens it");
    await press(menu.locator("[role=menuitem]").first());
    await settle(page);
    assert.equal(await menu.count(), 0, "a click on an item closes it");
    return "Tab to the main half and Enter pressed it, Tab to the chevron and Enter opened its menu on an item, Escape closed it to the chevron, a click opened it and a click chose an item";
  },

  /**
   * A clearable Search (GAP-161): Tab to the field, Escape empties it and
   * takes the clear away, typing draws it again, and a click on it empties
   * the field and leaves the focus there.
   */
  async "search-clear"(page) {
    const field = controls(page, "input").first();
    const clear = controls(page, "button[aria-label='Clear search']");
    assert.equal(
      await clear.count(),
      1,
      "the field holding text draws its clear",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the field (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await field.inputValue(), "", "Escape empties the field");
    assert.equal(await clear.count(), 0, "the empty field draws no clear");
    await page.keyboard.type("Gate 4");
    await settle(page);
    assert.equal(await clear.count(), 1, "typing draws the clear again");
    await press(clear);
    await settle(page);
    assert.equal(await field.inputValue(), "", "the clear empties the field");
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `the clear hands focus back to the field (focus is on ${await focused(page)})`,
    );
    return "Tab to the field, Escape emptied it, typing drew the clear again, and the clear emptied it with focus kept in the field";
  },

  /**
   * SearchBar (SDK S3): Tab reaches the field, typing draws the clear, Tab
   * reaches the clear, which draws a focus, and Enter, Space and a click on
   * it each empty the field, take the clear away and hand focus back to the
   * field.
   */
  async "search-bar"(page) {
    const field = controls(page, "input").first();
    const clear = controls(page, "button[aria-label='Clear search']");
    const onField = () => field.evaluate((el) => el === document.activeElement);
    assert.equal(await clear.count(), 0, "the empty field draws no clear");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await onField(),
      true,
      `Tab reaches the field (focus is on ${await focused(page)})`,
    );
    for (const by of ["Enter", "Space", "click"]) {
      await page.keyboard.type("Gate 4");
      await settle(page);
      assert.equal(
        await field.inputValue(),
        "Gate 4",
        "the field holds what was typed",
      );
      assert.equal(await clear.count(), 1, "typing draws the clear");
      if (by === "click") await press(clear);
      else {
        const rest = await lookOf(clear);
        await page.keyboard.press("Tab");
        await settle(page);
        assert.equal(
          await clear.evaluate((el) => el === document.activeElement),
          true,
          `Tab goes from the field to its clear (focus is on ${await focused(page)})`,
        );
        assert(
          !same(await lookOf(clear), rest),
          "the clear draws no focus: its look is the same focused and at rest",
        );
        await page.keyboard.press(by);
      }
      await settle(page);
      assert.equal(await field.inputValue(), "", `${by} empties the field`);
      assert.equal(await clear.count(), 0, `${by} takes the clear away`);
      assert.equal(
        await onField(),
        true,
        `${by} on the clear hands focus back to the field (focus is on ${await focused(page)})`,
      );
    }
    return "Tab to the field, typed, and Enter, Space and a click on its clear each emptied it with focus back in the field";
  },

  /**
   * SearchBar with a button after it in its row (`trailing`, AISearchButton,
   * SDK S3), however narrow the row: the button stands on the bar's line, Tab
   * reaches the field, which keeps what is typed, then the button, pressed.
   * The story gives the bar no value, as React's gives it none, so the bar
   * draws no clear and the button is the field's next stop.
   */
  async "search-row"(page) {
    const field = controls(page, "input").first();
    const buttons = controls(page, "button");
    assert.equal(await buttons.count(), 1, "the row draws one button");
    const bar = await field.locator("..").boundingBox();
    const own = await buttons.first().boundingBox();
    assert(
      Math.abs(bar.y + bar.height / 2 - (own.y + own.height / 2)) <= 1,
      `the button stands on the bar's line (the bar's middle is at ${bar.y + bar.height / 2}, the button's at ${own.y + own.height / 2})`,
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the field (focus is on ${await focused(page)})`,
    );
    await page.keyboard.type("Gate 4");
    await settle(page);
    assert.equal(
      await field.inputValue(),
      "Gate 4",
      "the field keeps what was typed",
    );
    assert.equal(
      await buttons.count(),
      1,
      "a bar given no value draws no clear",
    );
    await page.keyboard.press("Tab");
    const name = await pressButton(page, buttons.first(), { tabbed: true });
    return `one line; Tab to the field, typed, then Tab to ${name}, pressed`;
  },

  /**
   * A SearchBar disabled and one read only (decision 267), each holding a
   * query: Tab passes the disabled bar, reaches the read-only field, whose
   * query no key changes, and leaves the story after it, since its clear is
   * inert; a press on either clear reaches nothing and keeps the query.
   */
  async "search-bar-held"(page) {
    const [disabled, readOnly] = await controls(page, "input").all();
    const clears = await controls(page, "button").all();
    assert.equal(clears.length, 2, "each bar draws its clear");
    const queries = async () => [
      await disabled.inputValue(),
      await readOnly.inputValue(),
    ];
    const held = await queries();
    assert(
      held.every((query) => query.length > 0),
      "each bar holds a query",
    );
    const left = await standInAfterStory(page);
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await readOnly.evaluate((el) => el === document.activeElement),
      true,
      `Tab passes the disabled bar to the read-only field (focus is on ${await focused(page)})`,
    );
    // No Backspace: in a read-only field WebKit goes back a page on it.
    await page.keyboard.type("4");
    await settle(page);
    assert.deepEqual(await queries(), held, "no key changes the query");
    await page.keyboard.press("Tab");
    await settle(page);
    const on = await focused(page);
    assert.equal(
      await left(),
      true,
      `Tab leaves the read-only bar past its inert clear (focus is on ${on})`,
    );
    for (const clear of clears) {
      assert.equal(await clear.isDisabled(), true, "the clear is disabled");
      const before = await clicks(page);
      const box = await clear.boundingBox();
      await pressAt(page, box.x + box.width / 2, box.y + box.height / 2);
      await settle(page);
      const landed = await page.evaluate(
        (from) => window.__kozmosVue.clicks.slice(from),
        before,
      );
      assert(
        !landed.some((target) => target.includes("button.")),
        `a press on an inert clear reaches it (${landed.join("; ")})`,
      );
      assert.deepEqual(await queries(), held, "a press keeps the query");
    }
    return "Tab passed the disabled bar to the read-only field and left past its clear; no key and no press on either clear changed a query";
  },

  /**
   * BrowseCategoriesPanel (SDK S3): Tab reaches the search field in its
   * header, then every category's tile in reading order, each pressed and
   * hovered. The tiles' box scrolls only when they are taller than the
   * panel, which no story's are, so no stop is the box's own.
   */
  async "browse-categories"(page) {
    const field = controls(page, "input").first();
    const tiles = await controls(page, "li button").all();
    assert(tiles.length > 1, "the story draws more than one tile");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await field.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the search field first (focus is on ${await focused(page)})`,
    );
    for (const tile of tiles) {
      await page.keyboard.press("Tab");
      await settle(page);
      await pressButton(page, tile, { tabbed: true });
      await tile.focus();
    }
    return `Tab to the search field, then ${tiles.length} tiles, Tab after Tab in reading order, each pressed and hovered`;
  },

  async popover(page) {
    const trigger = controls(page, "button").first();
    const panel = page.locator("[role=dialog]");
    const whole = await arriving(page, "[role=dialog]");
    await press(trigger);
    await settle(page);
    assert.equal(await panel.count(), 1, "a click opens it");
    await whole("the panel");
    const gone = await leaving(page, "[role=dialog]");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await panel.count(), 0, "Escape closes it");
    await gone("the panel");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    await press(trigger);
    await settle(page);
    assert.equal(await panel.count(), 1, "a click opens it again");
    await pressAt(page, 2, 2);
    await settle(page);
    assert.equal(await panel.count(), 0, "a click outside closes it");
    return "a click opened it, Escape closed it to its trigger, a click outside closed it";
  },

  /**
   * A popover the story draws open as it arrives (FloorSelector's column,
   * SDK S2): focus is inside it, on what it opened on; Escape closes it to
   * its trigger, the story's first button; a click opens it again and a
   * click outside closes it.
   */
  async "popover-open"(page) {
    const trigger = controls(page, "button").first();
    const panel = page.locator("[role=dialog]");
    assert.equal(await panel.count(), 1, "the story draws it open");
    assert.equal(
      await panel.evaluate((el) => el.contains(document.activeElement)),
      true,
      `focus is inside it (focus is on ${await focused(page)})`,
    );
    const gone = await leaving(page, "[role=dialog]");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await panel.count(), 0, "Escape closes it");
    await gone("the panel");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    const whole = await arriving(page, "[role=dialog]");
    await press(trigger);
    await settle(page);
    assert.equal(await panel.count(), 1, "a click opens it again");
    await whole("the panel");
    await pressAt(page, 2, 2);
    await settle(page);
    assert.equal(await panel.count(), 0, "a click outside closes it");
    return "drawn open with focus inside, Escape closed it to its trigger, a click opened it, a click outside closed it";
  },

  /**
   * LanguageSwitcher (decision 70, SDK S2): Tab reaches its trigger, Enter
   * opens the list with focus on a row, ArrowDown and Enter ask for the next
   * language and close the list with focus back on the trigger, which still
   * names the committed language: the host commits a change, never the
   * control. A click opens the list again and Escape closes it. A button
   * after the trigger (a failure's Retry) is reached by Tab and pressed.
   */
  async "language-switcher"(page) {
    const trigger = controls(page, "[role=combobox]").first();
    const list = page.locator("[role=listbox]");
    const words = async () => (await trigger.textContent()).trim();
    const committed = await words();
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the trigger (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 1, "Enter opens the list");
    assert.equal(
      await page.evaluate(
        () => document.activeElement?.getAttribute("role") ?? "",
      ),
      "option",
      `the open list has focus on a row (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const row = await page.evaluate(() =>
      document.activeElement?.textContent?.trim(),
    );
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 0, "Enter on a row closes the list");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `the request hands focus back to the trigger (focus is on ${await focused(page)})`,
    );
    assert.equal(
      await words(),
      committed,
      `the trigger still names ${committed}: the host commits ${row}, never the control`,
    );
    await press(trigger);
    await settle(page);
    assert.equal(await list.count(), 1, "a click opens the list");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes it");
    const after = controls(page, "button:not([role=combobox])");
    let retried = "";
    if (await after.count()) {
      await trigger.focus();
      await page.keyboard.press("Tab");
      const name = await pressButton(page, after.first(), { tabbed: true });
      retried = `, then Tab on to ${name}, pressed`;
    }
    return `Tab to the trigger, Enter to open, ArrowDown and Enter to ask for ${row} with ${committed} kept, a click to open and Escape${retried}`;
  },

  /**
   * LanguageSwitcher while the host applies a choice: the trigger keeps
   * focus, so Tab reaches it, announced unavailable (aria-disabled), and
   * neither a key nor a press opens the list; the status says the wait.
   */
  async "language-switcher-pending"(page) {
    const trigger = controls(page, "[role=combobox]").first();
    const list = page.locator("[role=listbox]");
    assert.equal(
      await trigger.getAttribute("aria-disabled"),
      "true",
      "the trigger is announced unavailable",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the pending trigger (focus is on ${await focused(page)})`,
    );
    for (const key of ["Enter", "Space", "ArrowDown"]) {
      await page.keyboard.press(key);
      await settle(page);
      assert.equal(await list.count(), 0, `${key} opens nothing while pending`);
    }
    // By its place: Playwright waits for an aria-disabled trigger to be
    // enabled before it clicks it, as select-disabled presses its trigger.
    const box = await trigger.boundingBox();
    await pressAt(page, box.x + box.width / 2, box.y + box.height / 2);
    await settle(page);
    assert.equal(await list.count(), 0, "a press opens nothing while pending");
    const status = (
      await controls(page, "[role=status]").first().textContent()
    ).trim();
    assert(status.length > 0, "the status says the wait");
    return `Tab to the pending trigger, Enter, Space, ArrowDown and a press open nothing; the status says "${status}"`;
  },

  /**
   * GAP-190: a step anchored to "Add desk", a plain button: no popover
   * attributes on it; "Got it" closes the step, "Show the step" opens it, and
   * Escape closes it, focus back on what opened it.
   */
  async "popover-anchored"(page) {
    const step = page.locator('[role=dialog][aria-label="Step 2 of 5"]');
    const desk = controls(page, "button").filter({ hasText: "Add desk" });
    assert.equal(await step.count(), 1, "the step is drawn open");
    for (const attribute of ["aria-haspopup", "aria-expanded", "aria-controls"])
      assert.equal(
        await desk.getAttribute(attribute),
        null,
        `Add desk carries no ${attribute}`,
      );
    await press(step.getByRole("button", { name: "Got it" }));
    await settle(page);
    assert.equal(await step.count(), 0, "Got it closes the step");
    const show = controls(page, "button").filter({ hasText: "Show the step" });
    // From the keyboard: WebKit gives a pressed button no focus, and a step
    // opened with nothing focused gives focus to its anchor as it closes.
    await show.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await step.count(), 1, "Show the step opens it");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await step.count(), 0, "Escape closes it");
    assert.equal(
      await show.evaluate((el) => el === document.activeElement),
      true,
      `focus goes back to what opened it (focus is on ${await focused(page)})`,
    );
    return "plain anchor, Got it closed the step, Show the step opened it, Escape closed it back to Show the step";
  },

  /**
   * A tour's step (GAP-188): drawn open (Default opens from "Start the
   * tour"), a non-modal dialog named by its title, with focus in it, on
   * Next or on the card; the cut-out lit beside it. With a Close, Escape
   * closes it; with none (the welcome card), Escape leaves it open.
   */
  /**
   * InactivityPrompt (decision 354): left alone for three seconds it asks,
   * with the focus on the button that keeps the screen; the seconds go down
   * under words that stay where they are; and the button, Escape and "Start
   * over" each close it and say why.
   */
  async "inactivity-prompt"(page) {
    const start = page.locator("#storybook-root button");
    const said = page.locator("#storybook-root [role=status]");
    const asks = page.getByRole("dialog", { name: "Still there?" });
    const ask = async () => {
      await press(start);
      await settle(page);
      assert.equal(await asks.count(), 0, "it waits before it asks");
      await asks.waitFor({ timeout: 6000 });
      await settle(page);
      assert.equal(
        await asks
          .getByRole("button", { name: "Continue" })
          .evaluate((button) => button === document.activeElement),
        true,
        `the focus is on the button that keeps the screen, not on ${await focused(page)}`,
      );
    };
    await ask();
    const words = asks.getByText("Starting over in");
    const before = [await words.textContent(), await words.boundingBox()];
    await page.waitForFunction(
      (text) =>
        !document.querySelector("[role=dialog]")?.textContent.includes(text),
      before[0],
    );
    const after = [await words.textContent(), await words.boundingBox()];
    assert.equal(after[1].height, before[1].height, "its words stay one line");
    await press(asks.getByRole("button", { name: "Continue" }));
    await settle(page);
    assert.equal(await asks.count(), 0, "its button closes it");
    assert.equal(await said.textContent(), "Someone is still there.");
    await ask();
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await asks.count(), 0, "Escape closes it");
    assert.equal(await said.textContent(), "Someone is still there.");
    await ask();
    await press(asks.getByRole("button", { name: "Start over" }));
    await settle(page);
    assert.equal(await asks.count(), 0, "so does Start over");
    assert.equal(await said.textContent(), "Started over: they asked to.");
    return `asked three times after three seconds, "${before[0]}" then "${after[0]}"; kept by its button and by Escape, started over by the other`;
  },
  /** On a route: open from the start, in its own words. */
  async "inactivity-prompt-on-a-route"(page) {
    const asks = page.getByRole("dialog", { name: "Still there?" });
    await asks.waitFor();
    await settle(page);
    const text = await asks.innerText();
    assert.match(text, /This route closes in 5 minutes\./);
    await press(asks.getByRole("button", { name: "Keep this route" }));
    await settle(page);
    assert.equal(await asks.count(), 0, "its button closes it");
    assert.equal(
      await page.locator("#storybook-root [role=status]").textContent(),
      "Someone is still there.",
    );
    return "asks from the start, in the route's words; its button keeps it";
  },

  /**
   * OnScreenKeyboard (decision 354): a tap types at the caret of the field,
   * which keeps the focus, in every alphabet the story has; Delete takes the
   * character back; the keys turn to signs and back with Delete where it was;
   * and the keyboard is one stop for Tab.
   */
  async "on-screen-keyboard"(page) {
    const field = page.locator("#storybook-root input").first();
    const keyboard = page.locator(".kozmos-keyboard");
    const key = (row, place) =>
      keyboard
        .locator(".kozmos-keyboard-row")
        .nth(row)
        .locator("button")
        .nth(place);
    const start = await field.inputValue();
    await field.focus();
    await field.evaluate((input) =>
      input.setSelectionRange(input.value.length, input.value.length),
    );
    const typed = [];
    const has = async (want) => {
      await settle(page);
      assert.equal(await field.inputValue(), want, `the field after ${typed}`);
      assert.equal(
        await field.evaluate((input) => input === document.activeElement),
        true,
        `the field keeps the focus (it is on ${await focused(page)})`,
      );
    };
    const remove = keyboard
      .locator(".kozmos-keyboard-row")
      .nth(2)
      .locator("button")
      .last();
    const language = key(3, 0);
    const alphabets =
      (await keyboard.locator("button svg").count()) > 1 ? 3 : 1;
    for (let i = 0; i < alphabets; i++) {
      const letter = await key(0, 1).textContent();
      await press(key(0, 1));
      typed.push(letter);
      await has(start + letter);
      const before = await remove.boundingBox();
      await press(key(2, 0));
      await has(start + letter);
      assert.equal(
        await key(0, 0).textContent(),
        "1",
        "its keys turn to signs",
      );
      const after = await remove.boundingBox();
      assert(
        Math.abs(before.x - after.x) < 0.6 &&
          Math.abs(before.width - after.width) < 0.6,
        `Delete stays under the finger: ${before.x} then ${after.x}`,
      );
      await press(key(2, 0));
      await press(remove);
      typed.push("Delete");
      await has(start);
      if (alphabets > 1) {
        await press(language);
        typed.push("the next alphabet");
        await has(start);
      }
    }
    await keyboard.locator("button").first().focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    const second = await key(0, 1).textContent();
    assert.equal(
      await field.inputValue(),
      start + second,
      "Enter on a key types it",
    );
    assert.equal(
      await keyboard.locator('button[tabindex="0"]').count(),
      1,
      "one stop for Tab",
    );
    return `${typed.join(", ")}, in the field, which keeps the focus; one stop for Tab`;
  },

  /**
   * SearchMatchList (decision 354): every match that can be reached is a
   * button, Tab after Tab from the first, and one that cannot is no stop. The
   * first draws its focus and its hover, and fires one click for Enter, Space
   * and a press.
   */
  async "search-match-list"(page) {
    const matches = await controls(page, "button:not([disabled])").all();
    assert(matches.length > 0, "the story draws a match");
    await focusStart(page);
    let did;
    for (const [index, match] of matches.entries()) {
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(
        await match.evaluate((el) => el === document.activeElement),
        true,
        `Tab ${index + 1} reaches match ${index + 1} (focus is on ${await focused(page)})`,
      );
      if (index === 0) {
        did = await pressButton(page, match, { tabbed: true });
        await match.focus();
      }
    }
    await away(page);
    const none = await controls(page, "button[disabled]").count();
    return `${matches.length} match(es), Tab after Tab${none ? ` (${none} that cannot be reached, no stop)` : ""}; ${did} pressed and hovered`;
  },

  /**
   * SearchMatchList over a kiosk's keyboard: as letters come and go the
   * matches change and the keys stay where they are, and a match that is
   * pressed is told to the app.
   */
  async "search-match-list-and-keyboard"(page) {
    const field = page.locator("#storybook-root input").first();
    const matches = page.locator(".kozmos-match");
    const rows = page.locator(".kozmos-keyboard-row");
    const letter = rows.nth(0).locator("button").nth(0);
    const remove = rows.nth(2).locator("button").last();
    const top = async () => (await letter.boundingBox()).y;
    const at = await top();
    const names = () => matches.locator(".kozmos-match-name").allTextContents();
    const first = await names();
    assert(first.length > 0, "the story starts with matches");
    await field.focus();
    await press(letter);
    await settle(page);
    assert.deepEqual(await names(), [], "nothing matches after another letter");
    assert.equal(
      await page.locator(".kozmos-matches-none").isVisible(),
      true,
      "it says that nothing matches",
    );
    assert(Math.abs((await top()) - at) < 0.6, "the keys stay with none");
    await press(remove);
    await settle(page);
    assert.deepEqual(await names(), first, "the matches come back");
    assert(Math.abs((await top()) - at) < 0.6, "the keys stay with them");
    await press(matches.first());
    await settle(page);
    assert.equal(
      await field.inputValue(),
      first[0],
      "the app hears which was pressed",
    );
    return `none, then ${first.length} match(es) again over keys that stay; ${first[0]} pressed`;
  },

  /**
   * Hotspot (GAP-324): a dot on the control's top corner at the line's end,
   * hidden from readers, that rests with a still circle, ripples once more
   * when the control is hovered or focused, and leaves the press to it.
   */
  async hotspot(page) {
    const layer = page.locator(".kozmos-hotspot");
    const dot = layer.locator(".kozmos-hotspot-dot");
    const control = controls(page, "button").nth(1);
    assert.equal(await layer.count(), 1, "one dot is drawn");
    assert.equal(await layer.getAttribute("aria-hidden"), "true");
    const middle = async () => {
      const [mark, box] = [
        await dot.boundingBox(),
        await control.boundingBox(),
      ];
      const rtl = await control.evaluate(
        (el) => getComputedStyle(el).direction === "rtl",
      );
      return {
        x: mark.x + mark.width / 2 - (rtl ? box.x : box.x + box.width),
        y: mark.y + mark.height / 2 - box.y,
      };
    };
    const { x, y } = await middle();
    assert(Math.abs(x) < 0.6 && Math.abs(y) < 0.6, `on the corner: ${x}, ${y}`);
    const ripples = () => dot.getAttribute("data-ripples");
    const finish = async () => {
      await dot.evaluate((mark) => {
        for (const ripple of mark.getAnimations({ subtree: true }))
          ripple.finish();
      });
      await settle(page);
    };
    await finish();
    assert.equal(await ripples(), null, "it rests after three ripples");
    assert.equal(
      await dot.evaluate((mark) => getComputedStyle(mark, "::before").opacity),
      "0.25",
      "the still circle is drawn",
    );
    const moves = await page.evaluate(
      () => !matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.equal(
      await control.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the control, and never the dot (focus is on ${await focused(page)})`,
    );
    assert.equal(
      await ripples(),
      moves ? "1" : null,
      "focus asks for one more",
    );
    await finish();
    await control.hover();
    assert.equal(
      await ripples(),
      moves ? "1" : null,
      "hover asks for one more",
    );
    await finish();
    return `a dot on the control's corner, ${moves ? "one ripple more on focus and on hover" : "still, motion reduced"}`;
  },

  async "tour-step"(page) {
    const step = page.locator("[role=dialog].kozmos-tour-step");
    if ((await step.count()) === 0) {
      const start = controls(page, "button").filter({
        hasText: "Start the tour",
      });
      await start.focus();
      await page.keyboard.press("Enter");
      await settle(page);
    }
    assert.equal(await step.count(), 1, "the step is drawn open");
    const title = await step.evaluate(
      (card) =>
        document.getElementById(card.getAttribute("aria-labelledby") ?? "")
          ?.textContent,
    );
    assert(title, "the step is named by its title");
    assert.equal(
      await step.evaluate((card) => card.contains(document.activeElement)),
      true,
      `focus is in the step (focus is on ${await focused(page)})`,
    );
    assert.equal(
      await page.locator(".kozmos-tour-step-backdrop").count(),
      1,
      "the cut-out's dim is drawn beside it",
    );
    const closes = (await step.locator(".kozmos-tour-step-close").count()) > 0;
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(
      await step.count(),
      closes ? 0 : 1,
      closes ? "Escape closes it" : "with no Close, Escape leaves it open",
    );
    return `open, named "${title}", focus in it; Escape ${closes ? "closed it" : "left it open (no Close)"}`;
  },

  /**
   * Toasts (Radix's, drawn by hand): drawn open, or shown from the story's
   * first button (Show Toast, or toast()); F8 moves focus to the list, Tab
   * to the newest toast, and Escape closes it, the others staying.
   */
  async toast(page) {
    const toasts = page.locator("[role=region] ol > li");
    if ((await toasts.count()) === 0) {
      const first = controls(page, "button").first();
      await first.focus();
      await page.keyboard.press("Enter");
      await settle(page);
    }
    const before = await toasts.count();
    assert(before > 0, "a toast is shown");
    await page.keyboard.press("F8");
    await settle(page);
    assert.equal(
      await page.evaluate(
        () =>
          document.activeElement?.closest("[role=region]") !== null &&
          document.activeElement?.tagName === "OL",
      ),
      true,
      `F8 moves focus to the toasts (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await page.evaluate(
        () =>
          document.activeElement ===
          document.querySelector("[role=region] ol > li:last-of-type"),
      ),
      true,
      `Tab moves to the newest toast (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    await page.waitForFunction(
      (count) =>
        document.querySelectorAll("[role=region] ol > li[data-state=open]")
          .length ===
        count - 1,
      before,
    );
    return `${before} shown, F8 to the list, Tab to the newest, Escape closed it`;
  },

  /** A popover beside a rect on a map: drawn open, beside the map, with no anchor element. */
  async "popover-rect"(page) {
    const hint = page.locator('[role=dialog][aria-label="Reception desk"]');
    assert.equal(await hint.count(), 1, "the hint is drawn open");
    const map = await controls(page, ".bg-muted").first().boundingBox();
    const box = await hint.boundingBox();
    assert(
      box.x + box.width > map.x &&
        box.x < map.x + map.width &&
        box.y + box.height <= map.y + map.height * 0.6 + 1,
      "the hint sits above the point on the map",
    );
    return "open above its point on the map, beside no element";
  },

  /**
   * A Tooltip: the pointer resting on its trigger opens it, Escape closes it;
   * Tab onto the trigger opens it at once and describes the trigger by it.
   */
  async tooltip(page) {
    const trigger = controls(page, "button").first();
    const tip = page.locator("[role=tooltip]");
    if (PHONE) skip("the pointer resting on the trigger", NO_HOVER);
    else {
      const box = await trigger.boundingBox();
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.waitForTimeout(900);
      await settle(page);
      assert.equal(await tip.count(), 1, "resting on the trigger opens it");
      await page.keyboard.press("Escape");
      await settle(page);
      assert.equal(await tip.count(), 0, "Escape closes it");
      await away(page);
    }
    await focusStart(page);
    const drawn = "[data-side]:has([role=tooltip])";
    const whole = await arriving(page, drawn);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(await tip.count(), 1, "Tab onto the trigger opens it");
    await whole("the tooltip");
    const describedBy = await trigger.getAttribute("aria-describedby");
    assert.equal(
      await page.evaluate(
        (id) => document.getElementById(id)?.getAttribute("role"),
        describedBy,
      ),
      "tooltip",
      "the trigger is described by the tooltip",
    );
    const gone = await leaving(page, drawn);
    await page.keyboard.press("Escape");
    await settle(page);
    await gone("the tooltip");
    return PHONE
      ? "Tab opened it, describing the trigger"
      : "the pointer resting opened it, Escape closed it; Tab opened it, describing the trigger";
  },

  /**
   * Wave V2's reason for porting the overlays together: a native Select in a
   * native overlay. The overlay opens from "Open"; a click opens the Select
   * and a click on a row chooses it, the overlay staying open; Enter opens
   * the list again and Escape closes it alone; the next Escape closes the
   * overlay.
   */
  async "layers-select"(page) {
    const hosts = page.locator("[role=dialog]");
    await openHost(page);
    const before = await hosts.count();
    const field = page.locator("button[role=combobox]");
    const list = page.locator("[role=listbox]");
    await press(field);
    await settle(page);
    assert.equal(await list.count(), 1, "a click opens the Select's list");
    await press(list.locator("[role=option]").filter({ hasText: "Banana" }));
    await settle(page);
    assert.equal(await list.count(), 0, "a click on a row closes the list");
    assert.equal(
      (await field.textContent()).trim(),
      "Banana",
      "the click chose Banana",
    );
    assert.equal(await hosts.count(), before, "the overlay stays open");
    await field.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 1, "Enter opens the list again");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes the list");
    assert.equal(await hosts.count(), before, "and leaves the overlay open");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(
      await overlayCount(page),
      0,
      "the next Escape closes the overlay",
    );
    return "opened the overlay, chose Banana with the pointer, Escape closed the list then the overlay";
  },

  /**
   * A native Combobox in a native overlay: its popup takes the pointer (a
   * modal's body turns pointer events off), a click on a row chooses it and
   * the overlay stays open; Escape closes the popup alone, the next one the
   * overlay.
   */
  async "layers-combobox"(page) {
    const hosts = page.locator("[role=dialog]");
    await openHost(page);
    const before = await hosts.count();
    const field = page.locator("input[role=combobox]");
    const list = page.locator("[role=listbox]");
    await press(field);
    await settle(page);
    assert.equal(await list.count(), 1, "a click on the field opens its list");
    await press(list.locator("[role=option]").filter({ hasText: "Banana" }));
    await settle(page);
    assert.equal(await field.inputValue(), "Banana", "the click chose Banana");
    assert.equal(await hosts.count(), before, "the overlay stays open");
    await field.focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(await list.count(), 1, "ArrowDown opens the list again");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes the list");
    assert.equal(await hosts.count(), before, "and leaves the overlay open");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(
      await overlayCount(page),
      0,
      "the next Escape closes the overlay",
    );
    return "opened the overlay, chose Banana with the pointer in the popup, Escape closed the popup then the overlay";
  },

  /**
   * A Tooltip on a button in a Dialog: Tab onto the button opens it; Escape
   * closes the tooltip alone, the next one the Dialog.
   */
  async "layers-tooltip"(page) {
    await openHost(page);
    const tip = page.locator("[role=tooltip]");
    const button = page
      .locator("[role=dialog] button")
      .filter({ hasText: "Add to library" });
    // Focus in the Dialog moves to the button from the keyboard.
    await button.focus();
    for (let i = 0; i < 4 && !(await tip.count()); i++) {
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await settle(page);
    }
    assert.equal(await tip.count(), 1, "the button's tooltip opens on focus");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await tip.count(), 0, "Escape closes the tooltip");
    assert.equal(await overlayCount(page), 1, "and leaves the Dialog open");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(
      await overlayCount(page),
      0,
      "the next Escape closes the Dialog",
    );
    return "the tooltip opened on focus in the Dialog, Escape closed it, then the Dialog";
  },
  /**
   * A month grid, one day chosen (Calendar, wave V5): Tab reaches its one
   * stop, a day; the arrow that reads forward in the page's direction moves
   * a day on (ArrowLeft right to left), ArrowDown a week; Enter chooses the
   * day it reached unless the product closed it; Page Down shows the next
   * month with focus on the same date; the previous month's button shows
   * this month again.
   */
  async calendar(page) {
    return calendarSteps(page, { range: false });
  },

  /**
   * A range in a month grid (Calendar, wave V5): the keyboard as
   * `calendar`'s, then a click starts the range, the pointer over a later
   * day draws the days between, and a click there ends it, every day of it
   * chosen.
   */
  async "calendar-range"(page) {
    return calendarSteps(page, { range: true });
  },

  /**
   * A date field (DatePicker, wave V5). Where the browser's picker button
   * gives way (Chromium, WebKit), its button opens Kozmos's calendar, modal,
   * focus on a day; Escape closes it, focus back on the button; Alt+Down
   * Arrow in the field opens it again, ArrowRight and Enter choose the next
   * day, which the field then holds, closing it with focus on the button.
   * Firefox's field is its own: no button is drawn, and Tab reaches it.
   */
  async "date-picker"(page) {
    const field = controls(page, "input[type=date]").first();
    const trigger = controls(page, ".kozmos-date-picker-trigger").first();
    if (!(await trigger.count())) return browserDateField(page, field);
    await inkOfItsValue(field);
    const panel = page.locator("[role=dialog]");
    await trigger.click();
    await settle(page);
    assert.equal(
      await panel.count(),
      1,
      "a click on its button opens the calendar",
    );
    assert.equal(
      await focusedDay(page),
      await page.evaluate(() => {
        const now = new Date();
        return new Date(
          Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
        )
          .toISOString()
          .slice(0, 10);
      }),
      `an empty field's calendar opens on today (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await panel.count(), 0, "Escape closes it");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the button (focus is on ${await focused(page)})`,
    );
    await field.focus();
    await page.keyboard.press("Alt+ArrowDown");
    await settle(page);
    assert.equal(
      await panel.count(),
      1,
      "Alt+Down Arrow in the field opens it",
    );
    await page.keyboard.press("ArrowRight");
    await settle(page);
    const day = await focusedDay(page);
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await panel.count(), 0, "Enter on a day closes it");
    assert.equal(await field.inputValue(), day, `the field holds ${day}`);
    await inkOfItsValue(field);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `a choice hands focus back to the button (focus is on ${await focused(page)})`,
    );
    return `its button opened the calendar on today, Escape closed it to the button, Alt+Down Arrow opened it, ArrowRight and Enter put ${day} in the field and closed it to the button`;
  },

  /**
   * A date field drawn open (DatePicker's Open, wave V5): Kozmos's calendar
   * is open on the field's day, which has focus, and Escape closes it to
   * the field's button. Firefox's field is its own, holding the day.
   */
  async "date-picker-open"(page) {
    const field = controls(page, "input[type=date]").first();
    const trigger = controls(page, ".kozmos-date-picker-trigger").first();
    const value = await field.inputValue();
    if (!(await trigger.count())) return browserDateField(page, field);
    return openOnItsDay(page, trigger, value, "the field's day");
  },

  /**
   * A range's fields (DateRangePicker, wave V5). Where the browser's picker
   * button gives way, the start field's button opens one calendar for the
   * range; a click on a day starts it and a click on a later day ends it,
   * filling both fields and closing it with focus back on that button.
   * Firefox's fields are its own: Tab reaches each in turn.
   */
  async "date-range-picker"(page) {
    const fields = controls(page, "input[type=date]");
    const trigger = controls(page, ".kozmos-date-picker-trigger").first();
    if (!(await trigger.count())) {
      await browserDateField(page, fields.first());
      // Firefox's date field stops Tab at each of its segments, a month,
      // a day and a year, before the next field.
      const atEnd = () =>
        fields.nth(1).evaluate((el) => el === document.activeElement);
      for (let i = 0; i < 4 && !(await atEnd()); i++) {
        await page.keyboard.press("Tab");
        await settle(page);
      }
      assert.equal(
        await fields.nth(1).evaluate((el) => el === document.activeElement),
        true,
        `Tab goes on to the end field (focus is on ${await focused(page)})`,
      );
      return "the browser's own fields: Tab reaches the start, then, past its segments, the end";
    }
    await inkOfItsValue(fields.nth(0));
    await inkOfItsValue(fields.nth(1));
    const panel = page.locator("[role=dialog]");
    await trigger.click();
    await settle(page);
    assert.equal(
      await panel.count(),
      1,
      "the start field's button opens the calendar",
    );
    const days = panel.locator("[data-day]:not([aria-disabled])");
    const first = await days.nth(3).getAttribute("data-day");
    const last = await days.nth(9).getAttribute("data-day");
    await days.nth(3).click();
    await settle(page);
    assert.equal(
      await fields.first().inputValue(),
      first,
      `the first day chosen starts the range: ${first}`,
    );
    assert.equal(await panel.count(), 1, "the calendar stays open for the end");
    await panel.locator(`[data-day="${last}"]`).click();
    await settle(page);
    assert.equal(await panel.count(), 0, "the second day closes it");
    assert.deepEqual(
      [await fields.nth(0).inputValue(), await fields.nth(1).inputValue()],
      [first, last],
      "both fields hold the range",
    );
    await inkOfItsValue(fields.nth(0));
    await inkOfItsValue(fields.nth(1));
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `focus goes back to the button it opened from (focus is on ${await focused(page)})`,
    );
    return `the start's button opened the calendar, a click started the range on ${first}, a click ended it on ${last}, both fields filled, focus back on the button`;
  },

  /**
   * A range drawn open (DateRangePicker's Open and OneMonth, wave V5): the
   * calendar is open on the start's day, which has focus, and Escape closes
   * it to the start field's button. Firefox's fields are its own.
   */
  async "date-range-picker-open"(page) {
    const fields = controls(page, "input[type=date]");
    const trigger = controls(page, ".kozmos-date-picker-trigger").first();
    const start = await fields.first().inputValue();
    if (!(await trigger.count())) return browserDateField(page, fields.first());
    // Drawn open, the panel keeps 8 from the window's edges, as the field
    // popups do: on a phone a range's two months are wider than the
    // window, and the panel narrows to the room left, never touching an
    // edge (DATE_PICKER_COLLISION_PADDING).
    const room = await page
      .locator(".kozmos-date-picker-panel")
      .evaluate((panel) => {
        const box = panel.getBoundingClientRect();
        return {
          start: box.left,
          end: document.documentElement.clientWidth - box.right,
        };
      });
    assert(
      room.start >= 7.5 && room.end >= 7.5,
      `the panel keeps 8 from the window's edges (${room.start.toFixed(1)} at the left, ${room.end.toFixed(1)} at the right)`,
    );
    return openOnItsDay(page, trigger, start, "the start's day");
  },

  /**
   * A time field (TimePicker, wave V5): its button opens the list of times,
   * focus in it; ArrowDown and Enter choose a time, which the field then
   * holds, closing the list with focus back on the button; Escape closes it
   * again opened, changing nothing.
   */
  async "time-picker"(page) {
    const field = controls(page, "input[type=time]").first();
    const trigger = controls(page, ".kozmos-date-picker-trigger").first();
    const list = page.locator("[role=listbox]");
    await inkOfItsValue(field);
    await trigger.click();
    await settle(page);
    assert.equal(await list.count(), 1, "a click on its button opens the list");
    assert.equal(
      await list.evaluate((el) => el === document.activeElement),
      true,
      `focus moves into the list (focus is on ${await focused(page)})`,
    );
    const before = await field.inputValue();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    const active = await list.getAttribute("aria-activedescendant");
    const label = (
      await page.locator(`[id="${active}"] .kozmos-option-label`).textContent()
    )?.trim();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await list.count(), 0, "Enter closes the list");
    const value = await field.inputValue();
    assert.match(value, /^\d\d:\d\d/, `the field holds ${label}'s time`);
    assert.notEqual(
      value,
      before,
      `the field holds ${label}'s time, not ${before || "nothing"}`,
    );
    await inkOfItsValue(field);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `a choice hands focus back to the button (focus is on ${await focused(page)})`,
    );
    await trigger.click();
    await settle(page);
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes it");
    assert.equal(await field.inputValue(), value, "and changes nothing");
    return `its button opened the list with focus in it, ArrowDown and Enter put ${value} in the field and closed it to the button, Escape closed it again`;
  },

  /**
   * A time field drawn open (TimePicker's Open, wave V5): the list is open
   * on the field's time, the list has focus, and Escape closes it to the
   * field's button.
   */
  async "time-picker-open"(page) {
    const field = controls(page, "input[type=time]").first();
    const trigger = controls(page, ".kozmos-date-picker-trigger").first();
    const list = page.locator("[role=listbox]");
    assert.equal(await list.count(), 1, "the list is drawn open");
    const value = await field.inputValue();
    assert.equal(
      await list.locator("[role=option][aria-selected=true]").count(),
      1,
      `the field's time, ${value}, is chosen in it`,
    );
    assert.equal(
      await list.evaluate((el) => el === document.activeElement),
      true,
      `the list has focus (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await list.count(), 0, "Escape closes it");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus to the button (focus is on ${await focused(page)})`,
    );
    return `open on ${value} with the list focused, Escape closed it to the button`;
  },

  /**
   * DynamicIsland's motion (GAP-293), driven by the story's `islandState`
   * arg as an app drives the prop: drawn still at its state's size; under
   * reduced motion (the suite's pages reduce it) a move is a cut, the old
   * layer gone at once; with motion, the island's width and height
   * transition on the motion tokens while the old layer stays drawn,
   * closed, leaving, and the new one enters, until the island rests at the
   * new size with one layer.
   */
  async "dynamic-island-motion"(page) {
    const read = () =>
      page.evaluate(() => {
        const island = document.querySelector(".kozmos-dynamic-island");
        const style = getComputedStyle(island);
        const box = island.getBoundingClientRect();
        const running = (el) =>
          el.getAnimations().filter((a) => a.playState === "running");
        const expanded = island.querySelector(
          ".kozmos-dynamic-island-expanded",
        );
        return {
          width: Math.round(box.width),
          height: Math.round(box.height),
          // What the expanded layer's content and its 16 above and below
          // come to, which the island follows from 84 to 160.
          content: expanded && expanded.getBoundingClientRect().height,
          duration: style.transitionDuration,
          timing: style.transitionTimingFunction,
          moving: running(island)
            .map((a) => a.transitionProperty)
            .filter((p) => p === "width" || p === "height")
            .sort(),
          layers: [
            ...island.querySelectorAll(".kozmos-dynamic-island-layer"),
          ].map((layer) => ({
            layer: /kozmos-dynamic-island-(compact|expanded|minimal)\b/.exec(
              layer.className,
            )[1],
            state: layer.dataset.state,
            animation: getComputedStyle(layer).animationName,
            running: running(layer).length,
          })),
        };
      });
    // The story's args, as Storybook's controls change them.
    const setState = (islandState) =>
      page.evaluate(async (islandState) => {
        const storyId = new URLSearchParams(location.search).get("id");
        window.__STORYBOOK_ADDONS_CHANNEL__.emit("updateStoryArgs", {
          storyId,
          updatedArgs: { islandState },
        });
        for (let i = 0; i < 2; i++)
          await new Promise((resolve) => requestAnimationFrame(resolve));
      }, islandState);
    // Apple's sizes (decision 240), rounded: compact 240 × 36.67; minimal
    // 36.67 tall and as wide as its content from 36.67 to 45 (the oval
    // story's two 16 glyphs 8 apart draw it 40); expanded the window less 22,
    // at most 408, and as tall as its layer's content from 84 to 160.
    const story = await page.evaluate(() =>
      new URLSearchParams(location.search).get("id"),
    );
    const inner = await page.evaluate(() => innerWidth);
    const size = (state, rest) =>
      ({
        compact: [240, 37],
        minimal: [story.endsWith("--minimal-oval") ? 40 : 37, 37],
        expanded: [
          Math.min(408, inner - 22),
          Math.round(Math.min(160, Math.max(84, rest.content))),
        ],
      })[state];
    const atRest = (rest, state) => {
      assert.deepEqual(
        [rest.width, rest.height],
        size(state, rest),
        `${state} rests at its size`,
      );
      assert.deepEqual(
        rest.layers.map(({ layer, state: s, running }) => [layer, s, running]),
        [[state, "open", 0]],
        `${state} draws its one layer, open and still`,
      );
    };

    const first = await read();
    const from = first.layers[0]?.layer;
    assert(from, "the island draws a layer");
    atRest(first, from);
    const to = from === "expanded" ? "compact" : "expanded";
    try {
      // The suite's pages reduce motion (stories.mjs): a move is a cut.
      await setState(to);
      const cut = await read();
      assert.equal(
        cut.duration,
        "0s",
        "under reduced motion the island has no transition",
      );
      assert.deepEqual(cut.moving, [], "under reduced motion nothing moves");
      atRest(cut, to);

      // With motion, back: the size moves on the tokens, and the old layer
      // leaves while the new one enters.
      await page.emulateMedia({ reducedMotion: "no-preference" });
      const still = await read();
      assert.equal(
        still.duration,
        "0.28s, 0.28s, 0.28s",
        "the island moves in the standard duration",
      );
      assert.equal(still.timing.split(", cubic").length, 3, "on three easings");
      assert.match(
        still.timing,
        /^cubic-bezier\(0\.34, 1\.56, 0\.64, 1\)/,
        "the emphasised easing",
      );
      // The motion is recorded as it starts, not sampled after the change:
      // a slow runner's first read can land after a 0.28s motion has ended
      // (CI, 5 Dec: a different case failed on each of two runs).
      await page.evaluate(() => {
        const island = document.querySelector(".kozmos-dynamic-island");
        const seen = { moved: [], layers: [] };
        window.__kozmosIslandMotion = seen;
        island.addEventListener("transitionrun", (event) => {
          if (event.target === island) seen.moved.push(event.propertyName);
        });
        island.addEventListener("animationstart", (event) => {
          const layer = event.target.closest(".kozmos-dynamic-island-layer");
          if (!layer) return;
          seen.layers.push([
            /kozmos-dynamic-island-(compact|expanded|minimal)\b/.exec(
              layer.className,
            )[1],
            layer.dataset.state,
          ]);
        });
      });
      await setState(from);
      await settle(page);
      const seen = await page.evaluate(() => window.__kozmosIslandMotion);
      assert.deepEqual(
        [...new Set(seen.moved)]
          .filter((p) => p === "width" || p === "height")
          .sort(),
        ["height", "width"],
        `${to} to ${from}: the width and height move`,
      );
      assert.ok(
        seen.layers.some(
          ([layer, state]) => layer === to && state === "closed",
        ),
        `${to}'s layer stays, closed, and leaves by its animation (${JSON.stringify(seen.layers)})`,
      );
      assert.ok(
        seen.layers.some(
          ([layer, state]) => layer === from && state === "open",
        ),
        `${from}'s layer is open and enters by its animation (${JSON.stringify(seen.layers)})`,
      );
      atRest(await read(), from);
    } finally {
      // The suite's own setting, and the story's own state.
      await page.emulateMedia({ reducedMotion: "reduce" });
      await setState(from);
      await settle(page);
    }
    return `drawn still at ${from}; under reduced motion to ${to} at once; with motion back to ${from}, the island's size moved on the motion tokens while ${to}'s layer left and ${from}'s entered, then rested`;
  },

  /**
   * MapHeaderScrim (GAP-243): a layer 180 tall across the map's top, over the
   * map and under the header's words. No reader meets it, a press goes through
   * it to the map, and the header's own button is pressed over it. Where
   * transparency is reduced it is filled, and otherwise it has no fill.
   */
  async "map-header-scrim"(page) {
    const scrim = page.locator(".kozmos-map-header-scrim");
    assert.equal(await scrim.count(), 1, "one scrim");
    const drawn = await scrim.evaluate((el) => {
      const [box, map] = [el, el.parentElement].map((node) =>
        node.getBoundingClientRect(),
      );
      const { backgroundColor } = getComputedStyle(el);
      const under = document.elementFromPoint(box.left + 6, box.bottom - 6);
      return {
        hidden: el.getAttribute("aria-hidden"),
        height: box.height,
        across: Math.abs(box.width - map.width) < 0.6,
        atTop: Math.abs(box.top - map.top) < 0.6,
        filled: !/, 0\)$|\/ 0\)$|transparent/.test(backgroundColor),
        pressesTheMap: !!under && !el.contains(under),
      };
    });
    const reduced = await scrim.evaluate(
      (el) =>
        getComputedStyle(el)
          .getPropertyValue("--kozmos-surface-glass-opacity")
          .trim() === "1",
    );
    assert.deepEqual(drawn, {
      hidden: "true",
      height: 180,
      across: true,
      atTop: true,
      filled: reduced,
      pressesTheMap: true,
    });
    await pressButton(page, page.getByRole("button", { name: "Settings" }));
    return `a layer 180 tall ${reduced ? "filled, transparency reduced" : "with no fill"}, under the header's button and through to the map`;
  },

  /**
   * LocationPin's markers (decisions 71, 79-81), each a button the story's
   * onClick and onOpen make of it: Tab after Tab in reading order, each
   * drawing a focus. Space presses each, one click; Enter presses a pin
   * that is not the current one, and on the current one (selected, or a
   * place on its own) it opens instead, so no click, and the pin is
   * described by its open hint. A press is one click. A double press opens
   * (location-pin.parity.spec.ts counts the open) and is kept from the
   * map: no double click reaches a listener above the pin, where one on
   * the map beside it does; on a phone, a second tap's touches are kept
   * too (MapLibre's 500 ms rule, keepSecondTap), and the first tap's reach
   * the map. On a phone the pin's target is 44 (its ::before), measured as
   * every press's is.
   */
  async "location-pin"(page) {
    const pins = await controls(
      page,
      ".kozmos-location-pin[role=button]",
    ).all();
    assert(pins.length > 0, "the story draws a pin that is a button");
    // The map: what reaches the page above the pins.
    await page.evaluate(() => {
      const heard = { dblclick: 0, touchstart: 0, touchend: 0 };
      window.__kozmosMapHeard = heard;
      for (const type of Object.keys(heard))
        addEventListener(type, () => heard[type]++, { passive: true });
    });
    const heard = () => page.evaluate(() => ({ ...window.__kozmosMapHeard }));
    await focusStart(page);
    const did = [];
    for (const pin of pins) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await pin.evaluate((el) => window.__kozmosVue.describe(el));
      assert.equal(
        await pin.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      const focusLook = await lookOf(pin);
      await pin.evaluate((el) => el.blur());
      await settle(page);
      assert(
        !same(focusLook, await lookOf(pin)),
        `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
      );
      await pin.focus();
      const current = (await pin.getAttribute("aria-current")) === "location";
      for (const key of ["Space", "Enter"]) {
        const before = await clicks(page);
        await page.keyboard.press(key);
        await settle(page);
        const opens = key === "Enter" && current;
        assert.equal(
          (await clicks(page)) - before,
          opens ? 0 : 1,
          opens
            ? `Enter on ${name}, the current pin, opens it and fires no click`
            : `${key} on ${name} fires one click`,
        );
      }
      if (current) {
        const hint = await pin.evaluate((el) =>
          (el.getAttribute("aria-describedby") ?? "")
            .split(" ")
            .map((id) => document.getElementById(id)?.textContent)
            .join(" "),
        );
        assert.match(
          hint,
          /Press Enter to open details/,
          `${name}, the current pin, is described by its open hint`,
        );
      }
      did.push(`${name}${current ? " (Enter opens)" : ""}`);
      await pin.focus();
    }
    await focusStart(page);

    // A press, then a double press, on the first pin, apart by more than
    // the map's 500 ms.
    const pin = pins[0];
    const name = await pin.evaluate((el) => window.__kozmosVue.describe(el));
    let before = await clicks(page);
    await press(pin);
    await settle(page);
    assert.equal(
      (await clicks(page)) - before,
      1,
      `a press on ${name} fires one click`,
    );
    await page.waitForTimeout(600);
    const at = await heard();
    before = await clicks(page);
    if (PHONE) {
      await press(pin);
      await press(pin);
    } else await pin.dblclick();
    await settle(page);
    const after = await heard();
    assert.equal(
      (await clicks(page)) - before,
      2,
      `a double press on ${name} fires its two clicks`,
    );
    assert.equal(
      after.dblclick - at.dblclick,
      0,
      `a double press on ${name} is kept from the map: no double click reaches it`,
    );
    if (PHONE) {
      assert.deepEqual(
        [after.touchstart - at.touchstart, after.touchend - at.touchend],
        [1, 1],
        `of a double tap on ${name}, the first tap's touches reach the map and the second's do not`,
      );
    } else {
      // The map beside the pins hears a double click: the listener is live.
      const box = await pin.boundingBox();
      const spot = { x: box.x + box.width / 2, y: box.y + box.height + 20 };
      assert.equal(
        await page.evaluate(
          ({ x, y }) =>
            !document.elementFromPoint(x, y)?.closest(".kozmos-location-pin"),
          spot,
        ),
        true,
        `the map below ${name} is not a pin`,
      );
      await page.mouse.dblclick(spot.x, spot.y);
      await settle(page);
      assert.equal(
        (await heard()).dblclick - after.dblclick,
        1,
        "a double click on the map beside the pins reaches the map",
      );
    }
    await away(page);
    return `${did.join(", ")}: Tab after Tab, each focused, Space a click, Enter a click or the open; ${name} pressed once, then twice, kept from the map${PHONE ? " (the second tap's touches too)" : ", where the map beside it hears its own double click"}`;
  },

  /**
   * MapAttribution's credits: its credit line is a tab stop exactly while
   * it overflows, named, and the arrow toward the line's end scrolls it
   * (GAP-135's keyboard reach); then each credit's link, Tab after Tab,
   * as a link is followed (heard, and kept on the page).
   */
  async "map-attribution"(page) {
    await stayOnPage(page);
    const line = controls(page, ".kozmos-map-attribution-scroll");
    assert.equal(await line.count(), 1, "the story draws one credit line");
    const links = await controls(page, ".kozmos-map-attribution a[href]").all();
    const read = () =>
      line.evaluate((el) => ({
        overflows: el.scrollWidth > el.clientWidth,
        stop: el.getAttribute("tabindex"),
        role: el.getAttribute("role"),
        name: el.getAttribute("aria-label"),
        scrolled: Math.abs(el.scrollLeft),
        rtl: getComputedStyle(el).direction === "rtl",
      }));
    const state = await read();
    assert.equal(
      state.stop,
      state.overflows ? "0" : "-1",
      `the credit line is ${state.overflows ? "a tab stop, as it overflows" : "no tab stop, as it fits"}`,
    );
    await focusStart(page);
    let scrolled = "it fits, so no stop";
    if (state.overflows) {
      assert.equal(state.role, "group", "the overflowing line is a group");
      assert(state.name, "the overflowing line is named");
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(
        await line.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches the credit line (focus is on ${await focused(page)})`,
      );
      // Arrows a moment apart: WebKit scrolls by an arrow with an animation
      // that the next key cancels (measured on macOS WebKit: three arrows
      // back to back scroll nothing; two 300 ms apart scroll 40px).
      for (let i = 0; i < 3; i++) {
        await page.keyboard.press(state.rtl ? "ArrowLeft" : "ArrowRight");
        await page.waitForTimeout(300);
      }
      await settle(page);
      const moved = (await read()).scrolled;
      assert(
        moved > state.scrolled,
        `the arrow toward the line's end scrolls it (${state.scrolled} to ${moved})`,
      );
      scrolled = `a named stop, scrolled ${Math.round(moved)}px by its arrow`;
    }
    for (const link of links) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await link.evaluate((el) => window.__kozmosVue.describe(el));
      assert.equal(
        await link.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      // A credit's link draws a focus, and Enter and a press each fire one
      // click. It keeps its look under the pointer: the credits' box would
      // cut a Link's heavier line (MAP_ATTRIBUTION_LINK_CLASS), so the hover
      // followLink holds a Link to is not held here.
      await away(page);
      const focusLook = await lookOf(link);
      await link.evaluate((el) => el.blur());
      await settle(page);
      assert(
        !same(focusLook, await lookOf(link)),
        `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
      );
      await link.focus();
      let before = await clicks(page);
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(
        (await clicks(page)) - before,
        1,
        `Enter on ${name} fires one click`,
      );
      await link.evaluate((el) => el.blur());
      before = await clicks(page);
      await press(link);
      await settle(page);
      assert.equal(
        (await clicks(page)) - before,
        1,
        `a press on ${name} fires one click`,
      );
      await away(page);
      await link.focus();
    }
    return `the credit line: ${scrolled}; ${links.length} link(s), Tab after Tab, each focused, Enter and a press one click each`;
  },

  /**
   * POIResultCard's stories, and the lists and groups that fold nothing
   * away (SDK S4): every enabled button, Tab after Tab in reading order, so
   * an unavailable card's select and an action with no listener are no
   * stops. The first card's select draws its focus and fires one click for
   * Enter, Space and a press; the card is the surface, so its hover is the
   * card's, drawn by an available card that is not selected in the SDK's
   * presentation (owned-components.css), and none by a selected or a legacy
   * one. The first action a selected card offers is a button, pressed and
   * hovered as one. What the card runs for a press, a double press or a key
   * (select, then open) is held in poi-result-card.parity.spec.ts.
   */
  async "poi-result-cards"(page) {
    const buttons = await controls(page, "button:not([disabled])").all();
    assert(buttons.length > 0, "the story draws a card with a button");
    const did = [];
    let selectDone = false;
    let actionDone = false;
    await focusStart(page);
    for (const [index, button] of buttons.entries()) {
      await page.keyboard.press("Tab");
      await settle(page);
      const name = await button.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      assert.equal(
        await button.evaluate((el) => el === document.activeElement),
        true,
        `Tab ${index + 1} reaches ${name} (focus is on ${await focused(page)})`,
      );
      const kind = await button.evaluate((el) =>
        el.matches(".kozmos-poi-result-select")
          ? "select"
          : el.closest(".kozmos-poi-result-actions")
            ? "action"
            : null,
      );
      if (kind === "select" && !selectDone) {
        selectDone = true;
        did.push(await pressSelect(page, button, name));
        await button.focus();
      } else if (kind === "action" && !actionDone) {
        actionDone = true;
        did.push(
          `${await pressButton(page, button, { tabbed: true })} pressed and hovered`,
        );
        await button.focus();
      }
    }
    assert(selectDone, "the story draws a card's select");
    const unavailable = await controls(
      page,
      ".kozmos-poi-result-select[disabled], .kozmos-poi-result-actions button[disabled]",
    ).count();
    await away(page);
    return `${buttons.length} button(s), Tab after Tab in reading order${unavailable ? ` (${unavailable} disabled, no stop)` : ""}; ${did.join("; ")}`;
  },

  /**
   * POIResultGroup's control (SDK S4): Tab reaches it after the members it
   * shows; Enter, Space and two presses each open or close the group,
   * aria-expanded saying which and its list holding every member or as many
   * as it shows folded, in its words for each ("Show N more", "Hide"); and
   * focus stays on it after each key.
   */
  async "poi-result-group"(page) {
    const toggle = controls(page, "section > button[aria-expanded]");
    assert.equal(await toggle.count(), 1, "the group draws one control");
    const list = page.locator(
      `[id="${await toggle.getAttribute("aria-controls")}"]`,
    );
    const state = async () => ({
      expanded: (await toggle.getAttribute("aria-expanded")) === "true",
      rows: await list.locator(":scope > li").count(),
      words: (await toggle.textContent())?.trim(),
    });
    const start = await state();
    const buttons = await controls(page, "button:not([disabled])").all();
    await focusStart(page);
    for (const button of buttons) {
      await page.keyboard.press("Tab");
      await settle(page);
      if (await button.evaluate((el) => el === document.activeElement))
        continue;
      assert.fail(
        `Tab reaches ${await button.evaluate((el) => window.__kozmosVue.describe(el))} in reading order (focus is on ${await focused(page)})`,
      );
    }
    assert.equal(
      await toggle.evaluate((el) => el === document.activeElement),
      true,
      `the control is the group's last stop (focus is on ${await focused(page)})`,
    );
    const seen = [start];
    for (const [how, act] of [
      ["Enter", () => page.keyboard.press("Enter")],
      ["Space", () => page.keyboard.press("Space")],
      ["a press", () => press(toggle)],
      ["a second press", () => press(toggle)],
    ]) {
      await act();
      await settle(page);
      const now = await state();
      const was = seen.at(-1);
      assert.equal(
        now.expanded,
        !was.expanded,
        `${how} on the control ${was.expanded ? "closes" : "opens"} the group`,
      );
      assert(
        now.expanded ? now.rows > was.rows : now.rows < was.rows,
        `${how} ${now.expanded ? "shows every member" : "folds members away"} (${was.rows} rows, then ${now.rows})`,
      );
      assert.match(
        now.words,
        now.expanded ? /^Hide$/ : /^Show \d+ more$/,
        `the control says ${now.expanded ? "Hide" : "how many it hides"} (it says "${now.words}")`,
      );
      // From the keyboard: a press focuses a button in some engines and
      // not in others (WebKit's), as it does any button.
      if (!how.includes("press"))
        assert.equal(
          await toggle.evaluate((el) => el === document.activeElement),
          true,
          `focus stays on the control after ${how} (focus is on ${await focused(page)})`,
        );
      seen.push(now);
    }
    await away(page);
    return `Tab to the control; Enter, Space and two presses each open or close the group (${seen.map(({ rows }) => rows).join(", ")} rows), saying "${start.words}" and back, with focus on it after each key`;
  },

  /**
   * A long POIResultGroup in a list that scrolls (decision 293). Opened, by a
   * press and by Enter, it is as tall as the list shows: its top at the top,
   * and Hide, the control Show was, at its foot, 44 tall or more, drawing its
   * hover, with nothing over it. Its members scroll and neither it nor the
   * list does; Escape goes from a member to Hide and folds nothing; and Hide
   * leaves the group in view with focus on Show. The page never moves. With
   * motion it eases both ways, its members drawn until it has closed.
   */
  async "poi-result-group-open"(page) {
    const group = controls(page, "section.kozmos-poi-result-group").first();
    const toggle = group.locator(":scope > button[aria-expanded]");
    const list = group.locator(":scope > ul");
    const pageAt = () => page.evaluate(() => [scrollX, scrollY]);
    const before = await pageAt();
    const at = () =>
      group.evaluate((el) => {
        let box = el.parentElement;
        while (!/auto|scroll/.test(getComputedStyle(box).overflowY))
          box = box.parentElement;
        const { paddingTop, paddingBottom } = getComputedStyle(box);
        const top = box.getBoundingClientRect().top + parseFloat(paddingTop);
        const own = el.getBoundingClientRect();
        const [ul, button] = el.children;
        return {
          top: own.top - top,
          foot: own.bottom - top,
          hide: button.getBoundingClientRect().bottom - top,
          height:
            box.clientHeight -
            parseFloat(paddingTop) -
            parseFloat(paddingBottom),
          scrolled: box.scrollTop,
          rows: ul.children.length,
          inner: ul.scrollTop,
        };
      });
    const onToggle = () =>
      toggle.evaluate((el) => el === document.activeElement);
    const key = async (name) => {
      await toggle.focus();
      await page.keyboard.press(name);
    };
    const did = [];
    for (const how of ["a press", "Enter"]) {
      if ((await toggle.getAttribute("aria-expanded")) === "true") {
        await press(toggle);
        await settle(page);
      }
      if (how === "Enter") await key(how);
      else await press(toggle);
      await settle(page);
      const open = await at();
      assert(
        Math.abs(open.top) <= 1.5 && Math.abs(open.foot - open.height) <= 1.5,
        `opened by ${how}, the group fills what its list shows (${open.top} to ${open.foot} of ${open.height})`,
      );
      assert(
        Math.abs(open.hide - open.foot) <= 2,
        `Hide is at the group's foot (${open.hide} of ${open.foot})`,
      );
      assert.equal((await toggle.textContent()).trim(), "Hide");
      await away(page);
      const size = await toggle.boundingBox();
      assert(size.height >= 44, `Hide is 44 tall or more (${size.height})`);
      assert.equal(
        await toggle.evaluate((el) => {
          const box = el.getBoundingClientRect();
          return el.contains(
            document.elementFromPoint(
              box.left + box.width / 2,
              box.top + box.height / 2,
            ),
          );
        }),
        true,
        "nothing covers Hide",
      );
      await settle(page);
      const rest = await lookOf(toggle);
      if (PHONE) skip("the group's Hide's hover", NO_HOVER);
      else {
        const middle = await middleOf(toggle);
        await pointAt(page, middle.x, middle.y);
        await settle(page);
        assert(!same(await lookOf(toggle), rest), "Hide draws a hover");
      }
      await list.evaluate((el) => (el.scrollTop = 260));
      await settle(page);
      assert.deepEqual(
        await at(),
        { ...open, inner: 260 },
        "its members scroll, and neither the group nor its list",
      );
      await list.locator("button:enabled").nth(5).focus();
      await page.keyboard.press("Escape");
      await settle(page);
      assert(
        await onToggle(),
        `Escape goes from a member to Hide (focus is on ${await focused(page)})`,
      );
      assert.equal((await at()).rows, open.rows, "Escape folds nothing");
      await page.keyboard.press("Enter");
      await settle(page);
      assert(
        await onToggle(),
        `focus stays on the control (it is on ${await focused(page)})`,
      );
      assert.match((await toggle.textContent()).trim(), /^Show \d+ more$/);
      const shut = await at();
      assert.equal(shut.rows, 1, "folded, it draws one member");
      assert(
        shut.top >= -1 && shut.foot <= shut.height + 1,
        `folded, it is in view (${shut.top} to ${shut.foot} of ${shut.height})`,
      );
      assert.deepEqual(await pageAt(), before, "the page itself never scrolls");
      did.push(`${open.rows} rows by ${how}`);
    }
    // With motion, each way: heights strictly between the ends, one way, and
    // the members there until the last of them. At a third of the speed, by the
    // token, and again while a browser that has just started draws one frame of
    // the whole move (WebKit on CI, with 250 members), or none. What each frame
    // draws is held every time.
    const steps = [];
    const most = { opening: 0, closing: 0 };
    const eased = () => Math.min(most.opening, most.closing) >= 2;
    try {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await group.evaluate((el) =>
        el.style.setProperty("--semantics-motion-duration-scale", "3"),
      );
      for (let turn = 0; turn < 8 && (turn % 2 || !eased()); turn += 1) {
        const way = turn % 2 ? "closing" : "opening";
        await group.evaluate((el) => {
          const drawn = [];
          window.__groupDrawn = drawn;
          const began = performance.now();
          const read = () => {
            drawn.push([
              el.getBoundingClientRect().height,
              el.children[0].children.length,
            ]);
            if (performance.now() - began < 1800) requestAnimationFrame(read);
            else window.__groupDrawn = { drawn };
          };
          requestAnimationFrame(read);
        });
        await key("Enter");
        const drawn = await (
          await page.waitForFunction(() => window.__groupDrawn.drawn)
        ).jsonValue();
        const [first, last] = [drawn[0][0], drawn.at(-1)[0]];
        const between = drawn.filter(
          ([height]) =>
            height > Math.min(first, last) + 1 &&
            height < Math.max(first, last) - 1,
        );
        assert(
          between.every(
            ([height], index) =>
              !index ||
              Math.sign(height - between[index - 1][0]) !==
                Math.sign(first - last),
          ),
          `${way}, its height goes one way`,
        );
        assert(
          between.every(([, rows]) => rows > 1),
          `${way}, its members are drawn on the way`,
        );
        assert.equal(drawn.at(-1)[1] > 1, way === "opening");
        most[way] = Math.max(most[way], between.length);
        steps.push(`${way} in ${between.length} steps`);
      }
      assert(eased(), `its height eases each way (${steps.join(", ")})`);
    } finally {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await group.evaluate((el) => {
        el.style.removeProperty("--semantics-motion-duration-scale");
        delete window.__groupDrawn;
      });
    }
    await away(page);
    return `opened, ${did.join(" and ")} fill the list between its top and Hide; Escape goes to Hide, and Hide leaves it in view; ${steps.join(", ")}`;
  },

  /**
   * POIResultList's selection brought into view (row 70, SDK S4): the
   * story's two buttons stand in for a pin's tap. A press on each selects
   * its gate, and the list scrolls the box that says it scrolls (it hides
   * its overflow, as the map sheet does) until the selected card is inside
   * it, and never the page; its select is the current one
   * (`aria-current="location"`). Scanned scrolled, then put back (below).
   */
  async "poi-result-list-reveal"(page) {
    const scroller = controls(page, "[data-kozmos-scroller]");
    assert.equal(await scroller.count(), 1, "the story draws one scroller");
    const pageAt = () => page.evaluate(() => [scrollX, scrollY]);
    const before = await pageAt();
    const did = [];
    for (const [words, gate] of [
      ["Tap the pin for B11", "gate-11"],
      ["Tap the pin for B2", "gate-2"],
      ["Tap the pin for B11", "gate-11"],
    ]) {
      const button = controls(page, "button").filter({ hasText: words });
      await press(button);
      await settle(page);
      const card = controls(page, `[data-poi-id="${gate}"]`);
      await page
        .waitForFunction(
          (id) => {
            const box = document
              .querySelector("[data-kozmos-scroller]")
              .getBoundingClientRect();
            const at = document
              .querySelector(`[data-poi-id="${id}"]`)
              .getBoundingClientRect();
            return at.top >= box.top - 1 && at.bottom <= box.bottom + 1;
          },
          gate,
          { timeout: 5_000 },
        )
        .catch(() => {});
      const inside = await card.evaluate((el) => {
        const box = el
          .closest("[data-kozmos-scroller]")
          .getBoundingClientRect();
        const at = el.getBoundingClientRect();
        return {
          inside: at.top >= box.top - 1 && at.bottom <= box.bottom + 1,
          at: [Math.round(at.top - box.top), Math.round(at.bottom - box.top)],
          height: Math.round(box.height),
          scrolled: el.closest("[data-kozmos-scroller]").scrollTop,
        };
      });
      assert(
        inside.inside,
        `${words} brings ${gate}'s card inside the scroller (it sits at ${inside.at.join(" to ")} of ${inside.height})`,
      );
      assert.equal(
        await card
          .locator(".kozmos-poi-result-select")
          .getAttribute("aria-current"),
        "location",
        `${gate}'s card is the list's current one`,
      );
      did.push(`${gate} at ${Math.round(inside.scrolled)}`);
    }
    assert.deepEqual(await pageAt(), before, "the page itself never scrolls");
    // axe-core 4.11 counts what a scroller that hides its overflow clips
    // above its edge as covering what sits over it: target-size finds the
    // story's buttons "partially obscured" by the select of a card scrolled
    // out of sight. A box with overflow auto it reads right. Nothing covers
    // them, as a press finds: so the list is scanned here, scrolled, by
    // every rule but that one, and goes back to its start for the suite's
    // scan after the interaction, which holds target-size.
    const covered = await page.evaluate(() =>
      [...document.querySelectorAll(".kozmos-story-surface button")]
        .filter((button) => !button.closest("[data-kozmos-scroller]"))
        .flatMap((button) => {
          // Inside its rounded corners: across its middle, a quarter and
          // three quarters down.
          const box = button.getBoundingClientRect();
          const corner =
            parseFloat(getComputedStyle(button).borderTopLeftRadius) + 1;
          const missed = [];
          for (let x = box.left + corner; x < box.right - corner; x += 4)
            for (const y of [0.25, 0.5, 0.75].map(
              (down) => box.top + box.height * down,
            )) {
              const hit = document.elementFromPoint(x, y);
              if (hit !== button && !button.contains(hit))
                missed.push(
                  `${button.textContent.trim()} at ${Math.round(x)},${Math.round(y)}`,
                );
            }
          return missed;
        }),
    );
    assert.deepEqual(
      covered,
      [],
      `a press anywhere on the story's buttons reaches them (${covered.slice(0, 3).join(", ")} does not)`,
    );
    const scrolled = await axeFinds(page, ["target-size"]);
    assert(
      !scrolled.length,
      `axe finds ${scrolled.join("; ")} with the list scrolled`,
    );
    await scroller.evaluate((el) =>
      el.scrollTo({ top: 0, behavior: "instant" }),
    );
    await settle(page);
    await away(page);
    return `each press brings its gate's card into the scroller, the page still (${did.join(", ")}); axe finds nothing scrolled but target-size's misreading of the clip, nothing covering the buttons`;
  },

  /**
   * POIMediaGallery (SDK S4): Previous is no stop at the first photo; Tab
   * reaches Next and then the strip. Next shows the second photo, said by
   * the polite counter, lined up in the strip and marked current, and is no
   * longer offered at the end; Previous goes back. On the strip Home, End
   * and the arrows step through the photos in the reading direction, and a
   * scroll of the strip (as a finger leaves it) shows the photo it lands on.
   */
  async "poi-media-gallery"(page) {
    const strip = controls(page, "ul.kozmos-poi-gallery-list");
    const previous = controls(page, "button[aria-label='Previous image']");
    const next = controls(page, "button[aria-label='Next image']");
    const counter = controls(page, "p[aria-live=polite]");
    const shown = async () => ({
      says: (await counter.textContent())?.trim(),
      current: await strip.evaluate((el) =>
        [...el.children].findIndex((item) => item.dataset.active === "true"),
      ),
    });
    const lined = (index) =>
      page
        .waitForFunction(
          (at) => {
            const list = document.querySelector(
              ".kozmos-story-surface ul.kozmos-poi-gallery-list",
            );
            const box = list.getBoundingClientRect();
            const item = list.children[at].getBoundingClientRect();
            return item.left >= box.left - 1 && item.right <= box.right + 1;
          },
          index,
          { timeout: 5_000 },
        )
        .then(() => true)
        .catch(() => false);
    const total = await strip.evaluate((el) => el.children.length);
    assert(total > 1, "the story draws more than one photo");
    const expect = async (index, how) => {
      await settle(page);
      assert.deepEqual(
        await shown(),
        { says: `Image ${index + 1} of ${total}`, current: index },
        `${how} shows photo ${index + 1}`,
      );
      assert(
        await lined(index),
        `${how} lines photo ${index + 1} up in the strip`,
      );
    };
    await expect(0, "the story");
    assert.equal(
      await previous.isDisabled(),
      true,
      "Previous is not offered at the first photo",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await next.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches Next first, past Previous (focus is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await expect(1, "Enter on Next");
    await press(previous);
    await expect(0, "a press on Previous");
    await press(next);
    await expect(1, "a press on Next");
    assert.equal(
      await next.isDisabled(),
      true,
      "Next is not offered at the last photo",
    );
    // From Previous: the press on Next moved the place a Tab starts from to
    // Next, disabled now.
    await previous.focus();
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await strip.evaluate((el) => el === document.activeElement),
      true,
      `Tab from Previous reaches the strip, past Next at the end (focus is on ${await focused(page)})`,
    );
    const rtl = await strip.evaluate(
      (el) => getComputedStyle(el).direction === "rtl",
    );
    const [back, on] = rtl
      ? ["ArrowRight", "ArrowLeft"]
      : ["ArrowLeft", "ArrowRight"];
    for (const [key, index] of [
      ["Home", 0],
      ["End", total - 1],
      [back, total - 2],
      [on, total - 1],
    ]) {
      await page.keyboard.press(key);
      await expect(index, `${key} on the strip`);
    }
    await strip.evaluate((el) => el.scrollTo({ left: 0, behavior: "instant" }));
    await expect(0, "a scroll of the strip to its start");
    await away(page);
    return `Tab to Next and the strip, Previous no stop at the start; Next, Previous and Next again, then Home, End, ${back} and ${on}, and a scroll back, each said "Image n of ${total}" and lined up`;
  },

  /**
   * POIDetailPanel (SDK S5): every control on the card, Tab after Tab in
   * reading order: the header's toggles and close, the strip of actions and
   * each action in it, then the body's. The first toggle and Go are pressed
   * and hovered. An action that takes focus is wholly in the strip's view
   * (its strip scrolls to it, and nothing else does), and a strip wider than
   * its view goes to its end and back on End and Home. Read more opens the
   * whole description and Read less closes it, and the week's hours open
   * and close, each on Enter with focus kept.
   */
  async "place-details"(page) {
    const card = controls(page, ".kozmos-poi-detail");
    const strip = card.locator(".kozmos-poi-actions");
    const count = await card
      .locator(
        ":is(a[href], button:not([disabled]), summary, [tabindex='0']):visible",
      )
      .evaluateAll((all) => {
        all.forEach((el, index) => (el.dataset.kozmosStop = String(index)));
        return all.length;
      });
    assert(count > 0, "the card draws a control");
    const did = [];
    // A card a host focuses is where its own first Tab starts from, whatever
    // the map before it holds.
    if (
      await card.evaluate(
        (el) => el.tabIndex === -1 && el.hasAttribute("tabindex"),
      )
    )
      await card.focus();
    else await focusStart(page);
    let toggled = false;
    for (let index = 0; index < count; index++) {
      const control = card.locator(`[data-kozmos-stop="${index}"]`);
      await page.keyboard.press("Tab");
      await settle(page);
      const { name, kind } = await control.evaluate((el) => ({
        name: window.__kozmosVue.describe(el),
        kind: el.matches(".kozmos-poi-actions")
          ? "strip"
          : el.matches(".kozmos-poi-action-primary")
            ? "go"
            : el.closest(".kozmos-poi-actions")
              ? "action"
              : el.matches("summary")
                ? "hours"
                : el.matches("[aria-expanded]")
                  ? "more"
                  : el.matches("[aria-pressed]")
                    ? "toggle"
                    : "other",
      }));
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      if (kind === "strip") {
        const reach = () =>
          strip.evaluate((el) => ({
            at: Math.abs(el.scrollLeft),
            most: el.scrollWidth - el.clientWidth,
          }));
        const { most } = await reach();
        if (most > 1) {
          await page.keyboard.press("End");
          await settle(page);
          assert(
            (await reach()).at >= most - 1,
            `End takes the strip to its end (it is at ${(await reach()).at} of ${most})`,
          );
          await page.keyboard.press("Home");
          await settle(page);
          assert((await reach()).at <= 1, "Home takes it back to its start");
          did.push(`its strip ${Math.round(most)} px to its end and back`);
        } else did.push("its strip, all in view");
      } else if (kind === "action" || kind === "go") {
        const { inView, room } = await control.evaluate((el) => {
          const own = el.getBoundingClientRect();
          const box = el.closest(".kozmos-poi-actions").getBoundingClientRect();
          return {
            inView: own.left >= box.left - 0.5 && own.right <= box.right + 0.5,
            room: own.width <= box.width,
          };
        });
        assert(!room || inView, `${name}, focused, is in the strip's view`);
      }
      if (kind === "go" || (kind === "toggle" && !toggled)) {
        toggled ||= kind === "toggle";
        did.push(
          `${await pressButton(page, control, { tabbed: true })} pressed and hovered`,
        );
      } else if (kind === "hours" || kind === "more") {
        const open = () =>
          control.evaluate((el) =>
            el.localName === "summary"
              ? el.parentElement.open
              : el.getAttribute("aria-expanded") === "true",
          );
        const words = () =>
          control.evaluate((el) =>
            el.localName === "summary"
              ? el.parentElement.getBoundingClientRect().height
              : document.getElementById(el.getAttribute("aria-controls"))
                  .textContent.length,
          );
        assert.equal(await open(), false, `${name} starts closed`);
        const closed = await words();
        await page.keyboard.press("Enter");
        await settle(page);
        assert.equal(await open(), true, `Enter opens ${name}`);
        assert((await words()) > closed, `${name} shows more, open`);
        await page.keyboard.press("Enter");
        await settle(page);
        assert.equal(await open(), false, `Enter closes ${name}`);
        assert.equal(await words(), closed, "and shows what it did");
        did.push(`${name} opened and closed`);
      }
      // Focus back on it, so the next Tab is the next control's.
      await control.focus();
    }
    await away(page);
    return `${count} stop(s), Tab after Tab in reading order: ${did.join("; ")}`;
  },

  /**
   * A venue's place details held by an app (POIDetailExamples, SDK S5): its
   * controls, as place-details; then, live, a press on Favourite says it is
   * pressed and one more that it is not, a press on Go asks for the route in
   * words, and the close takes the card away and puts focus on View, whose
   * Enter brings the card back with focus on it.
   */
  async "place-scenario"(page) {
    const did = [await INTERACTIONS["place-details"](page)];
    const card = controls(page, ".kozmos-poi-detail");
    const favourite = card.locator('button[aria-label="Favourite"]');
    if (await favourite.count()) {
      const pressed = () => favourite.getAttribute("aria-pressed");
      const before = await pressed();
      await press(favourite);
      await settle(page);
      assert.notEqual(await pressed(), before, "a press favourites the place");
      await press(favourite);
      await settle(page);
      assert.equal(await pressed(), before, "and another takes it back");
      did.push("Favourite on and off");
    }
    const go = card.locator(".kozmos-poi-action-primary:not([disabled])");
    if (await go.count()) {
      await press(go);
      await settle(page);
      assert.match(
        await controls(page, "p[role=status]").first().textContent(),
        /route requested/,
        "a press on Go asks for the route",
      );
      did.push("Go asks for the route");
    }
    const name = await card.locator("h2").first().textContent();
    await press(card.locator('button[aria-label="Close details"]'));
    const view = page.getByRole("button", { name: `View ${name}` });
    await view.waitFor();
    await settle(page);
    assert.equal(await card.count(), 0, "the close takes the card away");
    assert.equal(
      await view.evaluate((el) => el === document.activeElement),
      true,
      `focus is on View (it is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await card.waitFor();
    await settle(page);
    assert.equal(
      await card.evaluate((el) => el === document.activeElement),
      true,
      `Enter on View brings the card back with focus on it (it is on ${await focused(page)})`,
    );
    return `${did.join("; ")}; closed onto View and opened again`;
  },

  /**
   * MapInfoPanel (SDK S5): the close first, then each question, then each
   * link, Tab after Tab. The close is pressed and hovered; Enter opens a
   * question's answer and closes it, unless an app holds it open, when it
   * stays; a link, underlined and with no hover of its own as React's, draws
   * its focus and fires one click for Enter and for a press.
   */
  async "map-info-panel"(page) {
    await stayOnPage(page);
    const all = await controls(page, ":is(a[href], button)").all();
    const did = [];
    await focusStart(page);
    for (const control of all) {
      const link = await control.evaluate((el) => el.localName === "a");
      await page.keyboard.press(
        link && ENGINE === "webkit" ? "Alt+Tab" : "Tab",
      );
      await settle(page);
      const name = await control.evaluate((el) =>
        window.__kozmosVue.describe(el),
      );
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      const expanded = () => control.getAttribute("aria-expanded");
      const before = await expanded();
      if (link) {
        const focusLook = await lookOf(control);
        await control.evaluate((el) => el.blur());
        await settle(page);
        assert(
          !same(focusLook, await lookOf(control)),
          `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
        );
        await control.focus();
        for (const [by, act] of [
          ["Enter", () => page.keyboard.press("Enter")],
          ["a press", () => press(control)],
        ]) {
          const heard = await clicks(page);
          await act();
          await settle(page);
          assert.equal(
            (await clicks(page)) - heard,
            1,
            `${by} on ${name} fires one click`,
          );
        }
        did.push(`${name} followed`);
      } else if (before === null)
        did.push(await pressButton(page, control, { tabbed: true }));
      else {
        // The answer drawn under it, named by the question only while open.
        const answer = async () => {
          const id = await control.getAttribute("aria-controls");
          return id ? page.locator(`[id="${id}"]`).isVisible() : false;
        };
        assert.equal(
          await answer(),
          before === "true",
          `${name}'s answer is drawn while it is open`,
        );
        await page.keyboard.press("Enter");
        await settle(page);
        if (before === "true") {
          assert.equal(await expanded(), "true", "its app holds it open");
          did.push(`${name} held open by its app`);
        } else {
          assert.equal(await expanded(), "true", `Enter opens ${name}`);
          assert.equal(await answer(), true, "and draws its answer");
          await page.keyboard.press("Enter");
          await settle(page);
          assert.equal(await expanded(), "false", `Enter closes ${name}`);
          assert.equal(await answer(), false, "and its answer goes");
          did.push(`${name} opened and closed`);
        }
      }
      await control.focus();
    }
    await away(page);
    return `${all.length} stop(s), Tab after Tab in reading order: ${did.join("; ")}`;
  },

  /**
   * MapInfo (SDK S5), as check-map-info.mjs works React's. With room, its
   * information stands over the map's end and is not modal: the map keeps
   * its width, a press on the map's search and an Escape there leave it
   * open, and an Escape in it closes it. Narrowed while it is open, it is a
   * modal over the whole window that keeps the open question and holds
   * focus; the map behind is hidden from a reader. Either way opening gives
   * the close focus, closing gives the control it back, and the map keeps
   * its words. A phone has the modal alone.
   */
  async "map-info"(page) {
    const surface = page.locator(".kozmos-story-surface");
    const host = controls(page, ".kozmos-map-info-host");
    const trigger = host.locator(".kozmos-map-info-trigger button");
    const search = controls(page, "input").first();
    const dialog = page.getByRole("dialog", { name: "About this map" });
    const close = dialog.getByRole("button", { name: "Close information" });
    const faq = dialog.getByRole("button", { name: "How do I change floors?" });
    const has = (control) =>
      control.evaluate((el) => el === document.activeElement);
    const map = () => host.locator(".kozmos-map-info-map").boundingBox();
    const viewport = page.viewportSize();
    const wideRoom = !PHONE && (await host.boundingBox()).width >= 704;
    assert(PHONE || wideRoom, "a desktop's story has map left beside it");
    await search.fill("Harbour");
    const across = (await map()).width;
    await trigger.focus();
    await page.keyboard.press("Enter");
    await dialog.waitFor();
    await settle(page);
    assert(
      await has(close),
      `opening gives the close focus (it is on ${await focused(page)})`,
    );
    await press(faq);
    await settle(page);
    assert.equal(await faq.getAttribute("aria-expanded"), "true");
    const did = [];
    const covers = async () => {
      const box = await dialog.boundingBox();
      const size = page.viewportSize();
      assert.equal(await dialog.getAttribute("aria-modal"), "true");
      assert(
        Math.abs(box.x) <= 1 &&
          Math.abs(box.y) <= 1 &&
          Math.abs(box.width - size.width) <= 1 &&
          Math.abs(box.height - size.height) <= 1,
        `it covers the window (${JSON.stringify(box)} in ${JSON.stringify(size)})`,
      );
      assert.equal(
        await surface.getByRole("textbox").count(),
        0,
        "the map behind is hidden from a reader",
      );
      await close.focus();
      await page.keyboard.press("Shift+Tab");
      await settle(page);
      assert.equal(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
        true,
        `Tab stays in it (focus is on ${await focused(page)})`,
      );
    };
    if (wideRoom) {
      const box = await dialog.boundingBox();
      assert.equal(await dialog.getAttribute("aria-modal"), null);
      const under = await map();
      assert(
        Math.abs(box.width - 384) <= 1 &&
          Math.abs(under.x + under.width - box.x - box.width) <= 1 &&
          under.width === across,
        `it is over the map's end, and the map keeps its width (${JSON.stringify(box)}, the map ${across} then ${JSON.stringify(under)})`,
      );
      await press(search);
      await page.keyboard.press("Escape");
      await settle(page);
      assert.equal(await dialog.count(), 1, "the map's Escape leaves it open");
      assert(await has(search), "and focus in the search");
      did.push("over the map's end, and the rest keeps working");
      await page.setViewportSize({ width: 390, height: viewport.height });
      await settle(page);
      assert.equal(await faq.getAttribute("aria-expanded"), "true");
      await covers();
      did.push("over all of it once narrowed, its question still open");
      await page.setViewportSize(viewport);
      await settle(page);
      assert.equal(await dialog.getAttribute("aria-modal"), null);
      assert.equal(await faq.getAttribute("aria-expanded"), "true");
      await faq.focus();
    } else {
      await covers();
      did.push("over the whole window");
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "detached" });
    await settle(page);
    assert(
      await has(trigger),
      `Escape in it gives the control focus (it is on ${await focused(page)})`,
    );
    await press(trigger);
    await dialog.waitFor();
    await settle(page);
    await press(close);
    await dialog.waitFor({ state: "detached" });
    await settle(page);
    assert(
      await has(trigger),
      `the close gives the control focus (it is on ${await focused(page)})`,
    );
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert.equal(
      await search.inputValue(),
      "Harbour",
      "the map kept its words",
    );
    return `opened from its control by Enter and a press, ${did.join(", ")}, and closed by Escape and its button with focus back on the control`;
  },

  /**
   * ClientAppBanner (SDK S5): its action, then its dismiss, each a stop, a
   * press and a hover; the action beside the words where there is room and
   * under the icon and the words, from the icon's edge, where there is not;
   * nothing over the banner's edges. Neither press takes it away: that is
   * the app's.
   */
  async "client-app-banner"(page) {
    const banner = controls(page, ".kozmos-client-app-banner");
    const part = (name) => banner.locator(`.kozmos-client-app-banner-${name}`);
    const [whole, icon, words, action, dismiss] = await Promise.all(
      [banner, part("icon"), part("text"), part("action"), part("dismiss")].map(
        (each) => each.boundingBox(),
      ),
    );
    for (const box of [icon, words, action, dismiss])
      assert(
        box.x >= whole.x - 0.5 &&
          box.x + box.width <= whole.x + whole.width + 0.5,
        `everything is inside the banner (${JSON.stringify({ whole, icon, words, action, dismiss })})`,
      );
    const beside = action.x >= words.x + words.width - 0.5;
    assert(
      beside ||
        (action.y >= Math.max(icon.y + icon.height, words.y + words.height) &&
          Math.abs(action.x - icon.x) <= 1),
      `the action is beside the words or under them, from the icon's edge (${JSON.stringify({ icon, words, action })})`,
    );
    const did = [];
    await focusStart(page);
    for (const button of [part("action"), part("dismiss")]) {
      await page.keyboard.press("Tab");
      did.push(await pressButton(page, button, { tabbed: true }));
      await button.focus();
    }
    await away(page);
    assert.equal(await banner.count(), 1, "the banner is the app's to remove");
    return `the action ${beside ? "beside" : "under"} the words; ${did.join(", then ")}, each reached, pressed and hovered`;
  },

  /**
   * AIInputBar's question (SDK S8): Tab reaches the field, whose pill draws
   * the focus the field itself does not. Send is disabled until there is
   * something to ask, spaces are nothing, and with a question Enter in the
   * field and a press each submit once, never leaving the page. A bar its
   * app holds empty keeps nothing typed; a disabled one takes no focus.
   */
  async "assistant-question"(page) {
    const form = controls(page, "form");
    const field = form.locator("input");
    const send = form.getByRole("button", { name: "Send" });
    const has = (control) =>
      control.evaluate((el) => el === document.activeElement);
    assert.equal(await send.isDisabled(), true, "nothing to send yet");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    if (await field.isDisabled()) {
      assert.equal(
        await form.evaluate((el) => el.contains(document.activeElement)),
        false,
        `Tab passes a disabled bar (focus is on ${await focused(page)})`,
      );
      return "disabled, the field and send both: Tab passes it";
    }
    assert(
      await has(field),
      `Tab reaches the field (focus is on ${await focused(page)})`,
    );
    const pill = field.locator("xpath=..");
    const focusLook = await lookOf(pill);
    await field.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(pill)),
      "the field's pill draws no focus: it looks the same focused and at rest",
    );
    await field.focus();
    await page.keyboard.type("   ");
    await settle(page);
    const held = (await field.inputValue()) === "";
    assert.equal(await send.isDisabled(), true, "spaces are no question");
    await page.keyboard.type("Gate B4?");
    await settle(page);
    if (held) {
      assert.equal(await field.inputValue(), "", "its app holds it empty");
      assert.equal(await send.isDisabled(), true, "and nothing to send");
      return "Tab to the field, its pill draws the focus; its app holds it empty, whatever is typed, and send disabled";
    }
    assert.equal(await field.inputValue(), "   Gate B4?");
    await page.evaluate(() => {
      window.__kozmosSubmits = [];
      addEventListener("submit", (event) =>
        window.__kozmosSubmits.push(event.defaultPrevented),
      );
    });
    await page.keyboard.press("Enter");
    await settle(page);
    assert.deepEqual(
      await page.evaluate(() => window.__kozmosSubmits),
      [true],
      "Enter in the field submits once, and leaves the page where it is",
    );
    await page.keyboard.press("Tab");
    await settle(page);
    await pressButton(page, send, { tabbed: true });
    assert.deepEqual(
      await page.evaluate(() => window.__kozmosSubmits),
      Array(4).fill(true),
      "Enter, Space and a press on send submit once each",
    );
    await field.fill("");
    await settle(page);
    assert.equal(await send.isDisabled(), true, "emptied, nothing to send");
    return "Tab to the field, its pill draws the focus; send disabled for spaces, then Enter in the field, and Enter, Space and a press on send, each submitted once";
  },

  /**
   * AIInputBar's microphone in each state its app holds it in (SDK S8,
   * decision 22): Tab reaches it after the field, unavailable or not, and
   * Enter, Space and a press each fire one click, focus kept. It hovers only
   * where a press starts a conversation, as React's. Its region says nothing
   * for the state it is drawn in.
   */
  async "assistant-voice"(page) {
    const form = controls(page, "form");
    const mic = form.locator("button[type=button]");
    const region = form.locator("[role=status]");
    assert.equal(await mic.count(), 1, "one microphone");
    const name = await mic.getAttribute("aria-label");
    const unavailable = (await mic.getAttribute("aria-disabled")) === "true";
    assert.equal(unavailable, name === "Voice conversation unavailable");
    assert.equal(await mic.getAttribute("aria-pressed"), null);
    await focusStart(page);
    for (const stop of [form.locator("input"), mic]) {
      await page.keyboard.press("Tab");
      await settle(page);
      assert(
        await stop.evaluate((el) => el === document.activeElement),
        `Tab reaches the field, then the microphone (focus is on ${await focused(page)})`,
      );
    }
    await pressButton(page, mic, {
      tabbed: true,
      hovers: name === "Start voice conversation",
    });
    assert.equal(await mic.getAttribute("aria-label"), name, "its app's state");
    assert.equal(await region.textContent(), "", "and nothing said");
    return `Tab to the field, then to "${name}"${unavailable ? ", there though a press does nothing" : ""}; pressed by Enter, Space and a press, and nothing said for the state it is drawn in`;
  },

  /**
   * A spoken conversation from the keyboard (SDK S8, decision 22), as
   * check-storybook-interactions.mjs works React's: the microphone's name
   * says what a press does, one polite region says each change once, focus
   * stays on the microphone, and the empty field says the live state.
   * Everything the region comes to hold is recorded as it happens.
   */
  async "assistant-conversation"(page) {
    const region = controls(page, "form [role=status]");
    const start = page.getByRole("button", {
      name: "Start voice conversation",
    });
    const end = page.getByRole("button", { name: "End voice conversation" });
    const has = (control) =>
      control.evaluate((el) => el === document.activeElement);
    const says = (words) =>
      page.waitForFunction(
        (expected) =>
          document.querySelector(".kozmos-story-surface form [role=status]")
            ?.textContent === expected,
        words,
      );
    const said = () => region.evaluate((el) => el.kozmosSaid);
    assert.equal(await region.getAttribute("aria-live"), "polite");
    assert.equal(await region.textContent(), "", "nothing said as it draws");
    await region.evaluate((el) => {
      el.kozmosSaid = [];
      new MutationObserver(() => el.kozmosSaid.push(el.textContent)).observe(
        el,
        { characterData: true, childList: true, subtree: true },
      );
    });
    await start.focus();
    await page.keyboard.press("Enter");
    await end.waitFor();
    await says("Listening…");
    assert(await has(end), "focus stays on the microphone as it starts");
    assert.equal(
      await controls(page, "input").getAttribute("placeholder"),
      "Listening…",
      "the empty field says so too",
    );
    await page.keyboard.press("Space");
    await start.waitFor();
    await says("Voice conversation ended");
    assert(await has(start), "focus stays on the microphone as it ends");
    const spoken = ["Connecting…", "Listening…", "Voice conversation ended"];
    assert.deepEqual(await said(), spoken, "each change is said once");
    await press(start);
    await end.waitFor();
    await press(end);
    await start.waitFor();
    await says("Voice conversation ended");
    assert.deepEqual(
      await said(),
      [...spoken, "Connecting…", "Voice conversation ended"],
      "called off before it connects, by a press",
    );
    return "Enter started it and Space ended it with focus on the microphone, a press started it and another called it off; each change said once";
  },

  /**
   * AIMessageList (SDK S8): the thread is a Tab stop that draws its focus.
   * Scrolled up from its end it floats "Jump to latest" in its middle, a
   * dot and "New messages below" on it once something new is below
   * (decision 261). Activated from the keyboard it takes the thread to its
   * end, goes, and hands its focus to the thread; a turn that grows is then
   * followed (decision 259), and one that grows while the reader is up the
   * thread leaves them there and puts the dot on the jump. A press on it
   * takes the thread back to its end.
   */
  async "assistant-thread"(page) {
    const thread = controls(page, "[role=log]");
    const jump = page.getByRole("button", { name: "Jump to latest" });
    const has = (control) =>
      control.evaluate((el) => el === document.activeElement);
    const place = () =>
      thread.evaluate((el) => ({
        at: el.scrollTop,
        toEnd: el.scrollHeight - el.clientHeight - el.scrollTop,
      }));
    const ends = async (why) => {
      await page
        .waitForFunction(() => {
          const el = document.querySelector(".kozmos-story-surface [role=log]");
          return el.scrollHeight - el.clientHeight - el.scrollTop <= 1;
        })
        .catch(async () => {
          assert.fail(`${why}: it is ${(await place()).toEnd} px short`);
        });
      await settle(page);
    };
    const news = async () => {
      const described = await jump.evaluate(
        (el) =>
          document.getElementById(el.getAttribute("aria-describedby"))
            .textContent,
      );
      assert.equal(
        described,
        (await jump.locator("span[aria-hidden].bg-primary").count())
          ? "New messages below"
          : "",
        "the dot and the words go together",
      );
      return described !== "";
    };
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert(
      await has(thread),
      `Tab reaches the thread (focus is on ${await focused(page)})`,
    );
    const focusLook = await lookOf(thread);
    await thread.evaluate((el) => el.blur());
    await settle(page);
    assert(
      !same(focusLook, await lookOf(thread)),
      "the thread draws no focus: it looks the same focused and at rest",
    );
    if (!(await jump.count())) {
      assert((await place()).toEnd <= 1, "at its end, it draws no jump");
      return "a Tab stop that draws its focus, at its end with no jump";
    }
    const drawn = await news();
    const [own, around] = await Promise.all([
      jump.boundingBox(),
      thread.boundingBox(),
    ]);
    assert(
      Math.abs(own.x + own.width / 2 - around.x - around.width / 2) <= 1 &&
        own.y >= around.y &&
        own.y + own.height <= around.y + around.height,
      `the jump floats in the thread's middle (${JSON.stringify({ own, around })})`,
    );
    await thread.focus();
    await page.keyboard.press("Tab");
    await settle(page);
    assert(
      await has(jump),
      `Tab reaches the jump (focus is on ${await focused(page)})`,
    );
    const jumpFocus = await lookOf(jump);
    await jump.evaluate((el) => el.blur());
    await settle(page);
    assert(!same(jumpFocus, await lookOf(jump)), "the jump draws no focus");
    await jump.focus();
    await page.keyboard.press("Enter");
    await ends("Enter on the jump takes the thread to its end");
    await jump.waitFor({ state: "detached" });
    assert(
      await has(thread),
      `the jump hands its focus to the thread (it is on ${await focused(page)})`,
    );
    const grow = (words) =>
      thread.evaluate((el, more) => {
        const turn = el.lastElementChild.querySelector(".rounded-container");
        turn.lastChild.after(` ${more}`);
      }, words);
    const words = "It is a quiet walk, and there is a lift. ".repeat(6);
    await grow(words);
    await ends("a turn that grows is followed at the end");
    assert.equal(await jump.count(), 0, "and draws no jump");
    await thread.evaluate((el) => {
      el.scrollTop = 0;
    });
    await jump.waitFor();
    assert.equal(await news(), false, "up the thread, nothing new yet");
    await grow(words);
    await jump.locator("span[aria-hidden].bg-primary").waitFor();
    assert.equal(await news(), true, "a turn that grows below is news");
    assert.equal(
      (await place()).at,
      0,
      "and leaves the reader where they were",
    );
    await press(jump);
    await ends("a press on the jump takes the thread to its end");
    await jump.waitFor({ state: "detached" });
    return `the thread and its jump each a Tab stop, the jump ${drawn ? "with" : "without"} its dot; Enter went to the end with focus on the thread, a turn that grew was followed there and left alone up the thread, and a press went back to the end`;
  },

  /**
   * AICompanionPanel on screen from the start (SDK S8): it takes no focus
   * (decision 16), only its thread scrolls, and its controls are each a Tab
   * stop in reading order: its close, the thread, a result's select, the
   * field and the microphone, buttons pressed and hovered.
   */
  async "assistant-panel"(page) {
    const panel = page.getByRole("region", { name: "Assistant" });
    assert.equal(
      await focused(page),
      "the page",
      "a panel on screen from the start leaves focus where it was",
    );
    assert.deepEqual(
      await panel.evaluate((el) =>
        [el, ...el.querySelectorAll("*")]
          .filter(
            (each) =>
              each.clientHeight &&
              each.scrollHeight - each.clientHeight > 1 &&
              /auto|scroll/.test(getComputedStyle(each).overflowY),
          )
          .map((each) => each.getAttribute("role"))
          .filter((role) => role !== "log"),
      ),
      [],
      "nothing but the thread scrolls",
    );
    const count = await panel
      .locator(
        ":is(button:not([disabled]), input:not([disabled]), [tabindex='0']):visible",
      )
      .evaluateAll((all) => {
        all.forEach((el, index) => (el.dataset.kozmosStop = String(index)));
        return all.length;
      });
    const did = [];
    await focusStart(page);
    for (let index = 0; index < count; index++) {
      const control = panel.locator(`[data-kozmos-stop="${index}"]`);
      await page.keyboard.press("Tab");
      await settle(page);
      const { name, kind } = await control.evaluate((el) => ({
        name: window.__kozmosVue.describe(el),
        kind: el.matches(".kozmos-poi-result-select")
          ? "select"
          : el.localName === "button"
            ? "button"
            : el.localName === "input"
              ? "field"
              : "thread",
      }));
      assert(
        await control.evaluate((el) => el === document.activeElement),
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      if (kind === "select") did.push(await pressSelect(page, control, name));
      else if (kind === "button")
        did.push(
          await pressButton(page, control, {
            tabbed: true,
            hovers:
              (await control.getAttribute("aria-label")) !==
              "End voice conversation",
          }),
        );
      else {
        const surface =
          kind === "field" ? control.locator("xpath=..") : control;
        const focusLook = await lookOf(surface);
        await control.evaluate((el) => el.blur());
        await settle(page);
        assert(
          !same(focusLook, await lookOf(surface)),
          `${name} draws no focus: its look is the same focused and at rest`,
        );
        did.push(kind);
      }
      await control.focus();
    }
    await away(page);
    return `no focus taken; ${count} stop(s), Tab after Tab in reading order: ${did.join("; ")}`;
  },

  /**
   * AICompanionPanel opened and closed (SDK S8), as
   * check-storybook-interactions.mjs works React's: Enter on the button
   * beneath opens it with focus in it, the button it covers is then out of
   * reach, by Tab and by script, and Escape closes it, gives the button back
   * and hands it focus; its close does the same, opened by a press, but in
   * WebKit, whose press leaves no focus on the button to hand back. The close
   * is black in the pale edge (decision 319).
   */
  async "assistant-opens"(page) {
    const ask = page.getByRole("button", { name: "AI search" });
    const panel = page.getByRole("region", { name: "Assistant" });
    const close = panel.getByRole("button", { name: "Close assistant" });
    const has = (control) =>
      control.evaluate((el) => el === document.activeElement);
    const beneath = controls(page, "button").first();
    assert.equal(await panel.count(), 0, "closed, it draws nothing");
    const opens = async (act, how) => {
      await act();
      await panel.waitFor();
      await settle(page);
      assert(
        await has(panel),
        `${how} opens it with focus in it (it is on ${await focused(page)})`,
      );
      assert.equal(
        await beneath.evaluate((el) => {
          el.focus();
          return el === document.activeElement;
        }),
        false,
        "the button it covers is out of reach",
      );
      assert(await has(panel), "and focus stays in the panel");
      assert(
        await beneath.evaluate((el) => el.closest("[inert]") !== null),
        "and inert, so a reader is not told of it either",
      );
      await page.keyboard.press("Shift+Tab");
      await settle(page);
      assert.notEqual(
        await beneath.evaluate((el) => el === document.activeElement),
        true,
        "nor does Shift+Tab reach it",
      );
    };
    const closes = async (act, how, onto = ask) => {
      await act();
      await panel.waitFor({ state: "detached" });
      await settle(page);
      assert.equal(
        await beneath.evaluate((el) => el.closest("[inert]") === null),
        true,
        "what it covered is given back",
      );
      if (onto)
        assert(
          await has(onto),
          `${how} hands focus back to the button (it is on ${await focused(page)})`,
        );
      else
        assert.equal(
          await focused(page),
          "the page",
          `${how} leaves focus where the press had put it`,
        );
    };
    await ask.focus();
    await opens(() => page.keyboard.press("Enter"), "Enter on the button");
    await drawnAsAPlaces(close);
    await close.focus();
    await closes(() => page.keyboard.press("Escape"), "Escape in it");
    // WebKit gives a button that is pressed no focus, and takes it from one
    // that had it: there is then none to hand back, as in React's.
    await page.evaluate(() =>
      addEventListener(
        "click",
        (event) => {
          window.__kozmosOpenerFocused =
            event.target.closest("button") === document.activeElement;
        },
        { capture: true, once: true },
      ),
    );
    await opens(() => press(ask), "a press on the button");
    const pressedFocused = await page.evaluate(
      () => window.__kozmosOpenerFocused,
    );
    assert(
      pressedFocused || ENGINE === "webkit",
      "a press focuses the button, but in WebKit",
    );
    await closes(() => press(close), "its close", pressedFocused ? ask : null);
    return `Enter opened it with focus in it and the button beneath out of reach, and Escape closed it onto the button; a press opened it and its close closed it${pressedFocused ? " the same" : ", with no focus to hand back"}`;
  },

  /**
   * ManoeuvreCard (SDK S7), as check-navigation-examples.mjs works React's.
   * Closed, its instruction is the one stop: Enter, Space and a press each
   * open the itinerary, and the grab bar, silent then and no stop, opens it
   * by a press and takes no focus. Open, focus is on the itinerary's group,
   * which scrolls to its end by keyboard where it is taller than its room,
   * and the bar is the next stop, which closes the card with focus back on
   * the instruction. A card its story draws open is closed by its bar first.
   */
  async "manoeuvre-card"(page) {
    const card = controls(page, ".kozmos-manoeuvre-card");
    assert.equal(await card.count(), 1, "the story draws one card");
    const row = card.locator(".kozmos-manoeuvre-row");
    const list = card.locator(".kozmos-manoeuvre-itinerary");
    const bar = card.locator(".kozmos-manoeuvre-disclosure");
    const has = async (control, when) =>
      assert.equal(
        (await control.count()) === 1 &&
          (await control.evaluate((el) => el === document.activeElement)),
        true,
        `${when} (focus is on ${await focused(page)})`,
      );
    const drawsFocus = async (control, what) => {
      const own = await lookOf(control);
      await control.evaluate((el) => el.blur());
      await settle(page);
      assert(
        !same(own, await lookOf(control)),
        `${what} draws no focus: its look is the same focused from the keyboard and at rest`,
      );
      await control.focus();
    };
    // Its top: the bar's 44 reaches up over the row's foot (decision 74).
    const pressRow = () => press(row, { position: { x: 16, y: 6 } });
    const did = [];
    if (await list.count()) {
      await focusStart(page);
      await page.keyboard.press("Tab");
      await settle(page);
      await has(list, "Tab reaches the open itinerary");
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await settle(page);
      await has(row, "Enter on the bar closes the card onto its instruction");
      did.push("drawn open, closed by its bar");
    }
    const silent = () =>
      bar.evaluate((el) => [el.getAttribute("aria-hidden"), el.tabIndex]);
    assert.deepEqual(await silent(), ["true", -1], "the closed bar is silent");
    await focusStart(page);
    await fromTheTop(page);
    await page.keyboard.press("Tab");
    await settle(page);
    await has(row, "Tab reaches the instruction");
    await drawsFocus(row, "the instruction");
    for (const key of ["Enter", "Space"]) {
      await page.keyboard.press(key);
      await settle(page);
      assert.equal(await row.count(), 0, `${key} opens the itinerary`);
      await has(list, `${key} on the instruction gives the itinerary focus`);
      if (key === "Enter") {
        await drawsFocus(list, "the itinerary");
        const most = await list.evaluate(
          (el) => el.scrollHeight - el.clientHeight,
        );
        if (most > 1) {
          await readingSettled(list, (el) => el.scrollTop, {
            act: () => page.keyboard.press("End"),
            moves: true,
          });
          const at = await list.evaluate((el) => el.scrollTop);
          assert(
            at >= most - 1,
            `End takes the itinerary to its end (it is at ${at} of ${most})`,
          );
          did.push(`its itinerary ${Math.round(most)} px to its end`);
        }
      }
      await page.keyboard.press("Tab");
      await settle(page);
      await has(bar, "Tab goes from the itinerary to the bar");
      if (key === "Enter") await drawsFocus(bar, "the bar");
      assert.deepEqual(await silent(), [null, 0], "the open bar is a stop");
      await page.keyboard.press(key);
      await settle(page);
      assert.equal(await list.count(), 0, `${key} on the bar closes the card`);
      await has(row, `${key} on the bar gives the instruction focus`);
    }
    did.push("opened and closed by Enter and by Space");
    await row.evaluate((el) => el.blur());
    for (const [what, open] of [
      ["its instruction", pressRow],
      ["its silent bar", () => press(bar)],
    ]) {
      await open();
      await settle(page);
      assert.equal(await list.count(), 1, `a press on ${what} opens the card`);
      assert.equal(
        await bar.evaluate(
          (el, byBar) => byBar && el === document.activeElement,
          open !== pressRow,
        ),
        false,
        "the bar took no focus while it was silent",
      );
      await press(bar);
      await settle(page);
      assert.equal(await row.count(), 1, "a press on the bar closes it");
    }
    did.push("and by a press on its instruction and on its bar");
    await away(page);
    return did.join(", ");
  },

  /**
   * The navigation screen of "Examples/Navigation/Guidance" (SDK S7), over
   * the shell: its card, as manoeuvre-card; then the product's own updates.
   * Next step changes the instruction, and the itinerary's current step with
   * it; an advance takes the visitor along the rail and off the distance;
   * without a live position the rail is an image with nobody on it; and End
   * is a stop that takes the journey back to its first step.
   */
  async guidance(page) {
    const did = [await INTERACTIONS["manoeuvre-card"](page)];
    const summary = controls(page, "[data-navigation-summary]");
    const words = () =>
      controls(page, ".kozmos-manoeuvre-instruction").textContent();
    const fixture = (name) => page.getByRole("button", { name, exact: true });
    const visitor = summary.locator(".kozmos-route-track-location");
    const position = async () =>
      Number(await visitor.getAttribute("data-position"));
    const first = await words();
    await press(fixture("Next step"));
    await settle(page);
    const second = await words();
    assert.notEqual(second, first, "Next step changes the instruction");
    await press(controls(page, ".kozmos-manoeuvre-row"), {
      position: { x: 16, y: 6 },
    });
    await settle(page);
    assert.equal(
      (await controls(page, '[aria-current="step"]').textContent()).trim(),
      second.trim(),
      "the itinerary's current step is the card's",
    );
    await press(controls(page, ".kozmos-manoeuvre-disclosure"));
    await settle(page);
    did.push(`on to "${second.trim()}"`);
    const at = await position();
    const left = await summary.textContent();
    const from = await visitor.boundingBox();
    await press(fixture("Advance within leg"));
    await settle(page);
    assert((await position()) > at, "an advance moves the visitor on");
    assert((await visitor.boundingBox()).x > from.x, "along the rail");
    assert.notEqual(await summary.textContent(), left, "and off the distance");
    did.push("a quarter of the leg along the rail");
    await press(fixture("Live position"));
    await settle(page);
    assert.equal(await visitor.count(), 0, "with no live position, nobody");
    assert.equal(
      await summary.getByRole("img", { name: /Selected section/ }).count(),
      1,
      "is on a rail that is an image of its section",
    );
    await press(fixture("Live position"));
    await settle(page);
    assert.equal(await visitor.count(), 1, "and somebody again with one");
    did.push("its position taken away and given back");
    const end = summary.getByRole("button", { name: "End", exact: true });
    await tabTo(page, end, "End");
    await pressButton(page, end, { tabbed: true });
    assert.equal(await words(), first, "End takes it to its first step");
    did.push("End back to its start");
    return did.join("; ");
  },

  /**
   * A guidance screen, in the visitor's language (SDK S7): the card, a notice
   * over the map, the corners and the sheet stand clear of one another as they
   * are drawn (GAP-338). Then the card, as manoeuvre-card where it opens into
   * the steps; on a phone on its side it pulls the sheet up over itself
   * (decision 336). Then End, a stop pressed and hovered.
   */
  async "guidance-phone"(page) {
    // As drawn, before a press scrolls anything into view. What the shell has
    // no room for it takes out of view, still in its place, as in the box of
    // a phone on its side that a phone's page narrows: the corners are hidden
    // and a notice, which is still announced, is clipped to nothing.
    const parts = await controls(
      page,
      ":is(.kozmos-manoeuvre-card, .kozmos-map-status-pill, [aria-label='Map corner controls'] button, aside)",
    ).evaluateAll((all) =>
      all
        .filter((el) => {
          if (getComputedStyle(el).visibility !== "visible") return false;
          for (let box = el; box; box = box.parentElement)
            if (getComputedStyle(box).clipPath === "inset(50%)") return false;
          return true;
        })
        .map((el) => {
          const { left, top, right, bottom } = el.getBoundingClientRect();
          return {
            what: window.__kozmosVue.describe(el),
            left,
            top,
            right,
            bottom,
          };
        })
        .filter((box) => box.right > box.left && box.bottom > box.top),
    );
    const onItsSide = await controls(page, "[data-map-screen]").evaluate(
      (el) =>
        el.dataset.mapScreen === "phone" && el.clientWidth > el.clientHeight,
    );
    assert(
      parts.length >= (onItsSide ? 1 : 2),
      "the screen draws a card and a sheet",
    );
    for (const [index, a] of parts.entries())
      for (const b of parts.slice(index + 1))
        assert(
          a.right <= b.left + 0.5 ||
            b.right <= a.left + 0.5 ||
            a.bottom <= b.top + 0.5 ||
            b.bottom <= a.top + 0.5,
          `nothing stands on another (${JSON.stringify([a, b])})`,
        );
    const did = [];
    const card = controls(page, ".kozmos-manoeuvre-card");
    if (!onItsSide) did.push(await INTERACTIONS["manoeuvre-card"](page));
    else {
      const grip = controls(page, "aside [role=slider]");
      const has = (control) =>
        control.evaluate((el) => el === document.activeElement);
      if ((await grip.getAttribute("aria-valuenow")) !== "0") {
        await grip.focus();
        await page.keyboard.press("Home");
        await card.waitFor();
        await settle(page);
      }
      const row = card.locator(".kozmos-manoeuvre-row");
      // A page that narrows its box leaves no column beside the map: the
      // sheet then comes up under the turn, and not over it.
      const covers = await controls(page, "[data-map-screen]").evaluate(
        (el) => el.clientWidth >= 560,
      );
      await tabTo(page, row, "the turn");
      await page.keyboard.press("Enter");
      await card.waitFor({ state: covers ? "hidden" : "visible" });
      await settle(page);
      assert(
        await has(covers ? grip : row),
        "covered, the turn gives its focus to the grip, and keeps it in view",
      );
      assert.equal(
        await grip.getAttribute("aria-valuenow"),
        await grip.getAttribute("aria-valuemax"),
        "the turn pulls the sheet up",
      );
      await grip.focus();
      await page.keyboard.press("Home");
      await card.waitFor();
      await settle(page);
      assert(await has(grip), "put down, the sheet keeps the focus");
      did.push(
        `Enter pulled the steps up ${covers ? "over" : "under"} the turn, and Home put them down`,
      );
    }
    const end = controls(page, "[data-navigation-summary] h2 ~ button");
    await tabTo(page, end, "End");
    did.push(await pressButton(page, end, { tabbed: true }));
    return `${did.join("; ")} pressed and hovered; ${parts.length} parts clear of one another`;
  },

  /**
   * The navigation screen with no live position, a desktop's (decisions 338 and
   * 351): no turn and nothing in its place, so the panel starts 16 down with the
   * destination, whose close, 8 from the panel's top and its side, is pressed
   * and hovered. Every step is under it, and none is the current one. From and
   * To each have a Change, and step-free keeps its corner.
   */
  async "guidance-not-located"(page) {
    assert.equal(
      await controls(page, ".kozmos-manoeuvre-card").count(),
      0,
      "there is no turn",
    );
    const steps = controls(page, "aside section ol > li");
    assert((await steps.count()) > 3, "the steps are in the panel");
    assert.equal(
      await controls(page, "aside [aria-current]").count(),
      0,
      "and none is the current one",
    );
    const close = controls(page, "[data-navigation-summary] h2 ~ button");
    const at = await close.evaluate((el) => {
      const panel = el.closest("aside");
      const [own, box, name] = [
        el,
        panel,
        el.closest("[data-navigation-summary]"),
      ].map((each) => each.getBoundingClientRect());
      const line = panel.clientTop;
      return {
        over: own.top - box.top - line,
        side: box.right - own.right - line,
        name: name.top - box.top - line,
      };
    });
    assert(
      Math.abs(at.over - 8) <= 1 &&
        Math.abs(at.side - 8) <= 1 &&
        Math.abs(at.name - 16) <= 1,
      `the panel starts with the destination, its close in the corner (${JSON.stringify(at)})`,
    );
    const did = [];
    const changes = controls(page, "aside section li button");
    assert.equal(await changes.count(), 2, "From and To have a Change each");
    for (const [name, button] of [
      ["the close", close],
      ["step-free", controls(page, "button[aria-label^='Step-free']")],
      ["From's Change", changes.first()],
      ["To's Change", changes.last()],
    ]) {
      // On a phone's width the steps are in the sheet, which is pulled up.
      const grip = controls(page, "aside [role=slider]");
      if (name === "From's Change" && (await grip.count())) {
        await grip.focus();
        await page.keyboard.press("End");
        await settle(page);
      }
      await tabTo(page, button, name);
      did.push(await pressButton(page, button, { tabbed: true }));
    }
    return `${did.join(", ")} pressed and hovered; the close is ${at.over} from the panel's top and ${at.side} from its side`;
  },

  /**
   * RouteSummary (SDK S7): each button, Tab after Tab in reading order,
   * pressed and hovered. One that is unavailable (`aria-disabled`) is a stop
   * that keeps its focus and draws nothing for the pointer. On a card of its
   * own, End is as far in from the side as from the top (decision 314): in
   * the middle of an estimate, in the corner of the navigation layout.
   */
  async "route-summary"(page) {
    const all = await controls(page, "button").all();
    assert(all.length > 0, "the summary draws a button");
    const did = [];
    await focusStart(page);
    for (const button of all) {
      await page.keyboard.press("Tab");
      await settle(page);
      if ((await button.getAttribute("aria-disabled")) !== "true")
        did.push(await pressButton(page, button, { tabbed: true }));
      else {
        const name = await button.evaluate((el) =>
          window.__kozmosVue.describe(el),
        );
        const stays = async (when) =>
          assert.equal(
            await button.evaluate((el) => el === document.activeElement),
            true,
            `${when} ${name} (focus is on ${await focused(page)})`,
          );
        await stays("Tab reaches");
        await page.keyboard.press("Enter");
        await settle(page);
        await stays("Enter leaves focus on");
        await button.evaluate((el) => el.blur());
        await settle(page);
        const rest = await hoverLookOf(button);
        const at = await middleOf(button);
        await pointAt(page, at.x, at.y);
        await settle(page);
        if (PHONE) skip(`${name}'s hover`, NO_HOVER);
        else
          assert(
            same(await hoverLookOf(button), rest),
            `${name}, unavailable, draws nothing for the pointer`,
          );
        await away(page);
        did.push(`${name}, unavailable`);
      }
      await button.focus();
    }
    const ends = await page.evaluate(() =>
      [
        ...document.querySelectorAll(
          '[data-presentation="standalone"] h2 ~ button, [data-presentation="standalone"] div:has(> h2) ~ button, .kozmos-story-surface [aria-label="End route"]',
        ),
      ].map((end) => {
        const card = end.closest(
          ".kozmos-surface-solid, .kozmos-surface-glass",
        );
        const [own, box] = [end, card].map((el) => el.getBoundingClientRect());
        const line = parseFloat(getComputedStyle(card).borderTopWidth);
        const rtl = getComputedStyle(card).direction === "rtl";
        return {
          over: own.top - box.top - line,
          side: (rtl ? own.left - box.left : box.right - own.right) - line,
        };
      }),
    );
    for (const { over, side } of ends)
      assert(
        Math.abs(over - side) <= 1,
        `End is as far in from the side as from the top (${side} and ${over})`,
      );
    return `${did.join(", then ")}, Tab after Tab${ends.length ? `; End ${ends.map(({ side }) => side).join(", ")} in from the corner` : ""}`;
  },

  /**
   * ArrivalPanel (SDK S7): Done, its one button and as wide as the panel's
   * inside, a stop pressed and hovered, or unavailable while the product
   * finishes. A photo that cannot load leaves a mark in its place.
   */
  async "arrival-panel"(page) {
    const panel = controls(page, ".kozmos-arrival-panel");
    const done = panel.locator("button");
    assert.equal(await done.count(), 1, "the panel draws one button");
    const [outer, own] = await panel.evaluate((el) => {
      const style = getComputedStyle(el);
      const sides = [
        style.paddingLeft,
        style.paddingRight,
        style.borderLeftWidth,
        style.borderRightWidth,
      ].reduce((total, each) => total + parseFloat(each), 0);
      return [
        el.getBoundingClientRect().width - sides,
        el.querySelector("button").getBoundingClientRect().width,
      ];
    });
    assert(
      Math.abs(outer - own) <= 1,
      `Done is as wide as the panel's inside (${own} of ${outer})`,
    );
    const photo = panel.locator("[data-destination-media]");
    const drawn = [];
    if (await photo.count()) {
      await panel.locator('[data-destination-media="fallback"]').waitFor();
      assert.equal(await photo.locator("svg").count(), 1, "it draws a mark");
      drawn.push("a mark for the photo that is missing");
    }
    drawn.push(
      (await done.isDisabled())
        ? `Done ${await unavailable(page)}`
        : `${await pressButton(page, done)}: Tab, a focus, Enter, Space, a hover and a click`,
    );
    return drawn.join("; ");
  },

  /**
   * RouteProgressRail's Walking (SDK S7): the position its story steps along
   * moves the visitor on along the rail, and the figure walks while it does
   * (decision 237), its frames turning.
   */
  async "route-rail-walk"(page) {
    const visitor = controls(page, ".kozmos-route-track-location");
    const read = () =>
      visitor.evaluate((el) => ({
        at: Number(el.dataset.position),
        x: el.getBoundingClientRect().x,
        walks: el.hasAttribute("data-moving"),
        turns: el
          .getAnimations({ subtree: true })
          .some((each) => each.playState === "running"),
      }));
    const first = await read();
    // The story goes back to its start once it is at the next waypoint.
    await page.waitForFunction(
      (before) =>
        Number(
          document.querySelector(".kozmos-route-track-location").dataset
            .position,
        ) >
        before + 0.004,
      first.at,
    );
    const then = await read();
    assert(then.x > first.x, `it moves along (${first.x} to ${then.x})`);
    assert.equal(then.walks, true, "the figure walks while it moves");
    const still = await page.evaluate(
      () => matchMedia("(prefers-reduced-motion: reduce)").matches,
    );
    assert.equal(
      then.turns,
      !still,
      "its frames turn, unless motion is reduced",
    );
    return `${first.at} to ${then.at}, the figure walking`;
  },

  /**
   * AdaptiveMapShell (SDK S9): every control the shell hosts, Tab after Tab
   * in reading order, the map's regions first and the panel last. The
   * sheet's handle is driven by driveHandle; a button is pressed and
   * hovered, a result card's select as pressSelect; a control that opens a
   * list or a column (LanguageSwitcher, FloorSelector) opens it inside the
   * map and closes it on Escape, focus back on it; a credit's link fires one
   * click for Enter and for a press; and a field, or a place's strip of
   * actions, is a stop that draws its focus: its host holds a field's words,
   * and place-details drives the strip. Where the shell hosts the logo and
   * credits, they keep one place and touch nothing but a status, narrow and
   * wide and at each detent (decision 296).
   */
  async "map-shell"(page) {
    await stayOnPage(page);
    // Each by a mark of its own: a corner's controls leave the page while the
    // sheet is at its tallest, so a control's place among those drawn moves.
    const count = await controls(
      page,
      ":is(a[href], button:not([disabled]), input:not([disabled]), [role=slider], .kozmos-poi-actions):visible",
    ).evaluateAll((all) => {
      all.forEach((el, index) => (el.dataset.kozmosStop = String(index)));
      return all.length;
    });
    const all = Array.from({ length: count }, (_, index) =>
      controls(page, `[data-kozmos-stop="${index}"]`),
    );
    assert(all.length > 0, "the shell hosts a control");
    const did = [];
    await focusStart(page);
    for (const control of all) {
      // WebKit's Tab passes a link where Full Keyboard Access is off, as on
      // a Mac; its Option-Tab stops at every control (check-map-attribution).
      const link = await control.evaluate((el) => el.localName === "a");
      await page.keyboard.press(
        link && ENGINE === "webkit" ? "Alt+Tab" : "Tab",
      );
      await settle(page);
      await pastRouteScroller(page, control);
      const { name, kind } = await control.evaluate((el) => ({
        name: window.__kozmosVue.describe(el),
        kind: el.matches(".kozmos-map-sheet-handle")
          ? "handle"
          : el.matches("[role=combobox], [aria-haspopup]")
            ? "popup"
            : el.matches(".kozmos-poi-result-select")
              ? "select"
              : el.localName,
      }));
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${name} (focus is on ${await focused(page)})`,
      );
      if (kind === "handle")
        did.push(
          `the handle, its detents ${(await driveHandle(page, control)).join(", ")} tall`,
        );
      else if (kind === "popup") {
        await page.keyboard.press("Enter");
        await settle(page);
        const popup = page.locator("[role=listbox], [role=dialog]");
        assert.equal(await popup.count(), 1, `Enter opens ${name}`);
        const [inside, map] = await Promise.all([
          popup.boundingBox(),
          controls(page, "[data-panel-presentation]").boundingBox(),
        ]);
        // MapInfo's, over the whole window where the map has no room beside it.
        const covers = await popup.evaluate(
          (el) => el.dataset.presentation === "full-screen",
        );
        assert(
          covers ||
            (inside.y >= map.y - 0.5 &&
              inside.y + inside.height <= map.y + map.height + 0.5),
          `what ${name} opens stays in the shell (${inside.y} to ${inside.y + inside.height} in ${map.y} to ${map.y + map.height})`,
        );
        await page.keyboard.press("Escape");
        await settle(page);
        assert.equal(await popup.count(), 0, `Escape closes ${name}`);
        assert.equal(
          await control.evaluate((el) => el === document.activeElement),
          true,
          `Escape hands focus back to ${name} (focus is on ${await focused(page)})`,
        );
        did.push(`${name} opened and closed`);
      } else if (kind === "select")
        did.push(await pressSelect(page, control, name));
      else if (kind === "button")
        did.push(await pressButton(page, control, { tabbed: true }));
      else {
        const focusLook = await control.evaluate((el) =>
          window.__kozmosVue.look(el.parentElement),
        );
        const own = await lookOf(control);
        await control.evaluate((el) => el.blur());
        await settle(page);
        assert(
          !same(own, await lookOf(control)) ||
            !same(
              focusLook,
              await control.evaluate((el) =>
                window.__kozmosVue.look(el.parentElement),
              ),
            ),
          `${name} draws no focus: its look is the same focused from the keyboard and at rest`,
        );
        if (kind === "a") {
          await control.focus();
          for (const [by, act] of [
            ["Enter", () => page.keyboard.press("Enter")],
            ["a press", () => press(control)],
          ]) {
            const before = await clicks(page);
            await act();
            await settle(page);
            assert.equal(
              (await clicks(page)) - before,
              1,
              `${by} on ${name} fires one click`,
            );
          }
        }
        did.push(name);
      }
      await away(page);
      // Focus back on it, so the next Tab is the next control's.
      await control.focus();
    }
    if (
      (await page.locator("[data-kozmos-attribution]").count()) &&
      (await page.locator('[data-theme="light"]').count())
    ) {
      await away(page);
      const { read, drawn } = await holdMapCredits(page, {
        widths: [320, 390, 1000],
      });
      did.push(
        `the logo and credits in one place in ${drawn} of ${read} layouts`,
      );
    }
    // Tab brings a row into the list of a sheet put away, which scrolls by
    // no more than the row is short of: by one pixel where the shell is 669
    // by 951, and target-size then finds the sheet's handle a pixel too near
    // the search field, whose top the scroller clips. As for the list whose
    // cards a press brings in, it is scanned here, scrolled, by every rule
    // but that one, and goes back to its start for the scan after the
    // interaction, which holds target-size.
    const scrolledLists = page.locator("[data-kozmos-scroller]");
    const left = await scrolledLists.evaluateAll((lists) =>
      Math.max(0, ...lists.map((list) => list.scrollTop)),
    );
    if (left > 0) {
      await away(page);
      const scrolled = await axeFinds(page, ["target-size"]);
      assert(
        !scrolled.length,
        `axe finds ${scrolled.join("; ")} with the panel's list scrolled`,
      );
      await scrolledLists.evaluateAll((lists) =>
        lists.forEach((list) => list.scrollTo({ top: 0, behavior: "instant" })),
      );
      await settle(page);
      did.push(
        `the panel's list scanned ${Math.round(left)} down, and put back`,
      );
    }
    return `${all.length} stop(s), Tab after Tab in reading order: ${did.join("; ")}`;
  },

  /**
   * The shell's bottom sheet (AdaptiveMapShell's Sheet), as
   * check-map-sheet.mjs drives React's: it rests at its medium detent, 54 %
   * of the shell; a drag anywhere on it moves it a pixel for a pixel and it
   * eases to the nearest of a fifth, 54 % and 94 %. Its list is held until
   * it is at the tallest: there an upward drag is the list's, a downward one
   * the list's until it is back at its top, and then the sheet's. A finger
   * does the same in Chromium's phone, where the browser pans the list
   * itself; then the handle, as driveHandle.
   */
  async "map-sheet"(page) {
    const start = await sheetAt(page);
    const { x, room } = start;
    const rests = {
      low: Math.max(room * 0.2, 112),
      medium: room * 0.54,
      large: room * 0.94,
    };
    const near = (sheet, detent, what) =>
      assert(
        Math.abs(sheet.height - rests[detent]) <= 1.5,
        `${what}: the sheet is ${sheet.height.toFixed(1)} tall, not ${rests[detent].toFixed(1)}`,
      );
    near(start, "medium", "at first the sheet rests at medium");
    // On the row above the list, and on the list's second row, wherever the
    // sheet is.
    const header = (sheet) => sheet.top + 40;
    const row = (sheet) => sheet.top + 120;
    const drives = ["the mouse"];
    if (PHONE && CHROMIUM) drives.push("a finger");
    else if (PHONE)
      skip(
        "the finger's own scroll of the list, and its hand-over to the sheet",
        "Playwright has no touch swipe in WebKit, whose sheet is dragged by the mouse here",
      );
    for (const by of drives) {
      const finger = by === "a finger";
      const drag = async (from, dy, moves = true) =>
        dragSheet(page, x, from(await sheetAt(page)), dy, { moves, finger });
      near(await drag(header, -100), "medium", `100 up by ${by} falls back`);
      near(await drag(header, -200), "large", `200 up by ${by}`);
      if (finger) {
        const list = await drag(row, -200);
        near(list, "large", "a finger up the list leaves the sheet");
        assert(list.scrolled > 60, `a finger scrolls it (${list.scrolled})`);
        const back = await drag(row, 400);
        near(back, "large", "a finger down a scrolled list leaves the sheet");
        assert.equal(back.scrolled, 0, "and brings the list to its top");
      } else {
        near(
          await drag(row, -150, false),
          "large",
          "a drag up the list leaves the sheet",
        );
        const scroller = controls(page, `${SHEET} [data-kozmos-scroller]`);
        // Playwright has no wheel in WebKit's phone; the list is scrolled
        // as its keys or a finger would leave it.
        const scroll = (top) =>
          sheetRests(
            page,
            () => scroller.evaluate((el, to) => void el.scrollTo(0, to), top),
            { moves: true },
          );
        await scroll(300);
        near(
          await drag(row, 120, false),
          "large",
          "a drag down a scrolled list leaves the sheet",
        );
        await scroll(0);
      }
      near(await drag(row, 200), "medium", `200 down the list by ${by}`);
      const held = await drag(row, -160);
      near(held, "large", `160 up a row at medium by ${by} grows the sheet`);
      assert.equal(held.scrolled, 0, "and scrolls no list");
      near(await drag(header, 200), "medium", `200 down by ${by}`);
      near(await drag(header, 200), "low", `200 down again by ${by}`);
      near(await drag(header, 240 * -1), "medium", `240 up by ${by}`);
    }
    if (!PHONE) {
      await page.mouse.move(x, row(await sheetAt(page)));
      const wheeled = await sheetRests(page, () => page.mouse.wheel(0, 300), {
        moves: false,
      });
      assert.equal(wheeled.scrolled, 0, "a wheel scrolls no list at medium");
    }
    const handle = controls(page, HANDLE);
    await focusStart(page);
    for (let stops = 0; stops < 3; stops++) {
      await page.keyboard.press("Tab");
      if (await handle.evaluate((el) => el === document.activeElement)) break;
    }
    await settle(page);
    assert.equal(
      await handle.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the sheet's handle (focus is on ${await focused(page)})`,
    );
    const heights = await driveHandle(page, handle);
    return `dragged by ${drives.join(" and ")} from its header and its list, the list held below the tallest detent; its handle, by keys, presses and a drag, over ${heights.join(", ")}`;
  },

  /**
   * A long group open in the sheet (AdaptiveMapShell's SheetWithOpenGroup,
   * decision 293), as check-map-sheet.mjs drives React's: a drag on a member
   * is the sheet's below the tallest detent; at it, one down a scrolled group
   * is the group's, then the list's, and only then pulls the sheet. By the
   * handle's keys the sheet folds to its peek and grows back: Hide is in view
   * and the same member at the group's top at every detent.
   */
  async "map-sheet-group"(page) {
    const members = controls(page, ".kozmos-poi-result-group > ul").first();
    const list = controls(page, `${SHEET} [data-kozmos-scroller]`);
    const { x, room } = await sheetAt(page);
    const groupAt = () =>
      members.evaluate((node) => {
        const content = node.closest("[data-kozmos-scroller]");
        const view = content.getBoundingClientRect();
        const hide = node.nextElementSibling.getBoundingClientRect();
        const { top } = node.getBoundingClientRect();
        return {
          top,
          inner: node.scrollTop,
          list: content.scrollTop,
          first: [...node.children].findIndex(
            (row) => row.getBoundingClientRect().top >= top - 1,
          ),
          hide: [hide.top - view.top, view.bottom - hide.bottom],
        };
      });
    const hideShows = ({ hide }, when) =>
      assert(
        hide.every((clear) => clear >= -1),
        `${when}, Hide is out of view: ${hide} from what the sheet shows`,
      );
    const rests = async (share, when) => {
      const { height } = await sheetAt(page);
      assert(
        Math.abs(height - room * share) <= 1.5,
        `${when}: the sheet is ${height} tall, not ${room * share}`,
      );
    };
    const scroll = async (what, top) => {
      await sheetRests(
        page,
        () => what.evaluate((el, to) => void (el.scrollTop = to), top),
        { moves: true },
      );
      // The content's touch-action changes a render later, and the browser
      // reads it off a drawn frame when a finger lands.
      await settle(page);
    };
    hideShows(await groupAt(), "at medium");
    const drives = ["the mouse"];
    if (PHONE && CHROMIUM) drives.push("a finger");
    else if (PHONE)
      skip(
        "the finger's own scroll of the group and of the list",
        "Playwright has no touch swipe in WebKit, whose sheet is dragged by the mouse here",
      );
    for (const by of drives) {
      const finger = by === "a finger";
      const drag = async (dy, moves) =>
        dragSheet(page, x, (await groupAt()).top + 80, dy, { moves, finger });
      await rests(0.54, `before ${by}`);
      await drag(-200, true);
      await rests(0.94, `${by} up a member at medium grows the sheet`);
      const grown = await groupAt();
      assert.equal(grown.inner, 0, `${by} at medium scrolls no member`);
      hideShows(grown, `at the tallest, by ${by}`);
      // Scrolled once, and then by fingers alone, as a person does it:
      // Chromium carries no pan on from a group that a script has moved
      // since a finger did.
      if (finger) {
        await scroll(members, 150);
        await scroll(list, 60);
        const places = [];
        for (const what of ["the group", "the list"]) {
          await drag(220, true);
          await rests(
            0.94,
            `a finger down ${what}, scrolled, leaves the sheet`,
          );
          const now = await groupAt();
          places.push([now.inner, now.list]);
        }
        assert.deepEqual(
          places,
          [
            [0, 60],
            [0, 0],
          ],
          "a finger down scrolls the group back, then the list",
        );
      } else {
        for (const [what, scroller] of [
          ["the group", members],
          ["the list", list],
        ]) {
          await scroll(scroller, 60);
          await drag(220, false);
          await rests(
            0.94,
            `the mouse down ${what}, scrolled, leaves the sheet`,
          );
          await scroll(scroller, 0);
        }
      }
      await drag(220, true);
      await rests(0.54, `${by} down both at their tops pulls the sheet`);
    }
    await controls(page, HANDLE).focus();
    const key = (name) =>
      sheetRests(page, () => page.keyboard.press(name), { moves: true });
    await key("End");
    await scroll(members, 1000);
    const { inner, first } = await groupAt();
    assert(first > 3, `the group is scrolled (${first})`);
    for (const [name, when] of [
      ["ArrowDown", "at medium"],
      ["Home", "at its peek"],
      ["ArrowUp", "at medium from its peek"],
      ["Home", "at its peek again"],
      ["End", "at the tallest from its peek"],
    ]) {
      await key(name);
      const now = await groupAt();
      assert.deepEqual(
        [now.inner, now.first],
        [inner, first],
        `${when}, the group keeps its place`,
      );
      hideShows(now, when);
    }
    return `dragged by ${drives.join(" and ")}: the sheet's below the tallest detent, then the group's, the list's and the sheet's; member ${first + 1} at the group's top and Hide in view at every detent`;
  },

  /**
   * A collapsed sheet over a peek anchor (AdaptiveMapShell's
   * SheetPeekAnchor): it rests 16 under the Go row, within a quarter and
   * three quarters of the shell, with the card's text below it unseen; then
   * its controls, as map-shell.
   */
  async "map-sheet-peek"(page) {
    const { top, height, room } = await sheetAt(page);
    const go = await controls(page, "[data-testid=card-go]").boundingBox();
    const body = await controls(page, "[data-testid=card-body]").boundingBox();
    const anchor = go.y + go.height - top + 16;
    assert(
      Math.abs(height - Math.min(Math.max(anchor, room * 0.24), room * 0.72)) <=
        1.5,
      `the sheet is ${height} tall, not 16 under the Go row (${anchor})`,
    );
    assert(
      height > Math.max(room * 0.2, 112) + 20,
      `the peek is no taller than a fifth: ${height}`,
    );
    assert(body.y > top + height - 40, "the card's text shows under the peek");
    return `it rests 16 under the Go row; ${await INTERACTIONS["map-shell"](page)}`;
  },

  /**
   * AdaptiveMapShell's ExitBuilding: the exit stands above the map's
   * information at the top end, across the map from the panel, and Tab
   * reaches it first; Enter on it leaves the building, so the exit, the
   * step-free button and the floors go, and focus is on the search in the
   * panel, never lost with the button; a press on Enter Main Mall brings
   * them back. In a phone's layout the exit is not drawn.
   */
  async "exit-building"(page) {
    const button = (name) =>
      page.locator(".kozmos-story-surface").getByRole("button", { name });
    const search = controls(page, "input").first();
    // Decision 298: a phone's map has the information alone.
    const phone = async () => {
      assert.equal(
        await button("Exit Main Mall").count(),
        0,
        "a phone's map shows no exit",
      );
      assert.equal(
        await button("Map information").isVisible(),
        true,
        "and keeps its information",
      );
    };
    if (PHONE) {
      await phone();
      return "no exit on a phone's map, which keeps its information";
    }
    const [exit, information] = await Promise.all(
      ["Exit Main Mall", "Map information"].map((name) =>
        button(name).boundingBox(),
      ),
    );
    assert.ok(
      exit.y + exit.height <= information.y &&
        Math.abs(exit.x + exit.width - information.x - information.width) < 1,
      `the exit stands above the information, their ends level: ${JSON.stringify({ exit, information })}`,
    );
    await focusStart(page);
    for (const [what, control] of [
      ["the exit", button("Exit Main Mall")],
      ["the map's information", button("Map information")],
    ]) {
      await page.keyboard.press("Tab");
      await settle(page);
      assert.equal(
        await control.evaluate((el) => el === document.activeElement),
        true,
        `Tab reaches ${what} (focus is on ${await focused(page)})`,
      );
    }
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await button("Exit Main Mall").count(),
      0,
      "the exit goes once the map is out of the building",
    );
    assert.equal(await button("Step-free").count(), 0, "so does step-free");
    assert.equal(
      await search.evaluate((el) => el === document.activeElement),
      true,
      `focus moves to the search (focus is on ${await focused(page)})`,
    );
    await press(button("Enter Main Mall"));
    await settle(page);
    assert.equal(await button("Exit Main Mall").count(), 1, "and it is back");
    assert.equal(await button("Step-free").count(), 1, "step-free too");
    // The same map, narrowed into a phone's layout and widened again.
    const wide = page.viewportSize();
    await page.setViewportSize({ width: 390, height: wide.height });
    await settle(page);
    await phone();
    await page.setViewportSize(wide);
    await settle(page);
    assert.equal(
      await button("Exit Main Mall").count(),
      1,
      "a wide map shows it again",
    );
    return "Tab to the exit above the information, Enter on it hands focus to the search in the panel, a press on Enter Main Mall brings the building's controls back, and a phone's layout shows no exit";
  },

  /**
   * LanguageSwitcher in the map's corner (its EmbeddedMap): its list opens
   * inside the shell; Arabic, chosen from it, is committed by the host, the
   * page turns right to left, and the switcher is in the other corner, still
   * focused. A phone's map draws none, and a window narrowed into a phone's
   * layout with the list open closes it and leaves focus on the map.
   */
  async "language-switcher-in-map"(page) {
    const trigger = controls(page, "[role=combobox]");
    const shell = controls(page, "[data-panel-presentation]");
    if (
      (await shell.getAttribute("data-panel-presentation")) === "bottom" ||
      PHONE
    ) {
      assert.equal(await trigger.count(), 0, "a phone's map draws no switcher");
      return "none on a phone's map, which follows the phone's language";
    }
    const side = async () => {
      const [own, map] = await Promise.all([
        trigger.boundingBox(),
        shell.boundingBox(),
      ]);
      return own.x + own.width / 2 < map.x + map.width / 2 ? "left" : "right";
    };
    assert.equal(await side(), "left", "it starts in the left corner");
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `Tab reaches the trigger (focus is on ${await focused(page)})`,
    );
    await press(trigger);
    await settle(page);
    const list = page.locator("[role=listbox]");
    assert.equal(await list.count(), 1, "a press opens the list");
    const [box, map] = await Promise.all([
      list.boundingBox(),
      shell.boundingBox(),
    ]);
    assert(
      box.x >= map.x - 0.5 &&
        box.x + box.width <= map.x + map.width + 0.5 &&
        box.y >= map.y - 0.5 &&
        box.y + box.height <= map.y + map.height + 0.5,
      `the list stays in the map (${JSON.stringify(box)} in ${JSON.stringify(map)})`,
    );
    await press(
      list
        .locator("[role=option][lang=ar], [role=option]:has-text('العربية')")
        .first(),
    );
    await settle(page);
    assert.equal(await list.count(), 0, "a choice closes the list");
    assert.equal(
      await shell.evaluate((el) => getComputedStyle(el).direction),
      "rtl",
      "the host turns the map right to left",
    );
    assert.equal(await side(), "right", "it is in the right corner");
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `the trigger keeps focus (focus is on ${await focused(page)})`,
    );
    await press(trigger);
    await settle(page);
    assert.equal(await list.count(), 1, "a press opens the list again");
    await shell.evaluate(holdWidth, 390);
    await list.waitFor({ state: "detached" });
    await settle(page);
    assert.equal(await trigger.count(), 0, "narrowed, the switcher is gone");
    assert.equal(
      await shell.evaluate(
        (el) =>
          el.contains(document.activeElement) &&
          !document.activeElement.closest("[aria-hidden=true], [inert]"),
      ),
      true,
      `focus is on the map, not lost (focus is on ${await focused(page)})`,
    );
    await shell.evaluate(holdWidth, null);
    await trigger.waitFor();
    await settle(page);
    assert.equal(await list.count(), 0, "widened again, its list is closed");
    return "Tab to it, its list opened by a press inside the map, Arabic chosen, the corner turned right to left with focus kept; narrowed to a phone's layout with the list open, both go and the map has focus";
  },

  /**
   * BrandLoader over a page that loads (Vue Dashboard D1): its words are
   * said by its status region; the page under it is inert and busy, so Tab
   * reaches none of it; and the scrim takes a press meant for its button.
   */
  async "brand-loader-overlay"(page) {
    const status = page.locator("[role=status].kozmos-brand-loader");
    await page.waitForFunction(
      () =>
        document.querySelector(".kozmos-brand-loader")?.textContent.trim() ===
        "Loading Pointr Cloud",
    );
    assert.equal(await status.count(), 1, "one loader says the wait");
    // By its box: an inert button has no role to find it by.
    const open = controls(page, "button").first();
    assert.equal(
      await open.evaluate(
        (el) =>
          !!el.closest("[inert]") &&
          el.closest("[inert]").getAttribute("aria-busy") === "true",
      ),
      true,
      "the page under it is inert and busy",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    assert.equal(
      await open.evaluate((el) => el === document.activeElement),
      false,
      "Tab does not reach the page's button",
    );
    const box = await open.boundingBox();
    const before = await clicks(page);
    await pressAt(page, box.x + box.width / 2, box.y + box.height / 2);
    await settle(page);
    const landed = await page.evaluate(
      (from) => window.__kozmosVue.clicks.slice(from),
      before,
    );
    assert(
      !landed.some((at) => at.includes("button.")),
      `a press on the page's button does not reach it (${landed.join("; ")})`,
    );
    return "its words said once, the page under it inert and busy, out of Tab's way, and a press on its button taken by the scrim";
  },

  /**
   * Properties in their frames (PropertyField's Default, Vue Dashboard D1):
   * each is a group named by its caption; the info button opens what the
   * property is by Enter and Escape closes it back to the button; each
   * remove button, named for its property, takes Enter, Space and a press;
   * and the options show their labels, never their raw keys.
   */
  async "property-field"(page) {
    const groups = controls(page, ".kozmos-property-field-box[role=group]");
    const names = await groups.evaluateAll((all) =>
      all.map(
        (el) =>
          document.getElementById(el.getAttribute("aria-labelledby"))
            ?.textContent,
      ),
    );
    assert.deepEqual(
      names,
      ["Capacity", "Occupancy Status", "Access Restrictions"],
      "each frame is a group named by its caption",
    );
    const info = page.getByRole("button", { name: "About Capacity" });
    const panel = page.locator("[role=dialog]");
    await info.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      (await panel.textContent()).trim(),
      "How many people the space holds at once.",
      "Enter opens what the property is",
    );
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await panel.count(), 0, "Escape closes it");
    assert.equal(
      await info.evaluate((el) => el === document.activeElement),
      true,
      `Escape hands focus back to the button (focus is on ${await focused(page)})`,
    );
    await press(info);
    await settle(page);
    assert.equal(await panel.count(), 1, "a press opens it too");
    await page.keyboard.press("Escape");
    await settle(page);
    for (const name of names) {
      const remove = page.getByRole("button", {
        name: `Remove ${name}`,
        exact: true,
      });
      // Reached by Tab from the stop before it, so its focus is a keyboard's.
      await remove.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await pressButton(page, remove, { tabbed: true });
    }
    const words = await page
      .locator(".kozmos-story-surface")
      .evaluate((el) => el.innerText);
    assert(
      words.includes("Under construction") &&
        !/underConstruction|invite-only/.test(words),
      "the options show their labels, never their raw keys",
    );
    return `${names.length} groups named by their captions, the info opened by Enter and a press and closed to its button, each remove button pressed`;
  },

  /**
   * Properties whose values differ across a selection (PropertyField's
   * MultiSelection and RatingEditor's Mixed): each mixed field shows
   * "Multiple values" and holds none. The story holds them mixed, as an app
   * does until it takes the edit, so a field typed into is still its app's;
   * a field beside them that is not mixed holds its number.
   */
  async "property-fields-mixed"(page) {
    const mixed = controls(page, "input[data-mixed]");
    const count = await mixed.count();
    assert(count > 1, "the story draws mixed fields");
    for (const field of await mixed.all()) {
      assert.equal(
        await field.getAttribute("placeholder"),
        "Multiple values",
        "a mixed field shows Multiple values",
      );
      assert.equal(await field.inputValue(), "", "and holds none");
    }
    const others = [
      ...(await controls(page, "[role=combobox][data-mixed]").all()),
      ...(await controls(
        page,
        ".kozmos-opening-hours-day:nth-child(n+6)",
      ).all()),
    ];
    for (const other of others)
      assert.match(
        await other.textContent(),
        /Multiple values/,
        "a mixed choice says Multiple values",
      );
    assert.equal(
      await page
        .getByRole("spinbutton", { name: "Max rating", exact: true })
        .inputValue(),
      "5",
      "a field that is not mixed holds its number",
    );
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    const first = page.locator(".kozmos-story-surface :focus");
    assert.equal(await first.count(), 1, "Tab reaches the story's first stop");
    return `${count} mixed field(s) and ${others.length} mixed choice(s) say Multiple values and hold none; the max beside them holds 5`;
  },

  /**
   * A property's rating (RatingEditor's Default and OutOf100, Vue Dashboard
   * D1): Tab reaches the rating, its max and its count in turn; typing a
   * rating redraws the preview, whose words say it exactly; one above its
   * max marks both fields and takes the preview away, until it fits again.
   */
  async "rating-editor"(page) {
    const field = (name) => page.getByRole("spinbutton", { name, exact: true });
    const preview = page.locator(".kozmos-rating-editor-preview");
    const max = await field("Max rating").inputValue();
    assert.match(
      (await preview.textContent()).trim(),
      new RegExp(`^[\\d.]+ of ${max} · 120 ratings$`),
      "the preview says the numbers as they are",
    );
    await field("Rating").focus();
    await field("Rating").selectText();
    await page.keyboard.type("3");
    await settle(page);
    assert.equal(
      (await preview.textContent()).trim(),
      `3 of ${max} · 120 ratings`,
      "the preview follows what is typed",
    );
    await field("Rating").selectText();
    await page.keyboard.type(String(Number(max) + 1));
    await settle(page);
    const invalid = (name) => field(name).getAttribute("aria-invalid");
    assert.deepEqual(
      [await invalid("Rating"), await invalid("Max rating")],
      ["true", "true"],
      "a rating above its max marks both fields",
    );
    assert.equal(await preview.count(), 0, "and draws no preview");
    const words = await field("Rating").evaluate((el) =>
      el
        .getAttribute("aria-describedby")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent)
        .join(" "),
    );
    assert.match(words, /can't be more than the max/, "the field says why");
    await field("Rating").selectText();
    await page.keyboard.type(max);
    await settle(page);
    assert.equal(await invalid("Rating"), null, "it fits again");
    assert.equal(await preview.count(), 1, "and the preview is back");
    return `3 typed and previewed, a rating above ${max} marked on both fields with its reason, then ${max} of ${max}`;
  },

  /**
   * A rating that cannot be (RatingEditor's Errors): its three fields are
   * marked, each described by its message, and there is no preview until
   * the numbers fit.
   */
  async "rating-editor-errors"(page) {
    const field = (name) => page.getByRole("spinbutton", { name, exact: true });
    const names = ["Rating", "Max rating", "Number of ratings"];
    const preview = page.locator(".kozmos-rating-editor-preview");
    for (const name of names)
      assert.equal(
        await field(name).getAttribute("aria-invalid"),
        "true",
        `${name} is marked`,
      );
    assert.equal(await preview.count(), 0, "no preview is drawn");
    for (const [name, value] of [
      ["Rating", "4"],
      ["Number of ratings", "3"],
    ]) {
      await field(name).focus();
      await field(name).selectText();
      await page.keyboard.type(value);
      await settle(page);
    }
    for (const name of names)
      assert.equal(
        await field(name).getAttribute("aria-invalid"),
        null,
        `${name} fits`,
      );
    assert.equal(
      (await preview.textContent()).trim(),
      "4 of 5 · 3 ratings",
      "the preview is drawn",
    );
    return "three fields marked with no preview, then 4 and 3 typed: none marked, and previewed";
  },

  /**
   * A property's key–value rows (KeyValueList's Default and Empty, Vue
   * Dashboard D1): "Add field" by Enter draws a row with focus in its name;
   * its type, chosen in its list by keyboard, turns its value into a number
   * field with what was typed carried over; the row's delete button takes
   * it away with focus on "Add field", and a press adds another.
   */
  async "key-value-list"(page) {
    const rows = page.locator(".kozmos-key-value-row");
    const start = await rows.count();
    const add = page.getByRole("button", { name: "Add field" });
    const name = `Field ${start + 1}`;
    const part = (what) => page.getByLabel(`${name} ${what}`, { exact: true });
    const isFocused = (locator) =>
      locator.evaluate((el) => el === document.activeElement);
    await add.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await rows.count(),
      start + 1,
      "Enter on Add field adds a row",
    );
    assert.equal(
      await isFocused(part("name")),
      true,
      `focus is in the new row's name (focus is on ${await focused(page)})`,
    );
    await page.keyboard.type("floors");
    await part("value").focus();
    await page.keyboard.type("12");
    await part("type").focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await page.locator("[role=option]").count(),
      4,
      "Enter opens the four types",
    );
    for (const key of ["ArrowDown", "ArrowDown", "Enter"]) {
      await page.keyboard.press(key);
      await settle(page);
    }
    assert.equal(
      await part("type").evaluate((el) => el.textContent.trim()),
      "Number",
      "the row is a Number",
    );
    assert.deepEqual(
      [
        await part("value").getAttribute("type"),
        await part("value").inputValue(),
      ],
      ["number", "12"],
      "its value is a number field that holds what was typed",
    );
    const remove = page.getByRole("button", { name: `Remove ${name}` });
    await remove.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(
      await rows.count(),
      start,
      "Enter on its delete takes it away",
    );
    assert.equal(
      await isFocused(add),
      true,
      `after the last row, focus is on Add field (focus is on ${await focused(page)})`,
    );
    await press(add);
    await settle(page);
    assert.equal(await rows.count(), start + 1, "a press adds a row");
    await press(remove);
    await settle(page);
    assert.equal(
      await rows.count(),
      start,
      "and a press on its delete takes it",
    );
    return `a row added after ${start} by Enter with focus in its name, made a Number that kept 12, deleted with focus on Add field; then the same by press`;
  },

  /**
   * Rows whose values differ across a selection (KeyValueList's Mixed): a
   * field shows "Multiple values" and holds none until it is typed into; a
   * switch says so beside its track until it is pressed.
   */
  async "key-value-list-mixed"(page) {
    const part = (row, what) =>
      page.getByLabel(`Field ${row} ${what}`, { exact: true });
    for (const row of [1, 2]) {
      assert.equal(
        await part(row, "value").getAttribute("placeholder"),
        "Multiple values",
        `Field ${row} says its values differ`,
      );
      assert.equal(await part(row, "value").inputValue(), "", "and holds none");
    }
    const toggle = page.getByRole("switch", { name: "Field 3 value" });
    const words = page
      .locator(".kozmos-key-value-value-boolean")
      .getByText("Multiple values");
    assert.equal(await words.count(), 1, "the switch says so beside its track");
    await part(1, "value").focus();
    await page.keyboard.type("Acme");
    await settle(page);
    assert.equal(
      await part(1, "value").getAttribute("data-mixed"),
      null,
      "a value typed is every row's",
    );
    await press(toggle);
    await settle(page);
    assert.equal(
      await toggle.getAttribute("aria-checked"),
      "true",
      "a press turns the switch on",
    );
    assert.equal(await words.count(), 0, "and its words go");
    return "two fields and a switch said to differ; Acme typed and the switch pressed, neither mixed after";
  },

  /**
   * A property's opening hours (OpeningHoursEditor, Vue Dashboard D1): the
   * first day's choice, reached by Tab, closes the day by keyboard, which
   * takes its times away, and gives them back with its hours; Arrow Up and
   * Down step a time by five minutes round the hour; the list steps so too;
   * a close before its open says it is the next day's.
   */
  async "opening-hours"(page) {
    // An overnight day when the story draws one, else its first open day.
    const openDays = controls(page, ".kozmos-opening-hours-day").filter({
      has: page.locator("input[type=time]"),
    });
    const late = openDays.filter({
      has: page.getByText("+1 day", { exact: true }),
    });
    const day = ((await late.count()) ? late : openDays).first();
    const at = await day.evaluate((el) =>
      [...el.parentElement.children].indexOf(el),
    );
    const own = controls(page, ".kozmos-opening-hours-day").nth(at);
    const choices = own.locator("[role=radio]");
    const times = own.locator("input[type=time]");
    const open = await times.first().inputValue();
    if (at === 0) {
      await focusStart(page);
      await page.keyboard.press("Tab");
      await settle(page);
    } else await choices.first().focus();
    assert.equal(
      await choices.first().evaluate((el) => el === document.activeElement),
      true,
      `focus is on the day's Hours (focus is on ${await focused(page)})`,
    );
    const chooseNext = async (key) => {
      await page.keyboard.press(key);
      await settle(page);
      await page.keyboard.press("Enter");
      await settle(page);
    };
    await chooseNext("ArrowRight");
    assert.equal(await times.count(), 0, "a closed day has no times");
    await chooseNext("ArrowLeft");
    assert.equal(await times.count(), 2, "its hours give the times back");
    assert.equal(await times.first().inputValue(), open, "the times it had");
    // Up and Down Arrow in a time field: the step is the editor's, not the
    // browser's one minute, and a step past the hour carries.
    const step = (from, by) => {
      const [hours, minutes] = from.split(":").map(Number);
      const total = (((hours * 60 + minutes + by) % 1440) + 1440) % 1440;
      return [Math.floor(total / 60), total % 60]
        .map((part) => String(part).padStart(2, "0"))
        .join(":");
    };
    await times.first().focus();
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(
      await times.first().inputValue(),
      step(open, -5),
      "Arrow Down steps the opening back five minutes",
    );
    await page.keyboard.press("ArrowUp");
    await settle(page);
    assert.equal(
      await times.first().inputValue(),
      open,
      "Arrow Up steps it on",
    );
    // The list of times. Firefox's fields keep its own button too.
    const trigger = own.locator(".kozmos-date-picker-trigger").first();
    const list = page.locator("[role=listbox]");
    await press(trigger);
    await settle(page);
    assert.equal(await list.count(), 1, "its button opens the list of times");
    await chooseNext("ArrowDown");
    assert.equal(
      await times.first().inputValue(),
      step(open, 5),
      "the list steps by five minutes too",
    );
    // A close before its open.
    const next = own.getByText("+1 day", { exact: true });
    const overnight = await next.count();
    await times.nth(1).fill(overnight ? "23:00" : "01:00");
    await settle(page);
    assert.equal(
      await next.count(),
      overnight ? 0 : 1,
      overnight
        ? "a close after its open is the same day's"
        : "a close before its open says it is the next day's",
    );
    return `closed and opened by keyboard with ${open} given back, stepped by five minutes in the field and in its list, ${overnight ? "made a same-day close" : "made an overnight one, said so"}`;
  },

  /**
   * Days whose hours differ across a selection (OpeningHoursEditor's
   * Mixed): the weekend chooses nothing and says "Multiple values", until a
   * choice is made for it.
   */
  async "opening-hours-mixed"(page) {
    const weekend = controls(page, ".kozmos-opening-hours-day").nth(5);
    const words = weekend.getByText("Multiple values");
    const chosen = weekend.locator("[role=radio][aria-checked=true]");
    assert.equal(await chosen.count(), 0, "a mixed day chooses nothing");
    assert.equal(await words.count(), 1, "and says so");
    // The story holds the day mixed, as an app does until it takes the edit:
    // a choice asks for it, and the day stays as it is held.
    await press(weekend.locator("[role=radio]").nth(2));
    await settle(page);
    assert.equal(await chosen.count(), 0, "a held mixed day stays mixed");
    assert.equal(await words.count(), 1, "and still says so");
    const weekday = controls(page, ".kozmos-opening-hours-day").first();
    assert.equal(
      await weekday.locator("[role=radio][aria-checked=true]").count(),
      1,
      "a day that is not mixed has its choice",
    );
    return "Saturday, mixed, chose nothing and said so, a press on Always open asking the app that holds it; Monday has its choice";
  },

  /**
   * Pointr Cloud's map toolbar (MapEditToolbar, Vue Dashboard D2): one tab
   * stop, the chosen tool or the first item that can be used, a field in the
   * card a stop of its own before it; the arrow keys move along the row the
   * way the page reads, round its ends and past what cannot be used, Home
   * and End to its ends; a tool pressed is the one chosen, and pressed again
   * none is; the four states each look their own; an item's words are read
   * with it and shown while it has the keyboard's focus.
   */
  async "map-edit-toolbar"(page) {
    const toolbar = controls(page, "[role=toolbar]");
    const item = (id) => toolbar.locator(`[data-item="${id}"]`);
    const items = await toolbar
      .locator(".kozmos-map-edit-toolbar-item")
      .evaluateAll((elements) =>
        elements.map((element) => ({
          id: element.dataset.item,
          off: element.disabled,
          tool: element.hasAttribute("aria-pressed"),
          pressed: element.getAttribute("aria-pressed") === "true",
          at: element.getBoundingClientRect().left,
          // The words it draws for a screen reader, unseen.
          hint: element.querySelector("[id][hidden]")?.textContent,
          described: document.getElementById(
            element.getAttribute("aria-describedby"),
          )?.textContent,
        })),
      );
    for (const { id, hint, described } of items)
      assert.equal(described, hint, `${id} is described by its own hint`);
    const rtl = await toolbar.evaluate(
      (element) => getComputedStyle(element).direction === "rtl",
    );
    const placed = items.map(({ at }) => (rtl ? -at : at));
    assert.deepEqual(
      placed,
      [...placed].sort((a, b) => a - b),
      `the items stand in order from the ${rtl ? "right" : "left"}`,
    );
    const stops = items.filter(({ off }) => !off).map(({ id }) => id);
    const chosen = items.find(({ pressed }) => pressed);
    const on = () =>
      page.evaluate(() => document.activeElement?.getAttribute("data-item"));
    await focusStart(page);
    await page.keyboard.press("Tab");
    await settle(page);
    const field = toolbar.locator(".kozmos-map-edit-toolbar-field input");
    if (await field.count()) {
      assert.equal(
        await field.evaluate((element) => element === document.activeElement),
        true,
        `Tab reaches the field first (focus is on ${await focused(page)})`,
      );
      await page.keyboard.press("Tab");
      await settle(page);
    }
    const first = chosen?.id ?? stops[0];
    assert.equal(await on(), first, "Tab reaches one item of the row");
    assert.equal(
      await toolbar
        .locator('.kozmos-map-edit-toolbar-item[tabindex="0"]')
        .count(),
      1,
      "which is the row's one tab stop",
    );
    const [next, previous] = rtl
      ? ["ArrowLeft", "ArrowRight"]
      : ["ArrowRight", "ArrowLeft"];
    const walked = async (keys) => {
      const been = [];
      for (const key of keys) {
        await page.keyboard.press(key);
        await settle(page);
        been.push(await on());
      }
      return been;
    };
    assert.deepEqual(
      await walked(["Home", ...stops.map(() => next)]),
      [...stops, stops[0]],
      `${next} goes along what can be used, and round to the first`,
    );
    assert.deepEqual(
      await walked([previous, previous, "End", "Home"]),
      [stops.at(-1), stops.at(-2), stops.at(-1), stops[0]],
      `${previous} goes back round to the last; End and Home to the ends`,
    );
    const did = [
      `${stops.length} of ${items.length} items walked by the arrows ${rtl ? "right to left" : "left to right"}`,
    ];
    const hinted = items.find(({ hint }) => hint);
    if (hinted) {
      while ((await on()) !== hinted.id) await walked([next]);
      const tip = page.locator("[role=tooltip]");
      await tip.first().waitFor({ state: "attached" });
      assert(
        (await tip.first().textContent()).includes(hinted.hint),
        `${hinted.id} shows "${hinted.hint}" while it has the focus`,
      );
      await page.keyboard.press("Escape");
      await settle(page);
      did.push(`"${hinted.hint}" read with ${hinted.id} and shown on focus`);
    }
    // Its four states (decision 226), each drawn its own: check-dashboard-css
    // reads the colours. The focus is taken away, so it draws no ring.
    await page.evaluate(() => document.activeElement?.blur());
    const looks = {};
    const lookNow = async (state, id) => {
      await settle(page);
      looks[state] = await item(id)
        .locator(".kozmos-map-edit-toolbar-label")
        .evaluate((label) => {
          const { backgroundColor } = getComputedStyle(label.parentElement);
          return `${getComputedStyle(label).color} on ${backgroundColor}`;
        });
    };
    const off = items.find((each) => each.off);
    const plain = items.find((each) => !each.off && !each.pressed);
    if (plain) await lookNow("enabled", plain.id);
    if (off) await lookNow("disabled", off.id);
    if (chosen) await lookNow("chosen", chosen.id);
    if (plain && !PHONE) {
      await item(plain.id).hover();
      await lookNow("hovered", plain.id);
      await away(page);
    } else if (plain) skip("an item's hover look", NO_HOVER);
    assert.equal(
      new Set(Object.values(looks)).size,
      Object.keys(looks).length,
      `each state looks its own: ${JSON.stringify(looks)}`,
    );
    did.push(`${Object.keys(looks).join(", ")} each drawn its own`);
    const pressedNow = () =>
      toolbar
        .locator('[aria-pressed="true"]')
        .evaluateAll((elements) => elements.map(({ dataset }) => dataset.item));
    const tool = items.find((each) => each.tool && !each.off && !each.pressed);
    if (tool) {
      await press(item(tool.id));
      await settle(page);
      assert.deepEqual(
        await pressedNow(),
        [tool.id],
        `a press on ${tool.id} chooses it, and it alone`,
      );
    }
    const now = tool ?? chosen;
    if (now) {
      await item(now.id).focus();
      await page.keyboard.press("Space");
      await settle(page);
      assert.deepEqual(
        await pressedNow(),
        [],
        `Space on ${now.id}, chosen, leaves none chosen`,
      );
      did.push(`${now.id} chosen and let go`);
    }
    return did.join("; ");
  },

  /**
   * MapEditToolbar with one item's tooltip held open (GAP-328): shown at
   * rest beside its item, with no pointer or focus on it, until Escape.
   */
  async "map-edit-toolbar-tooltip"(page) {
    const merge = controls(page, '[data-item="merge"]');
    const tip = page.locator("[data-side]:has([role=tooltip])");
    await tip.waitFor();
    await settle(page);
    const reason = await merge.locator("[hidden]").textContent();
    assert((await tip.textContent()).includes(reason), `it says "${reason}"`);
    const at = await merge.boundingBox();
    const box = await tip.boundingBox();
    assert(
      Math.abs(box.x + box.width / 2 - (at.x + at.width / 2)) < 2 &&
        box.y + box.height <= at.y,
      `it stands over its item: ${JSON.stringify({ at, box })}`,
    );
    await focusStart(page);
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await tip.count(), 0, "Escape puts it away");
    await page.keyboard.press("Tab");
    await page.keyboard.press("End");
    await settle(page);
    assert.equal(await tip.count(), 0, "and focus elsewhere leaves it away");
    return `"${reason}" shown at rest over its item; Escape put it away`;
  },

  /**
   * The toolbar on a map too narrow for it (MapEditToolbar's Narrow Map, and
   * Edit Existing on maps 640, 700 and 760 wide): what does not fit goes,
   * from the end, behind More, and nothing is drawn past the card or lost.
   * More is the arrows' last stop; Enter opens its menu, where a tool is
   * chosen as in the row, and Escape gives the focus back to More.
   */
  async "map-edit-toolbar-narrow"(page) {
    const toolbar = controls(page, "[role=toolbar]");
    const more = toolbar.locator('[data-item="more"]');
    const rows = page.locator("[role=menuitem], [role=menuitemcheckbox]");
    const everything = [
      "Adjust",
      "Cut-out",
      "Split",
      "Straighten",
      "Undo",
      "Redo",
      "Clear",
      "Reset",
    ];
    /** Reads the row, and its menu, on the map as wide as it is now. */
    const read = async (map) => {
      await settle(page);
      const row = await toolbar.evaluate((card) => {
        const inner = card.getBoundingClientRect();
        const items = [
          ...card.querySelectorAll(".kozmos-map-edit-toolbar-item"),
        ];
        return {
          labels: items
            .filter(({ dataset }) => dataset.item !== "more")
            .map(
              (element) =>
                element.querySelector(".kozmos-map-edit-toolbar-label")
                  .textContent,
            ),
          past: items.filter((element) => {
            const box = element.getBoundingClientRect();
            return box.left < inner.left - 0.5 || box.right > inner.right + 0.5;
          }).length,
          scrolls: card.scrollWidth > card.clientWidth,
          width: inner.width,
          room: card.parentElement.getBoundingClientRect().width,
        };
      });
      assert.equal(row.past, 0, `${map}: no item runs past the card`);
      assert.equal(row.scrolls, false, `${map}: the card holds its row`);
      assert(
        row.width <= row.room + 0.5,
        `${map}: the card, ${row.width} wide, fits the map's ${row.room}`,
      );
      let hidden = [];
      if (await more.count()) {
        await more.focus();
        await page.keyboard.press("Enter");
        await settle(page);
        hidden = (await rows.allTextContents()).map((words) => words.trim());
        await page.keyboard.press("Escape");
        await settle(page);
        assert.equal(await rows.count(), 0, `${map}: Escape closes the menu`);
        assert.equal(
          await more.evaluate((el) => el === document.activeElement),
          true,
          `${map}: the focus is back on More (it is on ${await focused(page)})`,
        );
      }
      assert.deepEqual(
        [...row.labels, ...hidden],
        everything,
        `${map}: every item is in the row or, from the end, behind More`,
      );
      return `${row.labels.length} of ${everything.length} in the row ${map}`;
    };
    const did = [await read("as the story draws it")];
    if (await more.count()) {
      // The arrows' last stop, and a tool chosen in its menu.
      await toolbar.locator('[data-item="adjust"]').focus();
      await page.keyboard.press("End");
      await settle(page);
      assert.equal(
        await more.evaluate((el) => el === document.activeElement),
        true,
        "End goes to More",
      );
      const tool = page.locator("[role=menuitemcheckbox]").first();
      await press(more);
      await settle(page);
      if (await tool.count()) {
        const name = (await tool.textContent()).trim();
        await press(tool);
        await settle(page);
        assert.equal(
          await toolbar.locator('[aria-pressed="true"]').count(),
          0,
          `${name}, chosen in the menu, is chosen in place of the row's`,
        );
        await more.focus();
        await page.keyboard.press("Enter");
        await settle(page);
        assert.equal(
          await tool.getAttribute("aria-checked"),
          "true",
          `${name} is checked in the menu`,
        );
        did.push(`${name} chosen in the menu`);
      }
      await page.keyboard.press("Escape");
      await settle(page);
    }
    // The map made narrower and wider, as a side panel opening does.
    if (PHONE) {
      skip("maps 640, 700 and 760 wide", "the phone's window is narrower");
      return did.join("; ");
    }
    const surface = controls(page, ".kozmos-map-edit-toolbar-frame").locator(
      "..",
    );
    const own = await surface.getAttribute("style");
    const on = async (width, menu) => {
      await surface.evaluate((element, px) => {
        // The map's own room: a surface's padding is outside it.
        element.style.boxSizing = "content-box";
        element.style.inlineSize = `${px}px`;
        element.style.maxInlineSize = "none";
      }, width);
      did.push(await read(`on a map ${width} wide`));
      assert.equal(
        await more.count(),
        menu ? 1 : 0,
        `More is ${menu ? "" : "not "}drawn at ${width}`,
      );
    };
    await on(1000, false);
    // The row's own width, whole: More is drawn on a map narrower than it,
    // and on no other. (The sheet's check has a longer row, which 640, 700
    // and 760 cut: test:vue-dashboard-css.)
    const whole = Math.ceil(
      await toolbar.evaluate((card) => card.getBoundingClientRect().width),
    );
    for (const width of [whole - 2, whole, 320, 640, 700, 760])
      await on(width, width < whole);
    await surface.evaluate(
      (element, style) =>
        style === null
          ? element.removeAttribute("style")
          : element.setAttribute("style", style),
      own,
    );
    await settle(page);
    return did.join("; ");
  },

  /**
   * Cloud's "+ Add additional field" (PropertyPicker, Vue Dashboard D2):
   * Enter on its button opens it with the search focused, its status region
   * there before it has words; what is typed finds properties by name, and
   * nothing found is said in that region; ArrowDown goes into the list,
   * ArrowUp from its first back, a letter back to the search too; Enter
   * chooses, closes and gives the focus back to the button, and the next
   * opening starts afresh. With suggestions, Suggested and Others are tabs.
   */
  async "property-picker"(page) {
    const trigger = controls(page, ".kozmos-property-picker-trigger");
    const popup = page.locator("[role=dialog]");
    const search = popup.locator("input[type=search]");
    const list = popup.locator("[role=listbox]");
    const options = popup.locator("[role=option]");
    const status = popup.locator("[role=status]");
    const isFocused = (locator) =>
      locator.evaluate((el) => el === document.activeElement);
    // The Open story draws it open: Escape closes it to its button first.
    if (await popup.count()) {
      await search.focus();
      await page.keyboard.press("Escape");
      await settle(page);
      assert.equal(await popup.count(), 0, "Escape closes what is drawn open");
    }
    await trigger.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await popup.count(), 1, "Enter on the button opens it");
    assert.equal(
      await isFocused(search),
      true,
      `the search has the focus (it is on ${await focused(page)})`,
    );
    assert.equal(await status.count(), 1, "its status region is there");
    assert.equal(await status.textContent(), "", "before it has words");
    assert.notEqual(
      await status.evaluate((el) => getComputedStyle(el).display),
      "none",
      "and is read: it is not taken out of the page",
    );
    // Told apart from a region drawn anew with its words.
    await status.evaluate((el) => (el.dataset.before = ""));
    const tabs = popup.locator("[role=tab]");
    const suggested = await tabs.count();
    const total = await options.count();
    if (suggested) {
      assert.deepEqual(
        await tabs.allTextContents(),
        ["Suggested", "Others"],
        "the suggested are a tab of their own",
      );
      await press(tabs.nth(1));
      await settle(page);
      assert.equal(
        (await options.count()) + total,
        58,
        "Suggested and Others hold the 58 properties between them",
      );
    } else assert.equal(total, 58, "one list of the 58 properties");
    await search.focus();
    await page.keyboard.type("zzz");
    await settle(page);
    assert.match(
      await popup.locator("[role=status][data-before]").textContent(),
      /No properties match/,
      "nothing found is said in the region that was there",
    );
    assert.equal(await list.count(), 0, "and no list is drawn");
    await page.keyboard.press("Escape");
    await settle(page);
    assert.equal(await search.inputValue(), "", "Escape empties the search");
    assert.equal(await popup.count(), 1, "and leaves the picker open");
    await page.keyboard.type("has");
    await settle(page);
    const found = await options.count();
    assert(found > 1 && found < 58, `"has" finds ${found}`);
    assert.equal(await tabs.count(), 0, "a search looks through both tabs");
    await page.keyboard.press("ArrowDown");
    await settle(page);
    assert.equal(await isFocused(list), true, "ArrowDown goes into the list");
    await page.keyboard.press("ArrowUp");
    await settle(page);
    assert.equal(
      await isFocused(search),
      true,
      "ArrowUp from its first goes back to the search",
    );
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Space");
    await settle(page);
    assert.equal(await popup.count(), 0, "Space chooses its first, and closes");
    assert.equal(
      await isFocused(trigger),
      true,
      `the focus is back on the button (it is on ${await focused(page)})`,
    );
    await press(trigger);
    await settle(page);
    assert.equal(await search.inputValue(), "", "it opens afresh");
    if (suggested && (await tabs.count()))
      assert.equal(
        await tabs.first().getAttribute("aria-selected"),
        "true",
        "on the Suggested tab",
      );
    await search.focus();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.type("wifi");
    await settle(page);
    assert.equal(
      await search.inputValue(),
      "wifi",
      "letters typed in the list go to the search",
    );
    const left = await options.count();
    if (left) {
      await press(options.first());
      await settle(page);
      assert.equal(await popup.count(), 0, "a press on a property chooses it");
      assert.equal(await isFocused(trigger), true, "focus back on the button");
      await press(trigger);
      await settle(page);
    }
    await press(popup.getByRole("button", { name: "Custom field" }));
    await settle(page);
    assert.equal(await popup.count(), 0, "Custom field closes it");
    assert.equal(await isFocused(trigger), true, "focus back on the button");
    return `opened to its search with ${suggested ? `${total} suggested of 58` : "58 listed"}; nothing found said in the region that was there; ${found} found by "has", one chosen by keyboard and ${left ? "one by a press" : "none left to press"}, the focus on the button each time; Custom field closed it`;
  },

  /**
   * In a form (PropertyPicker's In A Form): a property chosen is drawn above
   * the button and leaves the list, and the button keeps the focus for the
   * next one.
   */
  async "property-picker-form"(page) {
    const did = await INTERACTIONS["property-picker"](page);
    const trigger = controls(page, ".kozmos-property-picker-trigger");
    const popup = page.locator("[role=dialog]");
    // What the form holds above the picker.
    const added = () =>
      controls(page, ".kozmos-property-picker").evaluate(
        (picker) => picker.parentElement.children.length - 1,
      );
    const before = await added();
    await trigger.focus();
    await page.keyboard.press("Enter");
    await settle(page);
    const name = await popup
      .locator("[role=option] .kozmos-option-label")
      .first()
      .textContent();
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await settle(page);
    assert.equal(await added(), before + 1, `${name} is on the form`);
    assert.equal(
      await trigger.evaluate((el) => el === document.activeElement),
      true,
      `the button keeps the focus (it is on ${await focused(page)})`,
    );
    await page.keyboard.press("Enter");
    await settle(page);
    await page.keyboard.type(name);
    await settle(page);
    assert.equal(
      await popup.locator("[role=option]").count(),
      0,
      `${name} has left the list`,
    );
    for (let i = 0; i < 2; i++) {
      await page.keyboard.press("Escape");
      await settle(page);
    }
    assert.equal(await popup.count(), 0, "Escape empties, then closes");
    return `${did}; then ${name} added to the form and gone from the list`;
  },

  /**
   * Pointr Cloud's images (ImageField, Vue Dashboard D2): each previewed
   * and framed in a dialog the focus comes back from; a file of the wrong
   * type and a wrong address refused in words; one picked opens the cropper,
   * moved and zoomed by keyboard and applied; one added by address; each
   * removed with the focus on the next, and every address made for a picked
   * file given back.
   */
  async "image-field"(page) {
    const rows = controls(page, ".kozmos-image-field-item");
    const action = (at, job) => rows.nth(at).locator(`[data-action=${job}]`);
    const dialog = page.locator("[role=dialog]");
    const url = controls(page, "input[type=url]");
    const isFocused = (locator) =>
      locator.evaluate((el) => el === document.activeElement);
    // Its own: isDisabled() is true of anything in an aria-disabled group.
    const isOff = (locator) => locator.evaluate((el) => el.disabled);
    const did = [];
    // What the field makes and gives back.
    await page.evaluate(() => {
      const { createObjectURL, revokeObjectURL } = URL;
      window.__kozmosMade = new Set();
      URL.createObjectURL = (file) => {
        const made = createObjectURL.call(URL, file);
        window.__kozmosMade.add(made);
        return made;
      };
      URL.revokeObjectURL = (made) => {
        window.__kozmosMade.delete(made);
        revokeObjectURL.call(URL, made);
      };
    });
    const kept = () => page.evaluate(() => window.__kozmosMade.size);
    const start = await rows.count();
    // Images and no Frame button: the story gives no ratio.
    const crops = start === 0 || (await action(0, "crop").count()) > 0;
    if (start) {
      await action(0, "preview").focus();
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(await dialog.count(), 1, "Enter on Preview opens it");
      const alt = await rows.first().locator("input").inputValue();
      assert.equal(
        await dialog.locator("img").getAttribute("alt"),
        alt,
        "with the image's own alt text",
      );
      await page.keyboard.press("Escape");
      await settle(page);
      assert.equal(await dialog.count(), 0, "Escape closes it");
      assert.equal(
        await isFocused(action(0, "preview")),
        true,
        `the focus is back on Preview (it is on ${await focused(page)})`,
      );
      did.push("previewed and closed to its button");
    }
    const dropzone = controls(
      page,
      ".kozmos-image-field > :not(.kozmos-image-field-list) button",
    ).first();
    if (await controls(page, "[role=group][aria-disabled=true]").count()) {
      assert.equal(await isOff(dropzone), true, "the drop zone is off");
      for (const job of ["crop", "remove"])
        assert.equal(await isOff(action(0, job)), true, `${job} is off`);
      assert.equal(await isOff(url), true, "the address field is off");
      return `${did.join("; ")}; disabled, it changes nothing`;
    }
    // Full: one is removed for room.
    if (await isOff(url)) {
      assert.equal(await isOff(dropzone), true, "no file fits either");
      await press(action(0, "remove"));
      await settle(page);
      assert.equal(await rows.count(), start - 1, "Remove makes room");
      assert.equal(await isOff(url), false, "and the field takes one");
      did.push("full until one was removed");
    }
    const pick = async (file) => {
      const [chooser] = await Promise.all([
        page.waitForEvent("filechooser"),
        press(dropzone),
      ]);
      await chooser.setFiles(file);
      await settle(page);
    };
    const held = await rows.count();
    await pick({
      name: "plan.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF"),
    });
    assert.equal(await rows.count(), held, "a PDF is refused");
    assert.equal(
      await controls(page, "[role=alert]").getByText("plan.pdf").count(),
      1,
      "and the field says why, by its name",
    );
    // A one-pixel PNG, as wide as it is tall.
    const png = {
      name: "lobby.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
        "base64",
      ),
    };
    await pick(png);
    assert.equal(await rows.count(), held + 1, "a PNG is taken");
    assert.equal(
      await controls(page, "[role=alert]").getByText("plan.pdf").count(),
      0,
      "and the refusal goes",
    );
    assert.equal(await kept(), 1, "an address is made to draw it");
    assert.equal(
      await dialog.count(),
      crops ? 1 : 0,
      crops ? "the cropper opens for it" : "no cropper opens without a ratio",
    );
    if (crops) {
      const frame = dialog.locator("[role=application]");
      await page.waitForFunction(
        (el) => el.complete && el.naturalWidth > 0 && el.style.width !== "",
        await frame.locator("img").elementHandle(),
      );
      await settle(page);
      await frame.focus();
      await page.keyboard.press("+");
      await page.keyboard.press("ArrowRight");
      await settle(page);
      assert.match(
        await dialog.locator("[role=status]").textContent(),
        /125/,
        "plus zooms, and is said",
      );
      await press(dialog.locator(".kozmos-button-default"));
      await settle(page);
      assert.equal(await dialog.count(), 0, "Apply closes the cropper");
      assert.equal(
        await isFocused(action(held, "crop")),
        true,
        `the focus is on the new image's Frame (it is on ${await focused(page)})`,
      );
      assert.equal(
        await rows.nth(held).locator("img").getAttribute("data-framed"),
        "",
        "its thumbnail is drawn in the frame",
      );
      did.push("picked, framed by keyboard and applied");
    } else {
      did.push("picked, and drawn whole");
    }
    // By its address, while there is room.
    if (!(await isOff(url))) {
      await url.focus();
      await page.keyboard.type("lobby");
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(
        await url.getAttribute("aria-invalid"),
        "true",
        "what is no address is refused",
      );
      await url.fill(`data:${png.mimeType};base64,`);
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(await rows.count(), held + 1, "nor is a data: address");
      did.push("two wrong addresses refused");
      await url.fill("");
    }
    // Removed one by one, the focus on the next each time.
    for (let left = await rows.count(); left > 0; left--) {
      await action(0, "remove").focus();
      await page.keyboard.press("Enter");
      await settle(page);
      assert.equal(await rows.count(), left - 1, "Enter on Remove takes it");
      assert.equal(
        await isFocused(left > 1 ? action(0, "remove") : url),
        true,
        `the focus goes to the ${left > 1 ? "next Remove" : "address field"} (it is on ${await focused(page)})`,
      );
    }
    assert.equal(await kept(), 0, "the address made is given back");
    did.push("all removed, the address made for the pick given back");
    return did.join("; ");
  },
};

const { base, ids, covered } = await storiesFor(SUITE);
for (const id of covered) {
  const { interaction } = VUE_STORIES[id];
  if (!Object.hasOwn(INTERACTIONS, interaction)) {
    console.error(
      `FAIL coverage: ${id} names the interaction "${interaction}", which scripts/check-vue-interactions.mjs does not have`,
    );
    process.exit(1);
  }
}

const browser = await launch({ pointer: PHONE ? "touch" : "mouse" });
const failures = [];
let scans = 0;
let interactions = 0;
const held = { targets: 0, inline: 0, compact: 0 };
/** By an exception's selector, the stories that drew it and how many targets. */
const excepted = new Map();
const exceptedCounts = new Map();

/**
 * Holds the tap targets a story drew (`targets`) to TAP_TARGET_PX: each
 * under it fails, but a control in a sentence, one under a compact mark,
 * and one an exception names.
 */
function holdTargets(id) {
  for (const target of targets.values()) {
    const exception = TAP_TARGET_EXCEPTIONS.find(({ selector }) =>
      target.matches.includes(selector),
    );
    if (exception) {
      const { selector } = exception;
      excepted.set(selector, (excepted.get(selector) ?? new Set()).add(id));
      exceptedCounts.set(selector, (exceptedCounts.get(selector) ?? 0) + 1);
    } else if (target.inline) held.inline++;
    else if (target.density === "compact") held.compact++;
    else if (Math.min(target.width, target.height) < TAP_TARGET_PX - 0.5)
      failures.push(
        `${id} tap target: ${target.element} is ${target.width.toFixed(1)}×${target.height.toFixed(1)} (${target.from}), under ${TAP_TARGET_PX}×${TAP_TARGET_PX}`,
      );
    else held.targets++;
  }
}
try {
  for (const theme of ["light", "dark"]) {
    const { context, page, errors } = await newStoryPage(browser, base);
    // Playwright intercepts the file picker only while a "filechooser"
    // listener exists, and turns that on without waiting: a waitForEvent
    // raced the Enter that opens it, and Chromium then opened the picker
    // natively and cancelled it (a trusted `cancel` on the input, no event).
    // One listener for the page's life keeps the picker intercepted before
    // any story draws; file-upload still waits for its own chooser.
    page.on("filechooser", () => {});
    try {
      for (const id of ids) {
        const { interaction } = VUE_STORIES[id];
        const at = `${id} ${theme}`;
        let step = "as it draws";
        notChecked.length = 0;
        targets = PHONE && theme === "light" ? new Map() : null;
        try {
          await openStory(page, base, id, { theme });
          await away(page);
          await settle(page);
          if (targets) noteTargets(await drawnTargets(page));
          const atRest = await axeFinds(page);
          assert(
            !atRest.length,
            `axe finds ${atRest.join("; ")} as the story draws`,
          );
          scans++;
          let did = "no interaction";
          if (interaction) {
            step = interaction;
            did = await INTERACTIONS[interaction](page);
            await away(page);
            await settle(page);
            if (targets) noteTargets(await drawnTargets(page));
            const outside = await page.evaluate(() =>
              window.__kozmosVue.outsideRoots(),
            );
            assert(
              !outside.length,
              `${outside.join("; ")} is drawn outside every Kozmos root after the interaction`,
            );
            const after = await axeFinds(page);
            assert(
              !after.length,
              `axe finds ${after.join("; ")} after the interaction`,
            );
            scans++;
            interactions++;
          }
          const thrown = errors.splice(0);
          assert(!thrown.length, `the page throws ${thrown.join("; ")}`);
          console.log(
            `PASS ${at} ${interaction ?? "(axe only)"}: ${did}; axe finds nothing${interaction ? " before or after" : ""}`,
          );
        } catch (error) {
          failures.push(`${at} ${step}: ${error.message.split("\n")[0]}`);
          errors.splice(0);
        }
        // What a phone did not check, a line to a reason.
        const byReason = new Map();
        for (const { what, why } of notChecked)
          byReason.set(why, [...(byReason.get(why) ?? []), what]);
        for (const [why, what] of byReason)
          console.log(
            `  not checked on a phone, ${at}: ${what.join("; ")} (${why})`,
          );
        if (targets) {
          await rereadCutTargets(page, id).catch(() => {});
          holdTargets(id);
        }
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(
  `${interactions} interaction(s) run and ${scans} axe scan(s) clean, over ${ids.length} stories light and dark`,
);
if (PHONE) {
  for (const { selector, reason } of TAP_TARGET_EXCEPTIONS)
    if (exceptedCounts.has(selector))
      console.log(
        `${exceptedCounts.get(selector)} tap target(s) under ${TAP_TARGET_PX} allowed by an exception (${selector}): ${reason}`,
      );
  failures.push(...unusedExceptions(ids, excepted));
  console.log(
    `${held.targets} tap target(s) at least ${TAP_TARGET_PX}×${TAP_TARGET_PX}; ${held.inline} in a sentence (WCAG 2.5.5's inline exception) and ${held.compact} under a compact mark, not held`,
  );
  if (!held.targets)
    failures.push(
      "no tap target was measured: the tap-target check read nothing",
    );
}
finish(SUITE, ids, failures);
