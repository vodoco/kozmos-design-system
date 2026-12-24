import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

/**
 * An open POIResultGroup (decision 293), in a real browser: Show turns into
 * Hide, the members scroll between the group's top and it, and the group is
 * as tall as what its list scrolls in shows; it opens and closes on the
 * standard motion, its height and the list's move as one; and nothing
 * further out than the list's own scroller moves. Unit tests hold the
 * markup; only a browser lays out, scrolls and moves.
 */
const { code, css } = await buildReactFixture("result-groups-host.tsx");
// With and without every @scope rule, as check-result-presentation.mjs: what
// the group promises is owned CSS, and a modern browser hides a dependency
// on @scope.
const require = createRequire(`${process.cwd()}/packages/react/package.json`);
const postcss = require("postcss");
const scopeFree = postcss.parse(css);
scopeFree.walkAtRules("scope", (rule) => rule.remove());

const PHONE = { viewport: { width: 390, height: 700 }, hasTouch: true };
const STANDARD = 280;
/**
 * How many times as long the traced movements take, by the tokens' own scale:
 * WebKit on a busy Linux draws too few frames in 280 ms to tell an ease.
 */
const PACE = 3;
const MOTION = STANDARD * PACE;
const passed = [];
const near = (actual, expected, message, within = 1.5) =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${message}: expected ${expected}, read ${actual}`,
  );
/** Three groups, those at `open` open from the start, and more after them. */
const phones = (counts = [60, 40, 12], open = []) =>
  counts.map((count, index) => ({
    id: `g${index}`,
    name: ["Phone Pod", "Phone Room", "Phone Room - Casual"][index % 3],
    count,
    open: open.includes(index),
  }));

async function open(pageOptions, { stylesheet = css, pointer = "mouse" } = {}) {
  const browser = await launchFixtureBrowser({ pointer });
  const page = await browser.newPage({
    viewport: { width: 432, height: 760 },
    reducedMotion: "reduce",
    ...pageOptions,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(
    '<!doctype html><html><head></head><body style="margin:0"><div id="root"></div></body></html>',
  );
  // An observer that resizes what it observes says so in an error event alone.
  await page.evaluate(() => {
    window.loops = [];
    addEventListener("error", ({ message }) => window.loops.push(message));
  });
  await page.addStyleTag({ content: stylesheet });
  await page.addScriptTag({ content: code });
  await page.evaluate(() => {
    const scroller = () =>
      document.querySelector("[data-testid=scroller]") ??
      document.querySelector("[data-kozmos-scroller]");
    /** What is where, from the top of what the list scrolls in, in its padding. */
    window.read = () => {
      const box = scroller();
      const style = box && getComputedStyle(box);
      const top = box
        ? box.getBoundingClientRect().top +
          box.clientTop +
          parseFloat(style.paddingTop)
        : 0;
      const node = box ?? document.scrollingElement;
      const height = box
        ? box.clientHeight -
          parseFloat(style.paddingTop) -
          parseFloat(style.paddingBottom)
        : node.clientHeight;
      return {
        height,
        scrolled: node.scrollTop,
        range: node.scrollHeight - node.clientHeight,
        page: scrollY,
        groups: [...document.querySelectorAll(".kozmos-poi-result-group")].map(
          (group) => {
            const list = group.querySelector(":scope > ul");
            const control = group.querySelector(":scope > button");
            const at = group.getBoundingClientRect();
            const own = list.getBoundingClientRect();
            const hide = control?.getBoundingClientRect();
            return {
              top: at.top - top,
              bottom: at.bottom - top,
              rows: list.children.length,
              inner: list.scrollTop,
              range: list.scrollHeight - list.clientHeight,
              bar: list.dataset.kozmosScrollbar ?? null,
              listBottom: own.bottom - top,
              hide: hide && { top: hide.top - top, bottom: hide.bottom - top },
              words: control?.textContent,
              expanded: control?.getAttribute("aria-expanded"),
              // Hit where it stands: nothing covers it, and it covers a row.
              hit:
                !!hide &&
                control.contains(
                  document.elementFromPoint(
                    hide.left + hide.width / 2,
                    hide.top + hide.height / 2,
                  ),
                ),
            };
          },
        ),
      };
    };
    /** Everything the group draws on its way, one reading a frame. */
    window.trace = (index) => {
      const frames = [];
      let last;
      const loop = (now) => {
        const { scrolled, page, groups } = window.read();
        const { top, bottom, rows, inner, words } = groups[index];
        const turn = getComputedStyle(
          document.querySelectorAll(".kozmos-poi-result-group > button svg")[
            index
          ],
        ).transform;
        const angle = turn === "none" ? 0 : turnOf(turn);
        // Read before the group's own step of this frame: what the last drew,
        // and so with the turn the last one had.
        frames.push({
          at: last?.now ?? now,
          height: bottom - top,
          scrolled,
          top,
          page,
          rows,
          inner,
          words,
          turn: last?.angle ?? angle,
          focus: document.activeElement?.textContent,
        });
        last = { now, angle };
        window.tracing = requestAnimationFrame(loop);
      };
      const turnOf = (matrix) => {
        const [a, b] = matrix.match(/-?[\d.e-]+/g).map(Number);
        return Math.abs((Math.atan2(b, a) * 180) / Math.PI);
      };
      window.frames_ = frames;
      window.tracing = requestAnimationFrame(loop);
    };
    window.traced = () => {
      cancelAnimationFrame(window.tracing);
      return window.frames_;
    };
    window.scroller = () => scroller() ?? document.scrollingElement;
  });
  const show = async (scene) => {
    await page.evaluate((next) => {
      scrollTo(0, 0);
      window.show(next);
    }, scene);
    await settleLayout(page);
  };
  return {
    page,
    show,
    read: () => page.evaluate(() => window.read()),
    control: (index) =>
      page.locator(".kozmos-poi-result-group > button").nth(index),
    list: (index) => page.locator(".kozmos-poi-result-group > ul").nth(index),
    scrollTo: async (top) => {
      await page.evaluate(
        (top) => window.scroller().scrollTo({ top, behavior: "instant" }),
        top,
      );
      await settleLayout(page);
    },
    close: async ({ loops = false } = {}) => {
      if (!loops) errors.push(...(await page.evaluate(() => window.loops)));
      assert.deepEqual(errors, []);
      await browser.close();
    },
  };
}

/**
 * The first group fills the shell's sheet with the list at its start, from
 * under the 4 its content keeps clear of a grip: scrolled by those 4 it would
 * take the next drag down, and the sheet would not follow.
 */
function fillsSheet(now, where, clearance) {
  fills(now, 0, where, 1.5, clearance);
  assert.equal(now.scrolled, 0, `${where}: the list is at its start`);
}

/** The group fills the view, Hide is at its foot and its members scroll. */
function fills(now, index, where, line = 1.5, top = 0) {
  const group = now.groups[index];
  near(group.top, top, `${where}: its top is at the top`);
  near(group.bottom, now.height, `${where}: its foot is at the foot`);
  near(
    group.hide.bottom,
    group.bottom - 1,
    `${where}: Hide is at its foot`,
    line,
  );
  near(
    group.hide.top,
    group.listBottom,
    `${where}: Hide is under the members`,
    line,
  );
  assert.equal(group.words, "Hide", where);
  assert.equal(group.expanded, "true", where);
  assert.ok(group.hit, `${where}: Hide can be pressed`);
  assert.ok(group.range > 100, `${where}: its members scroll (${group.range})`);
}

for (const [mode, stylesheet, options] of [
  ["full", css, {}],
  ["without-scope", scopeFree.toString(), {}],
  ["phone width", css, PHONE],
]) {
  const pointer = options.hasTouch ? "touch" : "mouse";
  const { page, show, read, control, list, scrollTo, close } = await open(
    options,
    { stylesheet, pointer },
  );
  const press = (index) =>
    pointer === "touch" ? control(index).tap() : control(index).click();
  const same = async (index) =>
    assert.equal(
      await control(index).getAttribute("data-same"),
      `${index}`,
      `${mode}: Hide is the control Show was`,
    );
  // Names each control by its place, and brings the whole list into a phone's
  // window, with the page it is in scrolled.
  const mark = () =>
    page.evaluate(() => {
      document
        .querySelectorAll(".kozmos-poi-result-group > button")
        .forEach((node, index) => (node.dataset.same = `${index}`));
      window.scrollTo(0, 40);
    });

  // Opened, whatever the padding and wherever it stood, it fills the view.
  for (const padding of [0, 16, 40])
    for (const index of [0, 1, 2]) {
      await show({ groups: phones(), box: { padding: `${padding}px 16px` } });
      await mark();
      const before = await read();
      assert.equal(before.groups[index].bar, null, "closed, it draws no bar");
      await press(index);
      await settleLayout(page);
      const now = await read();
      const where = `${mode}: ${padding} of padding, group ${index} opened`;
      fills(now, index, where);
      await same(index);
      assert.equal(
        now.groups[index].bar,
        "thin",
        `${where}: Kozmos's thin bar`,
      );
      assert.equal(now.page, before.page, `${where}: the page moved`);
      // The members move, and neither the group nor Hide does.
      await list(index).evaluate((node) => (node.scrollTop = 300));
      await settleLayout(page);
      const down = await read();
      assert.equal(down.groups[index].inner, 300, where);
      fills(down, index, `${where}, scrolled`);
      assert.equal(down.scrolled, now.scrolled, `${where}: the list moved`);
    }
  passed.push(
    `${mode}: opened, it fills the view at 0, 16 and 40 of padding, first, second and last`,
  );

  // It follows the size of what it is in, at once, its own scroll kept.
  await show({ groups: phones(), box: { padding: "16px" } });
  await mark();
  await press(0);
  await settleLayout(page);
  await list(0).evaluate((node) => (node.scrollTop = 700));
  for (const style of [
    { height: "420px" },
    { height: "590px" },
    { padding: "16px 16px 60px" },
    { height: "640px" },
  ]) {
    await page
      .getByTestId("scroller")
      .evaluate((node, style) => Object.assign(node.style, style), style);
    await settleLayout(page);
    const now = await read();
    fills(now, 0, `${mode}: ${JSON.stringify(style)}`);
    assert.equal(now.groups[0].inner, 700, `${mode}: its own scroll is kept`);
  }
  passed.push(`${mode}: it follows the size of what its list scrolls in`);

  // One that needs less takes less; one the room cannot hold is not capped,
  // and opens where it stands.
  await show({
    groups: phones([60, 3, 40, 5, 5, 5, 5, 5]).map((group) => ({
      ...group,
      name: "Northfield Artisan Bakery and Coffee Roastery",
    })),
    box: { padding: "16px" },
  });
  await press(1);
  await settleLayout(page);
  {
    const now = await read();
    const group = now.groups[1];
    near(group.top, 0, `${mode}: a short group comes to the top`);
    assert.ok(group.bottom < now.height - 50, `${mode}: it takes less`);
    assert.equal(group.range, 0, `${mode}: it does not scroll`);
    // And its words, wrapped in less width, still leave Hide in view.
    await page.getByTestId("scroller").evaluate((node) => {
      node.style.height = `${window.read().groups[1].bottom + 40}px`;
    });
    await settleLayout(page);
    await page.getByTestId("scroller").evaluate((node) => {
      node.style.width = "210px";
    });
    await settleLayout(page);
    const narrow = (await read()).groups[1];
    assert.ok(narrow.range > 0, `${mode}: narrow, its words need no more room`);
    near(
      narrow.bottom - narrow.top,
      (await read()).height,
      `${mode}: narrow, it is as tall as the view`,
    );
  }
  await show({ groups: phones(), box: { padding: "16px", height: 130 } });
  {
    // Playwright brings what it presses into view: before the reading.
    await control(0).scrollIntoViewIfNeeded();
    const before = await read();
    await press(0);
    await settleLayout(page);
    const now = await read();
    assert.equal(now.groups[0].bar, null, `${mode}: no room: not capped`);
    assert.equal(now.groups[0].range, 0, `${mode}: no room: as tall as it is`);
    assert.ok(now.groups[0].bottom > 4000, `${mode}: no room: every member`);
    assert.equal(now.scrolled, before.scrolled, `${mode}: no room: stays put`);
    // More room, and it is; less again, and it is not.
    for (const [height, bar] of [
      [500, "thin"],
      [130, null],
    ]) {
      await page
        .getByTestId("scroller")
        .evaluate(
          (node, height) => (node.style.height = `${height}px`),
          height,
        );
      await settleLayout(page);
      assert.equal((await read()).groups[0].bar, bar, `${mode}: at ${height}`);
    }
  }
  passed.push(
    `${mode}: a short group takes less, and one without room is not capped`,
  );

  // Hide, from half way in and from past its end, held by the group, by a
  // product, and by one that answers late or never.
  for (const held of ["itself", "product", "late", "refuses"])
    for (const from of ["half way", "past its end"]) {
      await show({
        groups: phones([30, 30, 5, 4, 4, 4, 4, 4, 4], [1]),
        box: { padding: "8px 16px" },
        held,
      });
      await mark();
      const opened = (await read()).groups[1];
      assert.equal(opened.bar, "thin", "open from the start, it is sized");
      await scrollTo(opened.top + (from === "half way" ? 0 : 300));
      await list(1).evaluate(
        (node, end) => (node.scrollTop = end ? 1e6 : 900),
        from !== "half way",
      );
      await settleLayout(page);
      const before = await read();
      const where = `${mode}: held by ${held}, Hide from ${from}`;
      await press(1);
      if (held === "late") {
        const waiting = await read();
        assert.equal(waiting.scrolled, before.scrolled, `${where}: it waits`);
        assert.equal(waiting.groups[1].inner, before.groups[1].inner, where);
        await page.waitForFunction(
          () => window.read().groups[1].expanded === "false",
        );
      }
      await settleLayout(page);
      const now = await read();
      await same(1);
      assert.equal(now.page, before.page, `${where}: the page moved`);
      if (held === "refuses") {
        assert.deepEqual(now, before, `${where}: refused, something moved`);
        continue;
      }
      const group = now.groups[1];
      assert.equal(group.words, "Show 29 more", where);
      assert.equal(group.rows, 1, `${where}: its members are gone`);
      assert.equal(group.inner, 0, where);
      assert.equal(group.bar, null, where);
      near(group.top, 0, `${where}: it is at the top`);
      assert.ok(
        now.groups[2].bottom < now.height && now.groups[3].top < now.height,
        `${where}: the groups below are in view`,
      );
      await press(1);
      await page.waitForFunction(
        () => window.read().groups[1].expanded === "true",
      );
      await settleLayout(page);
      assert.equal((await read()).groups[1].inner, 0, `${where}: opens afresh`);
    }
  passed.push(
    `${mode}: Hide from half way and past the end, held 4 ways, leaves it and those below in view`,
  );

  // Folded, the list scrolls no more: the page behind it, which does, stays.
  await show({ groups: phones([40, 1, 1]), box: { padding: "0 16px" } });
  await mark();
  await press(0);
  await settleLayout(page);
  await press(0);
  await settleLayout(page);
  assert.deepEqual(
    [(await read()).page, (await read()).range <= 0],
    [40, true],
    `${mode}: the page moved for a list that no longer scrolls`,
  );
  // And one group alone, which fills its list to the pixel.
  await show({ groups: phones([40]), box: { padding: "0 16px" } });
  await mark();
  await press(0);
  await settleLayout(page);
  // Without @scope the list keeps a paragraph's margins, which scroll.
  if (stylesheet === css)
    assert.equal((await read()).range, 0, `${mode}: alone, nothing scrolls`);
  assert.ok((await read()).range < 100, `${mode}: its rows overflow the list`);
  await page.evaluate(() => window.select("g0-30"));
  await settleLayout(page);
  assert.equal((await read()).page, 40, `${mode}: the page moved for it`);
  assert.ok((await read()).groups[0].inner > 1000, `${mode}: it came in`);
  // A short group in a list with room to spare: nothing has to move.
  await show({ groups: phones([2, 3]), box: { padding: "0 16px" } });
  await mark();
  await press(1);
  await settleLayout(page);
  assert.equal((await read()).groups[1].rows, 3);
  assert.equal((await read()).page, 40, `${mode}: the page moved for a list`);
  passed.push(`${mode}: the page behind the list never moves`);

  // A selected result comes into view in its group, and its group in the list.
  await show({ groups: phones([40, 30, 30], [0, 1]), box: { padding: "8px" } });
  await mark();
  const inView = async (id) => {
    const card = await page.evaluate((id) => {
      const box = document.querySelector(`[data-poi-id="${id}"]`);
      const own = box.closest("ul").getBoundingClientRect();
      const at = box.getBoundingClientRect();
      return { above: at.top - own.top, below: own.bottom - at.bottom };
    }, id);
    assert.ok(
      card.above >= -0.5 && card.below >= -0.5,
      `${mode}: ${id} is out of its group's view: ${JSON.stringify(card)}`,
    );
  };
  for (const [id, index] of [
    ["g0-25", 0],
    ["g1-20", 1],
    ["g0-3", 0],
    ["g0-39", 0],
    ["g1-0", 1],
  ]) {
    await page.evaluate((id) => window.select(id), id);
    await settleLayout(page);
    await page.waitForTimeout(50);
    const now = await read();
    await inView(id);
    near(now.groups[index].top, 0, `${mode}: ${id}: its group is in view`);
    near(now.groups[index].bottom, now.height, `${mode}: ${id}: all of it`);
    assert.equal(now.page, 40, `${mode}: ${id}: the page moved`);
  }
  // The product opens the group and selects in it at once: a pin's tap.
  await show({
    groups: phones([40, 30, 30]),
    box: { padding: "8px" },
    held: "product",
  });
  await mark();
  await page.evaluate(() => window.hold("g1", true, "g1-22"));
  await settleLayout(page);
  await page.waitForTimeout(50);
  fills(await read(), 1, `${mode}: opened by a pin`);
  await inView("g1-22");
  passed.push(`${mode}: a selected result, in its group, in the list`);

  // The keyboard: Escape goes from a member to Hide and folds nothing, and
  // Enter folds. Escape is the product's again on Hide, and in a closed group.
  await show({ groups: phones([30, 12, 12]), box: { padding: "0 16px" } });
  await mark();
  await page.evaluate(() => {
    window.escapes = [];
    window.addEventListener("keydown", (event) => {
      if (event.key === "Escape") window.escapes.push(event.defaultPrevented);
    });
  });
  // WebKit's Tab passes buttons by; with Alt it does not.
  const tab =
    page.context().browser().browserType().name() === "webkit"
      ? "Alt+Tab"
      : "Tab";
  const focus = () =>
    page.evaluate(() => {
      const node = document.activeElement;
      return [node?.textContent, node?.matches(":focus-visible") ?? false];
    });
  assert.equal(await control(0).getAttribute("aria-keyshortcuts"), null);
  await control(0).focus();
  await page.keyboard.press("Enter");
  await settleLayout(page);
  assert.equal((await focus())[0], "Hide", `${mode}: focus stays`);
  fills(await read(), 0, `${mode}: opened by a key`);
  assert.equal(await control(0).getAttribute("aria-keyshortcuts"), "Escape");
  for (const member of [2, 17]) {
    // Come to by the keyboard, so that where it goes shows its ring.
    await page.locator(`[data-poi-id="g0-${member}"] button`).last().focus();
    await page.keyboard.press(tab);
    await page.keyboard.press("Escape");
    await settleLayout(page);
    assert.deepEqual(await focus(), ["Hide", true], `${mode}: from ${member}`);
    assert.equal((await read()).groups[0].rows, 30, "Escape folds nothing");
  }
  await page.keyboard.press("Escape");
  await page.keyboard.press("Enter");
  await settleLayout(page);
  assert.deepEqual(await focus(), ["Show 29 more", true], `${mode}: folded`);
  await page.locator('[data-poi-id="g0-0"] button').first().focus();
  await page.keyboard.press("Escape");
  assert.deepEqual(
    await page.evaluate(() => window.escapes),
    [true, true, false, false],
    `${mode}: which Escapes the group took`,
  );
  passed.push(
    `${mode}: Escape goes to Hide from a member, and focus stays on it`,
  );

  // Where no member takes focus the list is a Tab stop itself, named, with its
  // focus drawn, and the arrows scroll it: a keyboard still reads them all.
  // Anywhere else it is none, though Firefox makes one of any box that scrolls.
  for (const shut of [false, true]) {
    await show({
      groups: phones([40, 1, 1]),
      box: { padding: "0 16px" },
      shut,
    });
    await mark();
    // Opened by its key. WebKit on Linux keeps Shift+Tab on any button that
    // was clicked, a plain one in a plain page too; Safari's does not.
    await control(0).focus();
    await page.keyboard.press("Enter");
    await settleLayout(page);
    fills(await read(), 0, `${mode}: ${shut ? "unavailable" : "available"}`);
    if (!shut) {
      // The stop would be the one before its first member.
      await page.locator('[data-poi-id="g0-0"] button').first().focus();
      await page.keyboard.press(`Shift+${tab}`);
      assert.ok(
        await list(0).evaluate((node) => node !== document.activeElement),
        `${mode}: the list of members is a stop with no name and no focus drawn`,
      );
      continue;
    }
    await control(0).focus();
    const plain = await page.screenshot();
    await page.keyboard.press(`Shift+${tab}`);
    const where = `${mode}: with no member to focus`;
    assert.deepEqual(
      await page.evaluate(() => [
        document.activeElement.tagName,
        document.activeElement.getAttribute("aria-label"),
      ]),
      ["UL", "Phone Pod, 40 results"],
      where,
    );
    await settleLayout(page);
    // Drawn over its rows, all the way down each side of them.
    const ringed = await page.evaluate(
      async ([before, after]) => {
        const read = async (png) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d");
          context.drawImage(image, 0, 0);
          return (x, y) => [...context.getImageData(x, y, 1, 1).data].join();
        };
        const [plain, focused] = [await read(before), await read(after)];
        const box = document.activeElement.getBoundingClientRect();
        const sides = [Math.ceil(box.left), Math.floor(box.right) - 1];
        const rows = [];
        for (let y = Math.ceil(box.top) + 16; y < box.bottom - 1; y++)
          rows.push(sides.every((x) => plain(x, y) !== focused(x, y)));
        return rows.filter(Boolean).length / rows.length;
      },
      [plain, await page.screenshot()].map((png) => png.toString("base64")),
    );
    assert.ok(ringed > 0.98, `${where}: ${ringed} of its focus is drawn`);
    await page.keyboard.press("End");
    await page.waitForFunction(() => window.read().groups[0].inner > 1000);
    await page.keyboard.press("Escape");
    assert.equal((await focus())[0], "Hide", `${where}: Escape`);
  }
  passed.push(
    `${mode}: the list is a Tab stop only where none of its members is, named and drawn`,
  );

  // A bar of the product's over the box, and what it says of it (scroll-padding).
  await show({
    groups: phones([30, 30, 30, 4, 4, 4, 4, 4, 4]),
    box: { scrollPadding: "56px 0 20px" },
    bar: true,
  });
  await mark();
  for (const step of ["opened", "a member selected", "closed past its end"]) {
    if (step === "opened") await press(1);
    if (step === "a member selected") {
      await scrollTo((await read()).scrolled - 100);
      await page.evaluate(() => window.select("g1-20"));
    }
    if (step === "closed past its end") {
      await scrollTo((await read()).scrolled + 200);
      await press(1);
    }
    await settleLayout(page);
    await page.waitForTimeout(50);
    const { groups, height } = await read();
    const where = `${mode}: under a product's bar, ${step}`;
    near(groups[1].top, 56, `${where}: its top is clear of the bar`);
    if (step !== "closed past its end")
      near(groups[1].bottom, height - 20, `${where}: and its foot of the edge`);
  }
  passed.push(
    `${mode}: a product's bar, by its scroll-padding, covers none of it`,
  );

  // Long words, 200% text at 320 and right to left: nothing scrolls across,
  // Hide is 44 tall or more, and a member and Hide are whole.
  for (const [dir, size, width] of [
    ["ltr", 16, 432],
    ["rtl", 16, 432],
    ["ltr", 32, 320],
    ["rtl", 32, 320],
  ]) {
    await page.setViewportSize({ width, height: 760 });
    await page.evaluate((size) => {
      document.documentElement.style.fontSize = `${size}px`;
    }, size);
    await show({
      dir,
      groups: [
        {
          id: "long",
          name: "Northfield Artisan Bakery & Coffee Roastery, Donaudampfschifffahrtsgesellschaft",
          count: 12,
        },
        { id: "pod", name: "Phone Pod", count: 12 },
      ],
      box: { padding: "0 16px" },
    });
    await mark();
    await press(1);
    await settleLayout(page);
    const now = await read();
    const where = `${mode}: ${dir}, ${size}px text at ${width}`;
    // Without @scope it is a word on a line, which has room under it.
    fills(now, 1, where, stylesheet === css ? 1.5 : size / 2);
    // Its padding is a utility, which @scope holds.
    if (stylesheet === css)
      assert.ok(
        now.groups[1].hide.bottom - now.groups[1].hide.top >= 44,
        where,
      );
    assert.ok(
      await page
        .getByTestId("scroller")
        .evaluate((node) =>
          [node, ...node.querySelectorAll("ul")].every(
            (box) => box.scrollWidth <= box.clientWidth,
          ),
        ),
      `${where}: something scrolls sideways`,
    );
  }
  passed.push(`${mode}: long names, 200% text at 320 and right to left`);
  await close();
}

{
  // What is read keeps its place when the room changes, both ways, whatever
  // the browser's own anchoring does: Safari has none.
  const { page, show, read, close } = await open({});
  const resize = async (height) => {
    await page.getByTestId("scroller").evaluate((node, to) => {
      node.style.height = `${to}px`;
    }, height);
    await settleLayout(page);
    return read();
  };
  const scroll = async (selector, top) => {
    await page
      .locator(selector)
      .first()
      .evaluate((node, to) => {
        node.scrollTop = to;
      }, top);
    await settleLayout(page);
  };
  const LIST = "[data-testid=scroller]";
  const MEMBERS = ".kozmos-poi-result-group > ul";

  await show({ groups: phones([60, 40, 12], [0]), box: { height: 590 } });
  await scroll(MEMBERS, 900);
  await scroll(LIST, 240);
  // Each change of the scrollbar's mark styles every member anew, and a sheet
  // under a finger changes the room at every frame: 250 members would stutter.
  const marked = await page
    .locator(MEMBERS)
    .first()
    .evaluateHandle((node) => {
      const seen = { changes: 0 };
      new MutationObserver((changes) => {
        seen.changes += changes.length;
      }).observe(node, { attributeFilter: ["data-kozmos-scrollbar"] });
      return seen;
    });
  for (const [height, when] of [
    [300, "smaller"],
    // The box is as tall before the group is, and cuts the list's scroll.
    [590, "as tall again"],
  ]) {
    const now = await resize(height);
    near(now.scrolled, 240, `${when}: the list's place`);
    near(now.groups[0].inner, 900, `${when}: the members' place`);
    assert.ok(now.groups[0].hide.top >= -1, `${when}: Hide is in view`);
  }
  // Smaller still, Hide would leave: the list follows it, no further.
  const least = await resize(200);
  near(least.groups[0].hide.top, 0, "smaller still: Hide is at the top");
  near(least.groups[0].inner, 900, "smaller still: the members' place");
  assert.equal(
    await marked.evaluate((seen) => seen.changes),
    0,
    "a group that scrolls before and after is not marked again",
  );

  // Where no member fits the list alone scrolls: its place is the members',
  // and theirs again once one does.
  await scroll(LIST, 0);
  await resize(590);
  const whole = await resize(110);
  assert.equal(whole.groups[0].range, 0, "no member fits: it scrolls itself");
  near(whole.groups[0].top, -900, "no member fits: the same one is read", 2);
  const again = await resize(590);
  near(again.groups[0].inner, 900, "one fits again: the members' place", 2);
  near(again.groups[0].top, 0, "one fits again: its top is at the list's");

  // An open group that is read past gives nothing it takes to what is read.
  await show({ groups: phones([60, 40, 12], [0, 1]), box: { height: 590 } });
  await scroll(LIST, (await read()).groups[1].top);
  near((await read()).groups[1].top, 0, "the second group is at the top");
  for (const height of [420, 590])
    near((await resize(height)).groups[1].top, 0, `read past, at ${height}`);
  passed.push(`what is read keeps its place when the room changes`);
  await close();
}

{
  // At its members' end the scroll carries on to the list, and the next
  // group is reached without Hide.
  const { page, show, read, control, list, close } = await open({});
  await show({ groups: phones([12, 40, 12]), box: { padding: "16px" } });
  await control(0).click();
  await settleLayout(page);
  const over = await list(0).boundingBox();
  await page.mouse.move(over.x + 100, over.y + 200);
  let turns = 0;
  for (; turns < 60; turns++) {
    await page.mouse.wheel(0, 240);
    await page.waitForTimeout(60);
    const now = await read();
    if (now.scrolled > 0) near(now.groups[0].inner, now.groups[0].range, "end");
    // A turn may still be on its way: WebKit on Linux glides.
    if (now.scrolled > 100 && now.groups[1].hide.bottom < now.height) break;
  }
  const now = await read();
  assert.ok(now.scrolled > 100, `the wheel stopped at the group's end`);
  assert.ok(now.groups[1].hide.bottom < now.height, "the next is in view");
  assert.equal(
    await list(0).evaluate(
      (node) => getComputedStyle(node).overscrollBehaviorY,
    ),
    "auto",
    "a finger's scroll carries on too",
  );
  passed.push(`a wheel goes on to the next group at the members' end`);
  await close();
}

for (const [device, options] of [
  ["desktop", {}],
  ["phone", PHONE],
]) {
  // In the page's own flow the window is the room; in AdaptiveMapShell's
  // sheet its content is, and no scrollbar rests there (decision 75).
  const { page, show, read, control, list, close } = await open(options);
  await show({ within: "page", groups: phones() });
  await control(1).click();
  await settleLayout(page);
  fills(await read(), 1, `${device}: in the page`);
  await page.evaluate(() => {
    // A box that scrolls only sideways computes to one that scrolls down too.
    document.querySelector(
      ".kozmos-poi-result-list",
    ).parentElement.style.overflowX = "auto";
  });
  await page.setViewportSize({
    width: options.viewport?.width ?? 432,
    height: 500,
  });
  await settleLayout(page);
  assert.equal((await read()).height, 500);
  fills(await read(), 1, `${device}: in a smaller window`);
  await page.setViewportSize(options.viewport ?? { width: 432, height: 760 });
  await show({ within: "sheet", groups: phones() });
  await page.waitForTimeout(200);
  await control(0).click();
  await settleLayout(page);
  const now = await read();
  fillsSheet(now, `${device}: in the sheet`, 4);
  assert.equal(now.groups[0].bar, "hidden", `${device}: the sheet's bar`);
  assert.equal(
    await list(0).evaluate((node) => node.offsetWidth - node.clientWidth),
    0,
    `${device}: a scrollbar takes room in the sheet`,
  );
  passed.push(`${device}: it fills the window, and the shell's sheet`);
  await close();
}

{
  // A dialog around the list keeps its own Escape: it closes, and the group
  // neither takes the key nor holds it back.
  const { page, show, control, close } = await open({});
  await show({ within: "dialog", groups: phones([30, 12]) });
  await control(0).click();
  await settleLayout(page);
  assert.equal(await control(0).textContent(), "Hide");
  await page.locator('[data-poi-id="g0-2"] button').first().focus();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "detached" });
  passed.push(`a dialog around the list closes on Escape from a member`);
  await close();
}

for (const reducedMotion of ["reduce", "no-preference"])
  for (const counts of [[30], [30, 30]]) {
    // A sheet fitted to its content grows as the group opens: with it, and to
    // as tall as the sheet goes. Each sizes the other, so a browser may say
    // that it left a size for its next frame; it is how the two settle.
    const { page, show, read, control, close } = await open({
      ...PHONE,
      reducedMotion,
    });
    await show({ within: "sheet", fitted: true, groups: phones(counts) });
    await page.waitForTimeout(300);
    const before = await read();
    await control(0).click();
    await page.waitForTimeout(1200);
    const now = await read();
    const where = `a fitted sheet, ${counts.length} group(s), motion: ${reducedMotion}`;
    assert.ok(
      now.height > before.height + 200 && now.height > 500,
      `${where}: it grew from ${before.height} to ${now.height}`,
    );
    // One detent has no grip.
    fillsSheet(now, where, 0);
    await close({ loops: true });
  }
for (const at of [20, 45]) {
  // The browser draws the opening's first frame and then none until its time
  // is up, as a busy phone does: the sheet has grown only as far as that one.
  const { page, show, read, control, close } = await open({
    ...PHONE,
    reducedMotion: "no-preference",
  });
  await show({ within: "sheet", fitted: true, groups: phones([30]) });
  await page.waitForTimeout(300);
  await page.evaluate((at) => {
    const times = [0, at, 1000];
    const real = window.requestAnimationFrame.bind(window);
    window.cancelAnimationFrame = window.clearTimeout.bind(window);
    // Each once the sheet has followed the one before.
    window.requestAnimationFrame = (step) => {
      const time = times.length > 1 ? times.shift() : times[0];
      return window.setTimeout(() => real(() => step(time)), 60);
    };
  }, at);
  await control(0).click();
  await page.waitForTimeout(800);
  const now = await read();
  const where = `a fitted sheet, drawn at ${at} ms and then at the end`;
  assert.ok(now.height > 500, `${where}: it is ${now.height} tall`);
  fillsSheet(now, where, 0);
  await close({ loops: true });
}
passed.push(
  `a sheet fitted to its content grows with the group, to its tallest`,
);

/** The standard curve, cubic-bezier(0.4, 0, 0.2, 1), at `x`. */
function eased(x) {
  const at = (a, b, t) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t ** 2 * (1 - t) + t ** 3;
  let [low, high] = [0, 1];
  for (let step = 0; step < 30; step++) {
    const t = (low + high) / 2;
    if (at(0.4, 0.2, t) < x) low = t;
    else high = t;
  }
  return at(0, 1, (low + high) / 2);
}

/** Holds a traced movement to one ease of the height, the list and the mark. */
function moves(frames, where) {
  const [first, last] = [frames[0], frames.at(-1)];
  const grew = last.height > first.height;
  const from = frames.findLastIndex(({ height }, index) =>
    frames
      .slice(0, index + 1)
      .every((frame) => Math.abs(frame.height - height) < 0.01),
  );
  const to = frames.findIndex(
    ({ height }) => Math.abs(height - last.height) < 0.5,
  );
  const way = frames.slice(from + 1, to);
  assert.ok(
    way.length >= 3,
    `${where}: ${way.length} steps on the way from ${first.height} to ${last.height}`,
  );
  const began = frames[from].at;
  const took = frames[to].at - began;
  // The curve's last half pixel comes a little before its time is up.
  assert.ok(
    took > MOTION * 0.92 && took < MOTION + 250,
    `${where}: it took ${took} ms`,
  );
  const gap = Math.max(
    17,
    ...way.map(({ at }, index) => at - (way[index - 1]?.at ?? began)),
  );
  way.forEach((frame, index) => {
    const before = index ? way[index - 1] : first;
    assert.ok(
      grew ? frame.height >= before.height : frame.height <= before.height,
      `${where}: the height turned back at ${frame.height}`,
    );
    const progress =
      (frame.height - first.height) / (last.height - first.height);
    near(
      progress,
      eased((frame.at - began) / MOTION),
      `${where}: ${Math.round(frame.at - began)} ms in, the height's ease`,
      0.03,
    );
    near(
      frame.scrolled,
      first.scrolled + (last.scrolled - first.scrolled) * progress,
      `${where}: the list moves with the height`,
      2,
    );
    // The browser times the mark's own turn: the same ease, a frame or two off.
    const turned = Math.abs(frame.turn - first.turn) / 180;
    const early = eased(Math.max(0, frame.at - began - 2 * gap) / MOTION);
    const late = eased(Math.min(1, (frame.at - began + 2 * gap) / MOTION));
    assert.ok(
      turned >= early - 0.02 && turned <= late + 0.02,
      `${where}: the mark turns with the height (${turned}, not ${early} to ${late})`,
    );
  });
  assert.ok(
    Math.abs(last.scrolled - first.scrolled) > 50,
    `${where}: the list moved ${last.scrolled - first.scrolled}`,
  );
  assert.equal(new Set(frames.map(({ page }) => page)).size, 1, where);
  return way.length;
}

for (const [device, options] of [
  ["desktop", {}],
  ["phone", PHONE],
]) {
  const {
    page,
    show: draw,
    read,
    control,
    scrollTo,
    close,
  } = await open({
    ...options,
    reducedMotion: "no-preference",
  });
  await page.addStyleTag({
    content: `* { --semantics-motion-duration-scale: ${PACE} !important }`,
  });
  // With all of the list in a phone's window.
  const show = async (scene) => {
    await draw(scene);
    await page.evaluate(() => window.scrollTo(0, 40));
  };
  const trace = (index) => page.evaluate((index) => window.trace(index), index);
  const traced = () => page.evaluate(() => window.traced());
  const rest = () => page.waitForTimeout(MOTION + 220);
  const scene = {
    groups: phones([30, 30, 30, 5, 5, 5, 5, 5, 5]),
    box: { padding: "16px" },
  };

  // Open and closed, the height, the list and the mark are one movement.
  await show(scene);
  await scrollTo(60);
  await control(1).focus();
  await trace(1);
  await page.keyboard.press("Enter");
  await rest();
  const opening = await traced();
  const opened = moves(opening, `${device}: opening`);
  fills(await read(), 1, `${device}: opened`);
  assert.ok(
    opening.every(({ focus }) => /^(Show 29 more|Hide)$/.test(focus)),
    `${device}: focus left the control`,
  );
  await page
    .locator(".kozmos-poi-result-group > ul")
    .nth(1)
    .evaluate((node) => {
      node.scrollTop = 1200;
    });
  await scrollTo((await read()).scrolled + 90);
  await trace(1);
  await page.keyboard.press("Enter");
  await rest();
  const closing = await traced();
  const closed = moves(closing, `${device}: closing`);
  const under = closing.filter(({ words }) => words !== "Hide");
  assert.ok(
    under.every(({ inner }) => inner === 0),
    `${device}: its own scroll goes back at the start`,
  );
  const last = under.findIndex(({ rows }) => rows === 1);
  assert.ok(
    under.slice(0, last).every(({ rows }) => rows === 30) &&
      Math.abs(under[last].height - closing.at(-1).height) < 0.5,
    `${device}: its members stay drawn until it has closed`,
  );
  passed.push(
    `${device}: it opens in ${opened} steps and closes in ${closed}, height, list and mark on one ease`,
  );

  /** Presses group 1's control and, once it is well on its way, `act`s. */
  const midway = (act) =>
    page.evaluate(
      (act) =>
        new Promise((resolve) => {
          const tall = () => {
            const { top, bottom } = window.read().groups[1];
            return bottom - top;
          };
          const control = document.querySelectorAll(
            ".kozmos-poi-result-group > button",
          )[1];
          const from = tall();
          control.focus({ preventScroll: true });
          control.click();
          requestAnimationFrame(function look() {
            if (Math.abs(tall() - from) < 120) requestAnimationFrame(look);
            else {
              if (act === "press") control.click();
              else window.scroller().scrollTo({ top: 20, behavior: "instant" });
              resolve(from);
            }
          });
        }),
      act,
    );

  // Pressed on the way, it turns back from where it is.
  for (const start of [false, true]) {
    await show({
      ...scene,
      groups: phones([30, 30, 30, 5, 5], start ? [1] : []),
    });
    await trace(1);
    const height = await midway("press");
    await rest();
    const frames = await traced();
    const where = `${device}: pressed again, ${start ? "closing" : "opening"}`;
    const away = frames.map((frame) => Math.abs(frame.height - height));
    const far = Math.max(...away);
    const turn = away.indexOf(far);
    assert.ok(far > 119 && far < 440, `${where}: ${far} in`);
    near(away.at(-1), 0, `${where}: back where it was`);
    assert.ok(
      away.every(
        (at, index) =>
          !index ||
          (index <= turn ? at >= away[index - 1] : at <= away[index - 1]),
      ),
      `${where}: it turns once: ${away.map(Math.round)}`,
    );
    assert.ok(
      new Set(away.slice(turn).map(Math.round)).size >= 4,
      `${where}: it eased back`,
    );
    assert.equal(frames.at(-1).words, start ? "Hide" : "Show 29 more");
    assert.ok(
      frames.slice(2).every(({ focus }) => /^(Show 29 more|Hide)$/.test(focus)),
      `${where}: focus left the control`,
    );
  }
  passed.push(`${device}: pressed on the way, it turns back from where it is`);

  // The first drawing, and a change of size: at once.
  await show({ ...scene, groups: phones([30, 30, 30], [0]) });
  {
    await page.evaluate(
      (next) => {
        window.show(next);
        window.trace(0);
      },
      { ...scene, groups: phones([30, 30, 30], [0]) },
    );
    await rest();
    const drawn = await traced();
    assert.equal(
      new Set(drawn.map(({ height }) => height)).size,
      1,
      `${device}: the first drawing moved`,
    );
    await trace(0);
    await page
      .getByTestId("scroller")
      .evaluate((node) => (node.style.height = "480px"));
    await rest();
    assert.ok(
      new Set((await traced()).map(({ height }) => height)).size <= 2,
      `${device}: a change of size moved it`,
    );
  }
  // And a room that changes on the way has it at the end.
  await show(scene);
  await control(1).click();
  await page.waitForTimeout(80);
  await page
    .getByTestId("scroller")
    .evaluate((node) => (node.style.height = "500px"));
  await rest();
  fills(await read(), 1, `${device}: the room changed on the way`);
  passed.push(`${device}: the first drawing and a change of size are at once`);

  // Reduced motion, by the system, by the product, and a scale of 0: at once.
  for (const how of ["system", "product", "scale"]) {
    if (how === "system") await page.emulateMedia({ reducedMotion: "reduce" });
    await page.evaluate((how) => {
      const { dataset } = document.documentElement;
      if (how === "product") dataset.kozmosMotion = "reduced";
      else delete dataset.kozmosMotion;
      document.getElementById("scale")?.remove();
      if (how === "scale") {
        const sheet = document.createElement("style");
        sheet.id = "scale";
        sheet.textContent =
          "* { --semantics-motion-duration-scale: 0 !important }";
        document.head.append(sheet);
      }
    }, how);
    await show(scene);
    for (const word of ["Hide", "Show 29 more"]) {
      await trace(1);
      await control(1).click();
      await rest();
      const frames = await traced();
      assert.ok(
        new Set(frames.map(({ height }) => height)).size === 2 &&
          new Set(frames.map(({ scrolled }) => scrolled)).size <= 2,
        `${device}: ${how}: it moved on its way to ${word}`,
      );
      assert.equal(frames.at(-1).words, word);
    }
    await page.emulateMedia({ reducedMotion: "no-preference" });
  }
  await page.evaluate(() => {
    delete document.documentElement.dataset.kozmosMotion;
    document.getElementById("scale")?.remove();
  });
  passed.push(`${device}: reduced motion and a scale of 0 jump to the end`);

  // The product, or the reader, scrolls the list on the way: the list is
  // theirs, and the height goes on to its end. (A smooth scroll's first tick
  // moves nothing, so one that a product starts on the way is not seen.)
  for (const who of ["product", "reader"]) {
    await show({ ...scene, groups: phones([30, 30, 30, 5, 5, 5, 5]) });
    const over = await page.getByTestId("scroller").boundingBox();
    await page.mouse.move(over.x + 100, over.y + 60);
    await trace(1);
    if (who === "product") await midway("scroll");
    else {
      await control(1).evaluate((node) => node.click());
      await page.waitForFunction(() => window.scroller().scrollTop > 60, null, {
        polling: "raf",
      });
      await page.mouse.wheel(0, -40);
    }
    await page.waitForTimeout(MOTION + 620);
    const frames = await traced();
    const where = `${device}: the ${who} scrolls on the way`;
    const { top, height } = frames.at(-1);
    assert.ok(top > 30, `${where}: the group took the list to ${top}`);
    near(height, (await read()).height, `${where}: the height goes on`);
    if (who === "reader") continue;
    const taken = frames.findIndex(
      ({ scrolled }, index) => index && scrolled < frames[index - 1].scrolled,
    );
    assert.ok(
      frames.slice(taken).every(({ scrolled }) => Math.abs(scrolled - 20) < 1),
      `${where}: the group took the list back`,
    );
    assert.ok(
      new Set(frames.slice(taken).map(({ height }) => Math.round(height)))
        .size >= 3,
      `${where}: the height stopped easing`,
    );
  }
  passed.push(
    `${device}: a product's scroll, or the reader's, wins on the way`,
  );

  // A pin's tap, with motion: the product opens the group and selects in it.
  // The result comes in once the group is open, and both are in view.
  await show({ ...scene, held: "product" });
  await page.evaluate(() => window.hold("g1", true, "g1-22"));
  await page.waitForTimeout(MOTION + 1220);
  fills(await read(), 1, `${device}: opened by a pin, with motion`);
  assert.ok(
    await page.evaluate(() => {
      const box = document.querySelector('[data-poi-id="g1-22"]');
      const own = box.closest("ul").getBoundingClientRect();
      const at = box.getBoundingClientRect();
      return at.top >= own.top - 0.5 && at.bottom <= own.bottom + 0.5;
    }),
    `${device}: the pin's result is out of its group's view`,
  );
  passed.push(`${device}: a group opened by a pin brings its result in`);
  await close();
}

for (const line of passed) console.log(`PASS result groups, ${line}`);
