import assert from "node:assert/strict";
import { createRequire } from "node:module";
import {
  buildReactFixture,
  launchFixtureBrowser,
  settleLayout,
} from "./lib/built-react-fixture.mjs";

/**
 * An open POIResultGroup's header and its Hide (decision 293), in a real
 * browser: the header sticks to the top of whatever scrolls, over its own
 * rows, for as long as its group is in view; Hide folds the group, brings
 * the list back to it and puts focus on its Show more, and moves nothing
 * further out than the list's own scroller; a selected result and a focused
 * control stay clear of the header. Unit tests hold the markup; only a
 * browser sticks, scrolls and focuses.
 */
const { code, css } = await buildReactFixture("result-groups-host.tsx");
// With and without every @scope rule, as check-result-presentation.mjs: what
// the header promises is owned CSS, and a modern browser hides a dependency
// on @scope.
const require = createRequire(`${process.cwd()}/packages/react/package.json`);
const postcss = require("postcss");
const scopeFree = postcss.parse(css);
scopeFree.walkAtRules("scope", (rule) => rule.remove());

const HEADER = ".kozmos-poi-result-group-header";
const phone = (open = [], counts = [60, 40, 12]) =>
  ["Phone Pod", "Phone Room", "Phone Room - Casual"].map((name, index) => ({
    id: ["pod", "room", "casual"][index],
    name,
    count: counts[index],
    open: open.includes(index),
  }));

async function open(pageOptions, { stylesheet = css, pointer = "mouse" } = {}) {
  const browser = await launchFixtureBrowser({ pointer });
  const page = await browser.newPage({
    viewport: { width: 432, height: 760 },
    reducedMotion: "reduce",
    hasTouch: pointer === "touch",
    ...pageOptions,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setContent(
    '<!doctype html><html><head></head><body style="margin:0"><div id="root"></div></body></html>',
  );
  await page.addStyleTag({ content: stylesheet });
  await page.addScriptTag({ content: code });
  return {
    page,
    show: async (scene) => {
      await page.evaluate((next) => {
        scrollTo(0, 0);
        window.show(next);
      }, scene);
      await settleLayout(page);
    },
    close: async () => {
      assert.deepEqual(errors, []);
      await browser.close();
    },
  };
}

/** What is where, from the top of what scrolls: its padding counted. */
const read = (page) =>
  page.evaluate((HEADER) => {
    const scroller =
      document.querySelector("[data-testid=scroller]") ??
      document.querySelector("[data-kozmos-scroller]");
    const node = scroller ?? document.scrollingElement;
    const top = scroller
      ? scroller.getBoundingClientRect().top + scroller.clientTop
      : 0;
    const active = document.activeElement;
    return {
      scrolled: node.scrollTop,
      page: scrollY,
      height: node.clientHeight,
      padding: scroller ? parseFloat(getComputedStyle(scroller).paddingTop) : 0,
      groups: [...document.querySelectorAll(".kozmos-poi-result-group")].map(
        (group) => {
          const box = group.getBoundingClientRect();
          const header = group
            .querySelector(`:scope > ${HEADER}`)
            ?.getBoundingClientRect();
          return {
            top: box.top - top,
            bottom: box.bottom - top,
            header: header && {
              top: header.top - top,
              bottom: header.bottom - top,
            },
          };
        },
      ),
      focus: active === document.body ? "body" : active?.textContent,
      ringed: active?.matches(":focus-visible") ?? false,
      stops: document.querySelectorAll("button:not([disabled])").length,
    };
  }, HEADER);

const scrollTo = async (page, top) => {
  await page.evaluate((top) => {
    const node =
      document.querySelector("[data-testid=scroller]") ??
      document.querySelector("[data-kozmos-scroller]") ??
      document.scrollingElement;
    node.scrollTo({ top, behavior: "instant" });
  }, top);
  await settleLayout(page);
};

/** The rows painted between the scroller's top and the header, by a hit test. */
const rowsAbove = (page) =>
  page.evaluate((HEADER) => {
    const scroller = document.querySelector("[data-testid=scroller]");
    const from = scroller.getBoundingClientRect().top;
    // The header that is stuck: the last one still at or above its place.
    const header = [...document.querySelectorAll(HEADER)]
      .map((node) => node.getBoundingClientRect())
      .filter((box) => box.top - from <= 120 && box.bottom > from)
      .at(-1);
    const found = [];
    for (let y = from + 1; y < header.top; y += 2)
      for (const x of [header.left + 24, header.right - 24])
        if (document.elementFromPoint(x, y)?.closest("li li"))
          found.push(Math.round(y - from));
    return found;
  }, HEADER);

const near = (actual, expected, message, within = 1.5) =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${message}: expected ${expected}, read ${actual}`,
  );
const hide = (page, name) =>
  page.getByRole("button", { name: `Hide ${name}`, exact: true });
const passed = [];

for (const [mode, stylesheet] of [
  ["full", css],
  ["without-scope", scopeFree.toString()],
]) {
  const { page, show, close } = await open({}, { stylesheet });
  const list = () => page.locator(".kozmos-poi-result-group");

  // It sticks, whatever the scroller's own padding, and no row shows above it.
  for (const padding of [0, 16, 40]) {
    await show({
      groups: phone([0]),
      box: { padding: `${padding}px 16px 16px` },
    });
    const rest = await read(page);
    assert.ok(rest.groups[0].header, `${mode}: an open group has a header`);
    near(
      rest.groups[0].header.top,
      rest.groups[0].top + 1,
      `${mode}: at rest the header is the group's first row`,
    );
    assert.equal(rest.groups[1].header, undefined, "a closed group has none");
    for (const top of [300, 1500, 4000]) {
      await scrollTo(page, top);
      const now = await read(page);
      near(
        now.groups[0].header.top,
        padding,
        `${mode}: ${padding} of padding, scrolled ${top}: the header is stuck`,
      );
      assert.deepEqual(
        await rowsAbove(page),
        [],
        `${mode}: ${padding} of padding, scrolled ${top}: rows show above the header`,
      );
    }
  }
  passed.push(`${mode}: sticks at 0, 16 and 40 of padding, no row above it`);

  // A product's own field pinned in the same scroller: the one property.
  await show({
    groups: phone([0]),
    pinned: true,
    box: {
      padding: "16px 16px 0",
      "--kozmos-poi-result-group-header-top": "3.5rem",
    },
  });
  await scrollTo(page, 1500);
  near(
    (await read(page)).groups[0].header.top,
    16 + 56,
    `${mode}: the header sticks under the product's field`,
  );
  assert.ok(
    await page.getByTestId("pinned").evaluate((field) => {
      const box = field.getBoundingClientRect();
      return field.contains(
        document.elementFromPoint(box.left + 60, box.top + 20),
      );
    }),
    `${mode}: a z-index of 1 keeps the product's field over the groups`,
  );
  await hide(page, "Phone Pod").click();
  await settleLayout(page);
  {
    const now = await read(page);
    assert.ok(
      now.groups[0].top >= 16 + 56 - 1.5,
      `${mode}: the folded group is under the product's field (${now.groups[0].top})`,
    );
  }
  passed.push(
    `${mode}: --kozmos-poi-result-group-header-top puts it under a product's field`,
  );

  // Two groups open: the header in view is the group in view's, and the next
  // one pushes it out.
  await show({ groups: phone([0, 1], [8, 8, 2]), box: { padding: "0 16px" } });
  const boundary = (await read(page)).groups[1].top;
  let pushed = 0;
  for (let top = boundary - 80; top <= boundary + 20; top += 5) {
    await scrollTo(page, top);
    const [first, second] = (await read(page)).groups;
    assert.ok(
      first.header.bottom <= second.header.top,
      `${mode}: scrolled ${top}, the two headers overlap`,
    );
    if (first.header.top < -1.5) {
      pushed++;
      near(
        first.header.bottom,
        first.bottom - 1,
        `${mode}: scrolled ${top}, the header leaves with its group's end`,
      );
    } else near(first.header.top, 0, `${mode}: scrolled ${top}, stuck`);
    if (second.top < -1.5)
      near(second.header.top, 0, `${mode}: scrolled ${top}, the second's`);
  }
  assert.ok(pushed >= 8, `${mode}: the sweep crossed the boundary (${pushed})`);
  passed.push(`${mode}: two open, the next header pushes the last one out`);

  // Hide, in its two places, held by the group, by a product, and by one
  // that answers late. The page scrolls too, further out than the list: a
  // list folded short enough no longer scrolls, and the page must not move.
  for (const held of ["itself", "product", "late"])
    for (const place of ["header", "end", "end, at the view's foot"]) {
      await show({
        groups: [
          ...phone([0, 1], [20, 20, 5]),
          ...["a", "b", "c", "d", "e"].map((id) => ({
            id,
            name: `Pod ${id}`,
            count: 4,
          })),
        ],
        box: { padding: "0 16px 16px" },
        held,
      });
      await page.evaluate(() => window.scrollTo(0, 40));
      const groups = (await read(page)).groups;
      const end = list().nth(1).locator(":scope > button");
      await scrollTo(
        page,
        place === "header"
          ? groups[1].top + 900
          : groups[1].bottom - (place === "end" ? 300 : 640),
      );
      const before = await read(page);
      assert.ok(before.groups[1].top < -500, "the group's start is far above");
      if (place === "header") await hide(page, "Phone Room").click();
      else await end.click();
      if (held === "late") {
        const waiting = await read(page);
        assert.equal(waiting.scrolled, before.scrolled, "it waits to be told");
        await page.waitForFunction(
          (HEADER) => document.querySelectorAll(HEADER).length === 1,
          HEADER,
        );
      }
      await settleLayout(page);
      const now = await read(page);
      const where = `${mode}: held by ${held}, Hide at the ${place}`;
      assert.equal(now.focus, "Show 19 more", `${where}: focus`);
      assert.equal(now.ringed, false, `${where}: a press leaves no ring`);
      near(now.groups[1].top, 12, `${where}: the group is back at the top`);
      assert.ok(
        now.groups[2].bottom < now.height && now.groups[3].top < now.height,
        `${where}: the groups below are in view`,
      );
      assert.equal(now.page, before.page, `${where}: the page moved`);
    }
  passed.push(
    `${mode}: Hide in both places, held 3 ways, goes back with focus on Show more`,
  );

  // Folded, the list no longer scrolls: the page behind it, which does,
  // stays where it was.
  await show({ groups: phone([0], [40, 1, 1]), box: { padding: "0 16px" } });
  await page.evaluate(() => window.scrollTo(0, 90));
  await scrollTo(page, 2000);
  await hide(page, "Phone Pod").click();
  await settleLayout(page);
  {
    const now = await read(page);
    assert.equal(now.page, 90, `${mode}: the page moved for the list`);
    assert.equal(now.scrolled, 0);
    assert.equal(now.focus, "Show 39 more");
  }
  passed.push(`${mode}: the page stays when the folded list no longer scrolls`);

  // A product that refuses: nothing moves, and focus stays. One that folds
  // it after the reader has moved on takes nothing from them.
  await show({
    groups: phone([0], [40, 12, 12]),
    box: { padding: "0 16px" },
    held: "refuses",
  });
  await scrollTo(page, 2000);
  await hide(page, "Phone Pod").focus();
  await page.keyboard.press("Enter");
  await settleLayout(page);
  {
    const now = await read(page);
    assert.deepEqual(await page.evaluate(() => window.heard), [["pod", false]]);
    assert.equal(now.scrolled, 2000, `${mode}: refused, the list moved`);
    assert.equal(now.focus, "Hide", `${mode}: refused, focus moved`);
  }
  passed.push(`${mode}: a product that refuses moves nothing`);

  // The keyboard: Hide is the group's first stop, Enter folds, and focus is
  // ringed on Show more.
  await show({ groups: phone([0], [30, 12, 12]), box: { padding: "0 16px" } });
  await page.keyboard.press("Tab");
  if ((await read(page)).focus !== "Hide") await page.keyboard.press("Tab");
  assert.equal(
    (await read(page)).focus,
    "Hide",
    `${mode}: the group's first stop is Hide`,
  );
  // Down past a dozen members, then back up: each stop is clear of the header.
  const covered = () =>
    page.evaluate((HEADER) => {
      const active = document.activeElement;
      const header = active
        .closest(".kozmos-poi-result-group")
        ?.querySelector(HEADER);
      if (!header || header.contains(active)) return 0;
      return Math.max(
        0,
        header.getBoundingClientRect().bottom -
          active.getBoundingClientRect().top,
      );
    }, HEADER);
  for (const [key, times] of [
    ["Tab", 14],
    ["Shift+Tab", 12],
  ])
    for (let step = 1; step <= times; step++) {
      await page.keyboard.press(key);
      await settleLayout(page);
      assert.equal(
        await covered(),
        0,
        `${mode}: ${key} ${step}: focus is under the header`,
      );
    }
  // To a browser, a control under the header is in view: back up onto one
  // left there, whole or in part, and back onto the group's own last Hide.
  for (const [from, to] of [
    ["the member after it", '[data-poi-id="pod-10"] button'],
    ["the next group", ".kozmos-poi-result-group > ul ~ button"],
  ])
    for (let under = 0; under <= 48; under += 8) {
      const target = page.locator(to).first();
      await page.evaluate((to) => {
        const stops = [...document.querySelectorAll("button")];
        stops[stops.indexOf(document.querySelector(to)) + 1].focus({
          preventScroll: true,
        });
      }, to);
      await target.evaluate((node, under) => {
        const box = document.querySelector("[data-testid=scroller]");
        box.scrollTop +=
          node.getBoundingClientRect().top -
          box.getBoundingClientRect().top -
          under;
      }, under);
      await settleLayout(page);
      await page.keyboard.press("Shift+Tab");
      await settleLayout(page);
      assert.ok(
        await target.evaluate((node) => node === document.activeElement),
        `${mode}: Shift+Tab from ${from} reached another control`,
      );
      assert.equal(
        await covered(),
        0,
        `${mode}: from ${from}, ${under} below the top: focus is under the header`,
      );
    }
  await hide(page, "Phone Pod").focus();
  await page.keyboard.press("Enter");
  await settleLayout(page);
  {
    const now = await read(page);
    assert.equal(now.focus, "Show 29 more");
    assert.equal(now.ringed, true, `${mode}: a key's focus is ringed`);
  }
  passed.push(
    `${mode}: Hide first, no stop under the header, ring after a key`,
  );

  // A selected result comes in clear of the header, from above and below.
  await show({
    groups: phone([0], [40, 12, 12]),
    box: { padding: "8px 16px" },
  });
  for (const id of ["pod-25", "pod-6", "pod-39", "pod-0"]) {
    await page.evaluate((id) => window.select(id), id);
    await settleLayout(page);
    await page.waitForTimeout(50);
    const at = await page.evaluate(
      ({ id, HEADER }) => {
        const card = document.querySelector(`[data-poi-id="${id}"]`);
        return {
          top: card.getBoundingClientRect().top,
          bottom: card.getBoundingClientRect().bottom,
          header: document.querySelector(HEADER).getBoundingClientRect().bottom,
          foot: document
            .querySelector("[data-testid=scroller]")
            .getBoundingClientRect().bottom,
        };
      },
      { id, HEADER },
    );
    assert.ok(
      at.top >= at.header - 0.5 && at.bottom <= at.foot,
      `${mode}: ${id} came in at ${at.top} to ${at.bottom}, under the header's ${at.header} or past ${at.foot}`,
    );
  }
  passed.push(`${mode}: a selected result comes in under no header`);

  // Hide is 44 by 44 or more, and long words never widen the list: a long
  // name on two lines at most, 200% text at 320, both directions.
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
      hideLabel: size === 32 ? "Weniger" : undefined,
      groups: [
        {
          id: "long",
          name: "Northfield Artisan Bakery & Coffee Roastery, Donaudampfschifffahrtsgesellschaft and Companions of the Terminal",
          count: 12,
          open: true,
          resultCountLabel: "12 Ergebnisse",
        },
        { id: "pod", name: "Phone Pod", count: 12, open: true },
      ],
      box: { padding: "0 16px" },
    });
    const drawn = await page.evaluate((HEADER) => {
      const scroller = document.querySelector("[data-testid=scroller]");
      return {
        overflow: scroller.scrollWidth - scroller.clientWidth,
        headers: [...document.querySelectorAll(HEADER)].map((header) => {
          const [title, control] = header.children;
          const [name, count] = title.children;
          const box = control.getBoundingClientRect();
          const line = parseFloat(getComputedStyle(name).lineHeight);
          return {
            width: box.width,
            height: box.height,
            lines: Math.round(name.getBoundingClientRect().height / line),
            named: name.getBoundingClientRect().width,
            over: header.scrollWidth - header.clientWidth,
            crossed: ["left", "top"].every((from, axis) => {
              const to = ["right", "bottom"][axis];
              const [a, b] = [count, control].map((node) =>
                node.getBoundingClientRect(),
              );
              return Math.min(a[to], b[to]) > Math.max(a[from], b[from]);
            }),
            tall: header.getBoundingClientRect().height,
          };
        }),
      };
    }, HEADER);
    const where = `${mode}: ${dir}, ${size}px text at ${width}`;
    if (process.env.RESULT_GROUPS_SCREENSHOTS)
      await page.screenshot({
        path: `${process.env.RESULT_GROUPS_SCREENSHOTS}/${mode}-${dir}-${size}.png`,
      });
    assert.ok(drawn.overflow <= 0, `${where}: the list scrolls sideways`);
    for (const header of drawn.headers) {
      assert.ok(
        header.width >= 44 && header.height >= 44,
        `${where}: Hide is ${header.width} by ${header.height}`,
      );
      assert.ok(header.lines <= 2, `${where}: ${header.lines} lines of name`);
      assert.ok(header.named >= size, `${where}: the name is squeezed out`);
      assert.ok(header.over <= 0, `${where}: the header overflows`);
      assert.equal(header.crossed, false, `${where}: the count meets Hide`);
    }
    if (size === 16)
      assert.deepEqual(
        drawn.headers.map(({ tall }) => Math.round(tall)),
        [49, 49],
        `${where}: two lines take no more room than one`,
      );
  }
  passed.push(`${mode}: 44 by 44, long names, 200% text and right to left`);
  await close();
}

{
  // In AdaptiveMapShell's sheet: below its largest detent it hides its
  // overflow, and only script scrolls it; and in the page's own flow.
  const { page, show, close } = await open({});
  for (const within of ["sheet", "page"]) {
    await show({ within, groups: phone([0], [40, 12, 12]) });
    await page.waitForTimeout(200);
    await page.evaluate(() => window.select("pod-20"));
    await settleLayout(page);
    await page.waitForTimeout(100);
    const stuck = await read(page);
    near(
      stuck.groups[0].header.top,
      stuck.padding,
      `${within}: the header is stuck`,
    );
    assert.ok(stuck.scrolled > 1000, `${within}: it scrolled`);
    await hide(page, "Phone Pod").click();
    await settleLayout(page);
    const now = await read(page);
    assert.equal(now.focus, "Show 39 more", within);
    assert.ok(
      now.groups[0].top >= now.padding - 1.5 &&
        now.groups[0].bottom <= now.height,
      `${within}: the group is back in view (${JSON.stringify(now.groups[0])})`,
    );
    if (within === "sheet") assert.equal(now.page, 0, "the page moved");
  }
  passed.push("the shell's sheet and the page stick it and come back to it");
  await close();
}

{
  // With motion, it glides back; reduced, it was there within a frame above.
  const { page, show, close } = await open({ reducedMotion: "no-preference" });
  await show({
    groups: phone([0, 1, 2], [20, 20, 40]),
    box: { padding: "0 16px" },
  });
  await scrollTo(page, (await read(page)).groups[1].top + 900);
  await hide(page, "Phone Room").click();
  await page.waitForFunction(() => {
    const group = document.querySelectorAll(".kozmos-poi-result-group")[1];
    const box = document.querySelector("[data-testid=scroller]");
    return (
      Math.abs(
        group.getBoundingClientRect().top -
          box.getBoundingClientRect().top -
          12,
      ) < 1.5
    );
  });
  assert.equal((await read(page)).focus, "Show 19 more");
  passed.push("with motion it comes back too");
  await close();
}

for (const pointer of ["mouse", "touch"]) {
  // The quiet hover, under a fine pointer alone.
  const { page, show, close } = await open({}, { pointer });
  for (const theme of ["light", "dark"]) {
    await show({ theme, groups: phone([0], [6, 2, 2]), box: {} });
    const button = hide(page, "Phone Pod");
    const paint = () =>
      button.evaluate((node) => {
        const style = getComputedStyle(node);
        return [style.backgroundColor, style.color];
      });
    await page.mouse.move(0, 755);
    await page.waitForTimeout(250);
    const rest = await paint();
    assert.equal(rest[0], "rgba(0, 0, 0, 0)", `${theme}: clear at rest`);
    const box = await button.boundingBox();
    await page.mouse.move(box.x + 20, box.y + 20);
    await page.waitForTimeout(250);
    assert.deepEqual(
      await paint(),
      pointer === "touch"
        ? rest
        : theme === "light"
          ? ["rgb(227, 228, 232)", "rgb(0, 0, 0)"]
          : ["rgb(46, 49, 56)", "rgb(255, 255, 255)"],
      `${theme}, ${pointer}: Hide under the pointer`,
    );
  }
  passed.push(
    `${pointer}: the quiet hover ${pointer === "mouse" ? "in both themes" : "stays off"}`,
  );
  await close();
}

for (const line of passed) console.log(`PASS result groups, ${line}`);
