import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import {
  AssistantBarFixture,
  MapSheetFixture,
  PhonePopoverFixture,
  PhoneSelectFixture,
  SmallButtonsFixture,
  TapTargetsFixture,
} from "./TapTargets.fixture";

// A phone: the iPhone 15's screen, touch and a mobile viewport, in each
// engine the project runs (WebKit is the iPhone's). Firefox takes touch, and
// with it a coarse pointer, but no mobile viewport.
test.use({
  viewport: { width: 393, height: 659 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: async ({ browserName }, use) => use(browserName !== "firefox"),
});

test("each fixture lays out within the phone's width", async ({
  mount,
  page,
}) => {
  // A page wider than the phone lets a mobile viewport's visual viewport
  // scroll apart from its layout viewport, and a press measured in the page
  // then lands as far off (14 px, while the Calendar's block made the page
  // 401 wide). pressAt checks where each press lands, too.
  for (const [name, fixture] of [
    ["TapTargets", <TapTargetsFixture key="touch" />],
    [
      "TapTargets, compact",
      <TapTargetsFixture key="compact" density="compact" />,
    ],
    ["SmallButtons", <SmallButtonsFixture key="small" />],
    ["PhoneSelect", <PhoneSelectFixture key="select" />],
    ["PhonePopover", <PhonePopoverFixture key="popover" />],
    ["AssistantBar", <AssistantBarFixture key="assistant" />],
  ] as const) {
    const mounted = await mount(fixture);
    const width = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      phone: document.documentElement.clientWidth,
    }));
    expect(width.page, name).toBeLessThanOrEqual(width.phone);
    await mounted.unmount();
  }
});

/**
 * Where a press lands on each control. Its target is the largest box that
 * takes a press: its own border box (in which what it holds, a field's
 * swatch or button, can take some presses), or its positioned ::before or
 * ::after or, for a control its label presses, its labels' boxes or
 * theirs, each read from layout and counted when a press at its middle and
 * 1 px inside the middle of each edge hits the control, or a label that
 * presses it.
 *
 * `hit` is the reach in 1 px steps from the control's middle, as the Vue
 * phone suite reads it (scripts/vue/in-page.mjs, hitArea), kept for what a
 * press through the middle meets. It reads a box only to within a pixel:
 * its steps fall where the middle's fraction puts them, and Chromium and
 * WebKit hit-test a 1 px square at a point, so they reach 1 px past a box's
 * start, while Firefox hit-tests the point and can drop up to half a pixel
 * at an edge on a half pixel. Firefox read Notice's 44 close as 43 by it.
 */
function readTargets() {
  const CONTROLS =
    "a[href], button, input:not([type=hidden]), select, [role=checkbox], [role=radio], [role=switch], [role=slider], [role=tab], [role=gridcell][tabindex]";
  const hits = (control: Element, x: number, y: number) => {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const at = document.elementFromPoint(x, y);
    if (!at) return false;
    if (control.contains(at)) return true;
    return (
      (at.closest("label") as HTMLLabelElement | null)?.control === control
    );
  };
  const px = (value: string) => parseFloat(value) || 0;
  // The boxes an element and its absolutely positioned ::before and ::after
  // take presses in, the latter by their used offsets in their containing
  // block (the element itself or its nearest positioned ancestor), moved by
  // their translation. One turned or scaled is left out.
  const boxesOf = (element: Element) => {
    const boxes: DOMRect[] = [element.getBoundingClientRect()];
    for (const which of ["::before", "::after"]) {
      const style = getComputedStyle(element, which);
      if (
        style.content === "none" ||
        style.content === "normal" ||
        style.display === "none" ||
        style.position !== "absolute" ||
        style.pointerEvents === "none"
      )
        continue;
      const move = new DOMMatrix(
        style.transform === "none" ? undefined : style.transform,
      );
      if (
        !move.is2D ||
        move.a !== 1 ||
        move.b !== 0 ||
        move.c !== 0 ||
        move.d !== 1
      )
        continue;
      let block: Element | null = element;
      while (block && getComputedStyle(block).position === "static")
        block = block.parentElement;
      if (!block) continue;
      const outer = block.getBoundingClientRect();
      const edge = getComputedStyle(block);
      const content = style.boxSizing === "content-box";
      const width =
        px(style.width) +
        (content
          ? px(style.paddingLeft) +
            px(style.paddingRight) +
            px(style.borderLeftWidth) +
            px(style.borderRightWidth)
          : 0);
      const height =
        px(style.height) +
        (content
          ? px(style.paddingTop) +
            px(style.paddingBottom) +
            px(style.borderTopWidth) +
            px(style.borderBottomWidth)
          : 0);
      boxes.push(
        new DOMRect(
          outer.left + px(edge.borderLeftWidth) + px(style.left) + move.e,
          outer.top + px(edge.borderTopWidth) + px(style.top) + move.f,
          width,
          height,
        ),
      );
    }
    return boxes;
  };
  const pressable = (control: Element, box: DOMRect) => {
    const x = box.left + box.width / 2;
    const y = box.top + box.height / 2;
    return [
      [x, y],
      [x, box.top + 1],
      [x, box.bottom - 1],
      [box.left + 1, y],
      [box.right - 1, y],
    ].every(([px, py]) => hits(control, px!, py!));
  };
  return [...document.querySelectorAll(CONTROLS)]
    .filter(
      (control) =>
        !control.closest("[aria-hidden=true]") &&
        getComputedStyle(control).pointerEvents !== "none" &&
        control.getBoundingClientRect().width > 1,
    )
    .map((control) => {
      // Measured in view: a point off the screen hits nothing.
      control.scrollIntoView({ block: "center", inline: "center" });
      const box = control.getBoundingClientRect();
      const x = box.left + box.width / 2;
      const y = box.top + box.height / 2;
      const reach = (dx: number, dy: number) => {
        let step = 0;
        while (
          step < 200 &&
          hits(control, x + dx * (step + 1), y + dy * (step + 1))
        )
          step++;
        return step;
      };
      const hit = hits(control, x, y)
        ? {
            width: reach(-1, 0) + reach(1, 0) + 1,
            height: reach(0, -1) + reach(0, 1) + 1,
          }
        : { width: 0, height: 0 };
      const labels = [...((control as HTMLInputElement).labels ?? [])];
      const target = [control, ...labels]
        .flatMap(boxesOf)
        .filter(
          (candidate, index) => index === 0 || pressable(control, candidate),
        )
        .reduce((best, candidate) =>
          Math.min(candidate.width, candidate.height) >
          Math.min(best.width, best.height)
            ? candidate
            : best,
        );
      const side = Math.min(target.width, target.height);
      const name =
        control.getAttribute("aria-label") ??
        control.textContent?.trim() ??
        control.tagName;
      return {
        name: `${control.tagName.toLowerCase()}[${control.getAttribute("role") ?? ""}] ${name}`.slice(
          0,
          60,
        ),
        side,
        target: [
          Math.round(target.width * 100) / 100,
          Math.round(target.height * 100) / 100,
        ],
        hit: [hit.width, hit.height],
        tagRemove: control.matches(".kozmos-tag-remove"),
        drawn: [Math.round(box.width), Math.round(box.height)],
      };
    });
}

test("every control holds a 44 tap target on touch (GAP-313)", async ({
  mount,
  page,
}) => {
  await mount(<TapTargetsFixture />);
  await page.locator(".kozmos-field-reset").waitFor();
  const targets = await page.evaluate(readTargets);
  expect(targets.length).toBeGreaterThan(20);
  // Tag's remove is the one target ruled smaller (the next test holds it).
  const under = targets.filter(
    (target) => target.side < 43.5 && !target.tagRemove,
  );
  expect(under, JSON.stringify(under)).toEqual([]);
});

test("a small Button takes a press 44 wide on touch, drawn as it was, and leaves its neighbours theirs (GAP-536)", async ({
  mount,
  page,
}) => {
  await mount(<SmallButtonsFixture />);
  await page.getByRole("button", { name: "Edit reception" }).waitFor();
  const targets = await page.evaluate(readTargets);
  expect(targets.length).toBe(9);
  const under = targets.filter((target) => target.side < 43.5);
  expect(under, JSON.stringify(under)).toEqual([]);
  // Drawn by its padding and its words, narrower than its target.
  const narrow = targets.filter((target) => target.drawn[0]! < 44);
  expect(narrow.map((target) => target.name)).toEqual(
    expect.arrayContaining([
      "button[] Edit",
      "button[] More",
      "button[] Go",
      "button[] No",
      "button[] Up",
      "button[] Edit reception",
    ]),
  );
  // Outlined, its line inside its padding (GAP-626).
  expect(targets[0]!.drawn).toEqual([40, 44]);
  // Each takes a press all over its own box, whatever stands beside it, to
  // within the pixel a press is read by (readTargets).
  const taken = await page.evaluate(() =>
    [...document.querySelectorAll("button")].flatMap((button) => {
      const box = button.getBoundingClientRect();
      const y = box.top + box.height / 2;
      return [box.left + 1.5, box.right - 1.5]
        .filter((x) => !button.contains(document.elementFromPoint(x, y)))
        .map((x) => `${button.textContent || button.ariaLabel} at ${x}`);
    }),
  );
  expect(taken).toEqual([]);
  // And no scroller has more to scroll for a target at its end.
  const scrolls = await page.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll("body *")]
      .filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowX))
      .map((box) => box.scrollWidth - box.clientWidth),
  );
  expect(scrolls.length).toBeGreaterThan(0);
  expect(scrolls.filter((past) => past > 0)).toEqual([]);
});

test("under the compact mark a small Button's target is its own box (GAP-536)", async ({
  mount,
  page,
}) => {
  await mount(<SmallButtonsFixture density="compact" />);
  const targets = await page.evaluate(readTargets);
  for (const target of targets)
    expect(target.target.map(Math.round), target.name).toEqual(target.drawn);
});

test("Tag's remove is 44 wide and the Tag's own 24 tall on touch (GAP-313)", async ({
  mount,
  page,
}) => {
  // The owner's ruling of 1 Dec: a 44 square would reach 10 above and below
  // the 24-tall Tag (decision 239), and a flush row of removable Tags in a scroller would
  // scroll by it (#277's defect, check-direction-rules.mjs).
  await mount(<TapTargetsFixture />);
  await page.locator(".kozmos-field-reset").waitFor();
  const targets = await page.evaluate(readTargets);
  const tag = targets.filter((target) => target.tagRemove);
  expect(tag.length).toBe(1);
  const [width, height] = tag[0]!.target;
  expect(width, JSON.stringify(tag)).toBeGreaterThanOrEqual(43.5);
  expect(width, JSON.stringify(tag)).toBeLessThanOrEqual(44.5);
  expect(height, JSON.stringify(tag)).toBeGreaterThanOrEqual(23.5);
  expect(height, JSON.stringify(tag)).toBeLessThanOrEqual(24.5);
});

test("Notice's close is 44 square and leaves More its own (decision 243)", async ({
  mount,
  page,
}) => {
  await mount(<TapTargetsFixture />);
  await page.locator(".kozmos-notice-dismiss").waitFor();
  const targets = await page.evaluate(readTargets);
  const close = targets.filter((target) =>
    target.name.endsWith(" Dismiss notice"),
  );
  const more = targets.filter((target) => target.name.endsWith(" More"));
  expect(close.length, JSON.stringify(targets)).toBe(1);
  expect(more.length, JSON.stringify(targets)).toBe(1);
  const [width, height] = close[0]!.target;
  expect(width, JSON.stringify(close)).toBeGreaterThanOrEqual(43.5);
  expect(width, JSON.stringify(close)).toBeLessThanOrEqual(44.5);
  expect(height, JSON.stringify(close)).toBeGreaterThanOrEqual(43.5);
  expect(height, JSON.stringify(close)).toBeLessThanOrEqual(44.5);
  // More's press still reaches its own end: the close's target stops short.
  expect(more[0]!.hit[0], JSON.stringify(more)).toBeGreaterThanOrEqual(
    more[0]!.drawn[0]! - 1,
  );
  // Drawn 20 round its 16 x, in the notice's own (the tone's) colour.
  const look = await page.evaluate(() => {
    const button = document.querySelector(".kozmos-notice-dismiss")!;
    const notice = button.closest("[data-tone]")!;
    const box = button.getBoundingClientRect();
    return {
      drawn: [Math.round(box.width), Math.round(box.height)],
      colour: getComputedStyle(button.querySelector("svg")!).color,
      tone: getComputedStyle(notice).color,
    };
  });
  expect(look.drawn).toEqual([20, 20]);
  expect(look.colour).toBe(look.tone);
  // Where SwiftUI, Compose and Figma put the x: 16 from what is drawn before
  // it (More's chevron here; More's box reaches 4 past it) and flush with
  // the row's end, its 20 box reaching 2 past it.
  const place = await page.evaluate(() => {
    const button = document.querySelector(".kozmos-notice-dismiss")!;
    const row = button.parentElement!;
    const x = button.querySelector("svg")!.getBoundingClientRect();
    const before = button
      .previousElementSibling!.querySelector("svg")!
      .getBoundingClientRect();
    const end = row.getBoundingClientRect();
    return {
      fromBefore: Math.round((x.left - before.right) * 10) / 10,
      fromEnd: Math.round((end.right - x.right) * 10) / 10,
    };
  });
  expect(place).toEqual({ fromBefore: 16, fromEnd: 0 });
});

test("the targets leave each control drawn its own size (GAP-313)", async ({
  mount,
  page,
}) => {
  await mount(<TapTargetsFixture />);
  await page.locator(".kozmos-field-reset").waitFor();
  const drawn = await page.evaluate(() => {
    const size = (selector: string) => {
      const box = document.querySelector(selector)!.getBoundingClientRect();
      return [Math.round(box.width), Math.round(box.height)];
    };
    // A range draws in its content box.
    const content = (selector: string) => {
      const element = document.querySelector(selector)!;
      const style = getComputedStyle(element);
      return Math.round(
        element.getBoundingClientRect().height -
          parseFloat(style.paddingTop) -
          parseFloat(style.paddingBottom),
      );
    };
    return {
      checkbox: size("[role=checkbox]"),
      radio: size("[role=radio]"),
      switch: size("[role=switch]"),
      thumb: size("[role=slider]"),
      tag: size(".kozmos-tag-remove"),
      chipRemove: size(".kozmos-chip-remove"),
      fieldReset: size(".kozmos-field-reset")[1],
      toggle: size(".kozmos-toggle-button")[1],
      search: size("[role=search]")[1],
      colorSwatch: size(".kozmos-color-picker-swatch"),
      colorToggle: size(".kozmos-color-picker-toggle"),
      colorSlider: size(".kozmos-color-picker .kozmos-slider")[1],
      colorField: size(
        '.kozmos-color-picker-control[aria-label="Opacity value"]',
      )[1],
      colorFormat: size('[aria-label="Color format"]'),
      colorPalette: size('[aria-label="Color palette"]')[1],
      colorPreset: size(".kozmos-color-picker-presets > button")[1],
    };
  });
  expect(drawn).toEqual({
    checkbox: [20, 20],
    radio: [20, 20],
    switch: [44, 24],
    thumb: [20, 20],
    tag: [16, 16],
    chipRemove: [24, 24],
    fieldReset: 20,
    toggle: 44,
    search: 44,
    colorSwatch: [24, 24],
    colorToggle: [36, 36],
    colorSlider: 20,
    colorField: 36,
    colorFormat: [72, 36],
    colorPalette: 36,
    colorPreset: 32,
  });
});

/**
 * Each of an open ColorPicker's controls and its target: the box its ::after
 * draws (on the control, or on the label that holds a text, number or colour
 * <input>), a slider's ::before all along it, else its own.
 */
function colorPickerTargets() {
  const picker = document
    .querySelector('[aria-label="Hide color picker"]')!
    .closest(".kozmos-field")!;
  return [
    ...picker.querySelectorAll(
      "input:not(.kozmos-color-picker-input), button, .kozmos-slider",
    ),
  ].map((control) => {
    const slider = control.matches(".kozmos-slider");
    const host = control.closest("label") ?? control;
    const box = host.getBoundingClientRect();
    const target = getComputedStyle(host, slider ? "::before" : "::after");
    const drawn = target.content !== "none" && target.position === "absolute";
    const rect = drawn
      ? {
          // From inside the host's own edge.
          left: box.left + host.clientLeft + parseFloat(target.left),
          top: box.top + host.clientTop + parseFloat(target.top),
          width: parseFloat(target.width),
          height: parseFloat(target.height),
        }
      : { left: box.left, top: box.top, width: box.width, height: box.height };
    const named = slider ? control.querySelector("[role=slider]")! : control;
    return { name: named.getAttribute("aria-label")!, ...rect };
  });
}

test("ColorPicker's targets are 44 and meet without crossing (GAP-523)", async ({
  mount,
  page,
}) => {
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  const targets = await page.evaluate(colorPickerTargets);
  // The swatch, the open button, the area, both sliders, the format, the
  // values, the palette and the presets.
  expect(targets.map((target) => target.name)).toEqual(
    expect.arrayContaining([
      "Accent color",
      "Hide color picker",
      "Hue",
      "Opacity",
      "Color format",
      "Opacity value",
      "Color palette",
      "Use #135BEC",
    ]),
  );
  const small = targets.filter(
    (target) => Math.min(target.width, target.height) < 43.5,
  );
  expect(small, JSON.stringify(small)).toEqual([]);
  const crossing = targets.flatMap((a, i) =>
    targets.slice(i + 1).flatMap((b) => {
      const across =
        Math.min(a.left + a.width, b.left + b.width) - Math.max(a.left, b.left);
      const down =
        Math.min(a.top + a.height, b.top + b.height) - Math.max(a.top, b.top);
      return across > 0.5 && down > 0.5
        ? [`${a.name} × ${b.name}: ${across.toFixed(1)} × ${down.toFixed(1)}`]
        : [];
    }),
  );
  expect(crossing).toEqual([]);
});

/**
 * A point a finger presses inside a control's 44 target, `by` px outside the
 * box the control is drawn in (above it, or below it with a negative `by`;
 * `across` of its width), through the box's middle row (`"middle"`) or 1 px
 * inside its top (`"edge"`), in view. With what the point hits: the control (or what is in it), or a label
 * that presses it.
 */
async function beside(
  control: Locator,
  by: number | "middle" | "edge",
  across: number,
) {
  return control.evaluate(
    async (element, [by, across]) => {
      element.scrollIntoView({ block: "center", inline: "nearest" });
      // Firefox settles a scroll on a pixel of the screen as it draws it, up
      // to 1 px from where it said it was: 3 over a box was then 4 over.
      for (let frame = 0; frame < 2; frame += 1)
        await new Promise(requestAnimationFrame);
      const box = element.getBoundingClientRect();
      const x = box.left + box.width * across;
      const y =
        by === "middle"
          ? (box.top + box.bottom) / 2
          : by === "edge"
            ? box.top + 1
            : by >= 0
              ? box.top - by
              : box.bottom - by;
      const at = document.elementFromPoint(x, y);
      const label = at?.closest("label") as HTMLLabelElement | null;
      const hits = !!at && (element.contains(at) || label?.control === element);
      return { x, y, hits, at: at?.tagName.toLowerCase() ?? null };
    },
    [by, across] as const,
  );
}

/**
 * A finger's press at a point the page measured, in its own (layout)
 * coordinates. Playwright's touchscreen and Chromium's touch input take the
 * visual viewport's, which a mobile viewport can scroll apart from the
 * layout viewport's, so the point is sent where the page draws it. Chromium's
 * press is a finger's, 24 across (radius 12), so its touch adjustment
 * chooses the target as an Android phone's does; WebKit and Firefox take
 * Playwright's tap. The press must land where it was measured: its
 * pointerdown within 1 px of the point, or the test fails here.
 */
async function pressAt(
  page: Page,
  browserName: string,
  point: { x: number; y: number },
) {
  const sent = await page.evaluate(({ x, y }) => {
    const heard = window as unknown as {
      kozmosPress?: { x: number; y: number; target: string } | null;
      kozmosPressHeard?: boolean;
    };
    heard.kozmosPress = null;
    if (!heard.kozmosPressHeard) {
      heard.kozmosPressHeard = true;
      document.addEventListener(
        "pointerdown",
        (event) => {
          const target = event.target as Element;
          heard.kozmosPress = {
            x: event.clientX,
            y: event.clientY,
            target: target.getAttribute("aria-label") ?? target.tagName,
          };
        },
        { capture: true },
      );
    }
    const view = window.visualViewport!;
    return { x: x - view.offsetLeft, y: y - view.offsetTop };
  }, point);
  if (browserName === "chromium") {
    const cdp = await page.context().newCDPSession(page);
    try {
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ ...sent, radiusX: 12, radiusY: 12, force: 1, id: 1 }],
      });
      await cdp.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
    } finally {
      await cdp.detach();
    }
  } else await page.touchscreen.tap(sent.x, sent.y);
  const landed = () =>
    page.evaluate(
      () =>
        (
          window as unknown as {
            kozmosPress: { x: number; y: number; target: string } | null;
          }
        ).kozmosPress,
    );
  await expect.poll(landed, { timeout: 2000 }).not.toBeNull();
  const at = (await landed())!;
  expect(
    Math.abs(at.x - point.x) <= 1 && Math.abs(at.y - point.y) <= 1,
    `the press measured at ${point.x.toFixed(2)}, ${point.y.toFixed(2)} landed at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}`,
  ).toBe(true);
  return at.target;
}

/** A press on a control there, and what it did, as each kind shows it. */
async function pressed(
  page: Page,
  browserName: string,
  control: Locator,
  by: number | "middle" | "edge",
  across = 0.5,
) {
  const point = await beside(control, by, across);
  const target = await pressAt(page, browserName, point);
  await page.waitForTimeout(250);
  const after = await control.evaluate((element) => ({
    expanded: element.getAttribute("aria-expanded"),
    pressed: element.getAttribute("aria-pressed"),
    focused: document.activeElement === element,
  }));
  // A list a press opened closes before the next press.
  await page.keyboard.press("Escape").catch(() => {});
  await control.evaluate((element) => (element as HTMLElement).blur());
  await page.waitForTimeout(100);
  return { point, after, target };
}

test("a press inside a ColorPicker control's target, outside its box, presses it (GAP-523)", async ({
  mount,
  page,
  browserName,
}) => {
  // A target is a press on the control, not a place to focus it: a button
  // acts and the swatch takes the click that opens the platform's colour
  // dialog. In every engine the point pressed must hit the control or a
  // label that presses it, and every engine decides what the press did:
  // Chromium's press is a finger's, so its touch adjustment chooses the
  // target as an Android phone's does (pressAt). The text and number fields
  // are the last test's; the lists and the sliders the next one's.
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  // The swatch's click, which a label forwards, is kept from opening the
  // platform's dialog.
  await page.evaluate(() => {
    const clicks: string[] = [];
    (window as unknown as { swatchClicks: string[] }).swatchClicks = clicks;
    for (const swatch of document.querySelectorAll(
      ".kozmos-color-picker-swatch",
    ))
      swatch.addEventListener("click", (event) => {
        event.preventDefault();
        clicks.push(swatch.getAttribute("aria-label")!);
      });
  });
  const control = (name: string) =>
    page.locator(`.kozmos-field [aria-label="${name}"]`).first();
  const failed: string[] = [];
  const say = (
    name: string,
    point: { hits: boolean; at: string | null },
    did: boolean,
    what: unknown,
  ) => {
    if (!point.hits) failed.push(`${name}: the point hits ${point.at}`);
    if (!did) failed.push(`${name}: ${JSON.stringify(what)}`);
  };
  // A preset 5 over its 32 (its target reaches 6).
  {
    const { point, after } = await pressed(
      page,
      browserName,
      control("Use #8FB4FF"),
      5,
    );
    say("Use #8FB4FF (preset)", point, after.pressed === "true", after);
  }
  // Each swatch 9 over its 24 (its target reaches 10), the open one's and
  // the closed one's.
  for (const name of ["Accent color", "Brand color color"]) {
    const { point } = await pressed(page, browserName, control(name), 9);
    const clicks = await page.evaluate(
      () => (window as unknown as { swatchClicks: string[] }).swatchClicks,
    );
    say(`${name} (swatch)`, point, clicks.includes(name), clicks);
  }
  // The closed picker's open button 3 over its 36 (its target reaches 4),
  // found by its picker: a press that opens it renames it.
  {
    const { point, after } = await pressed(
      page,
      browserName,
      page
        .locator(".kozmos-field", {
          has: page.locator('[aria-label="Brand color color"]'),
        })
        .locator(".kozmos-color-picker-toggle"),
      3,
    );
    say("Show color picker (button)", point, after.expanded === "true", after);
  }
  expect(failed).toEqual([]);
});

test("a press anywhere in the 44 of a ColorPicker's slider moves it, and of its list opens it (GAP-525)", async ({
  mount,
  page,
  browserName,
}) => {
  // The panel's sliders and lists were the browser's own, and took a press
  // in the 20 and the 36 they were drawn in: the rest of their label's 44
  // only focused them (GAP-523). Kozmos's take it all. Under Opacity stands
  // the format's list, 16 away: Chrome gave it a finger's press from 4 under
  // the slider, and from 2 with a wider finger (GAP-606).
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  const failed: string[] = [];
  const at = (name: string) =>
    page.getByRole("slider", { name }).evaluate((thumb) => {
      const read = (what: string) => Number(thumb.getAttribute(what));
      return read("aria-valuenow") / read("aria-valuemax");
    });
  const track = (name: string) =>
    page.locator(".kozmos-color-picker .kozmos-slider", {
      has: page.getByRole("slider", { name }),
    });
  // Through its middle, then 17 over and 5 under its 20 (its target reaches
  // 18 and 6), each somewhere else along it.
  for (const name of ["Hue", "Opacity"])
    for (const [by, across] of [
      ["middle", 0.8],
      [17, 0.3],
      [-5, 0.6],
    ] as const) {
      const { point } = await pressed(
        page,
        browserName,
        track(name),
        by,
        across,
      );
      if (!point.hits)
        failed.push(`${name} at ${by}: the point hits ${point.at}`);
      const now = await at(name);
      if (Math.abs(now - across) > 0.05)
        failed.push(`${name} at ${by}: ${now}, not ${across}`);
    }
  // Through its middle, then 3 over and 3 under its 36 (its target reaches 4).
  for (const name of ["Color format", "Color palette"])
    for (const by of ["middle", 3, -3] as const) {
      const { point, after } = await pressed(
        page,
        browserName,
        page.locator(`.kozmos-color-picker [aria-label="${name}"]`),
        by,
      );
      if (!point.hits)
        failed.push(`${name} at ${by}: the point hits ${point.at}`);
      if (after.expanded !== "true")
        failed.push(`${name} at ${by}: its list stayed shut`);
      await expect(page.getByRole("listbox")).toHaveCount(0);
    }
  // A finger's drag, Chromium's own touch input: from the middle to 20%.
  if (browserName === "chromium")
    for (const name of ["Hue", "Opacity"]) {
      const start = await beside(track(name), "middle", 0.5);
      const end = await beside(track(name), "middle", 0.2);
      const view = await page.evaluate(() => ({
        x: visualViewport!.offsetLeft,
        y: visualViewport!.offsetTop,
      }));
      const touch = (x: number) => [
        {
          x: x - view.x,
          y: start.y - view.y,
          radiusX: 12,
          radiusY: 12,
          force: 1,
          id: 1,
        },
      ];
      const cdp = await page.context().newCDPSession(page);
      try {
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: touch(start.x),
        });
        for (let step = 1; step <= 10; step++) {
          await cdp.send("Input.dispatchTouchEvent", {
            type: "touchMove",
            touchPoints: touch(start.x + ((end.x - start.x) * step) / 10),
          });
          await page.waitForTimeout(16);
        }
        // Chromium drops a touch's end sent straight after its last move.
        await page.waitForTimeout(200);
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } finally {
        await cdp.detach();
      }
      await page.waitForTimeout(200);
      const moved = await at(name);
      if (Math.abs(moved - 0.2) > 0.05)
        failed.push(`${name}: a finger's drag to 0.2 left it at ${moved}`);
    }
  expect(failed).toEqual([]);
});

test("a press inside a ColorPicker field's target, outside its box, focuses it (GAP-523)", async ({
  mount,
  page,
  browserName,
}) => {
  // A text or number field's target is the ::after of the label that holds
  // it: a press there focuses the field, its activation. Each field in each
  // format, 3 over its 36 (its target reaches 4), and 1 inside its edge,
  // where Chrome gave a finger's press to the Opacity slider 16 above
  // (GAP-606).
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  const control = (name: string) =>
    page.locator(`.kozmos-field [aria-label="${name}"]`).first();
  const fields = [
    ["HSL", "Hue value"],
    ["HSL", "Saturation value"],
    ["HSL", "Lightness value"],
    ["HSL", "Opacity value"],
    ["RGB", "Red value"],
    ["RGB", "Green value"],
    ["RGB", "Blue value"],
    ["HEX", "Hex value"],
  ] as const;
  const failed: string[] = [];
  for (const [format, name] of fields) {
    const list = control("Color format");
    if ((await list.textContent()) !== format) {
      await list.press("Enter");
      await page.getByRole("option", { name: format }).press("Enter");
      await expect(page.getByRole("listbox")).toHaveCount(0);
    }
    await list.evaluate((element) => (element as HTMLElement).blur());
    for (const by of [3, "edge"] as const) {
      const { point, after, target } = await pressed(
        page,
        browserName,
        control(name),
        by,
      );
      if (!point.hits)
        failed.push(`${name} at ${by}: the point hits ${point.at}`);
      if (!after.focused)
        failed.push(`${name} (${format}) at ${by}: ${target} took it`);
    }
  }
  expect(failed).toEqual([]);
});

for (const density of ["touch", "compact"] as const)
  test(`the assistant's ${density} bar is as narrow as the column it is in`, async ({
    mount,
    page,
  }) => {
    // A field asks for twenty characters' width, and a grid's column is never
    // narrower than what is in it asks for: 65 more than it had, in Firefox.
    await mount(<AssistantBarFixture width={280} density={density} />);
    for (const name of ["At rest", "With a question", "With a control"]) {
      const bar = page.locator("form", {
        has: page.getByRole("textbox", { name }),
      });
      expect((await bar.boundingBox())!.width, name).toBe(232);
      expect(
        await bar.evaluate((form) => form.scrollWidth - form.clientWidth),
        name,
      ).toBe(0);
    }
  });

test("a tap above or below the words in the assistant's bar focuses its field (GAP-575)", async ({
  mount,
  page,
  browserName,
}) => {
  // The pill is 44 tall and the words' line 20: 3 inside the pill's top and
  // its bottom is the pill's padding, over the words' start, their middle
  // and their end. What the point hits is read first: Chromium's touch
  // adjustment gives a finger's near miss to the field, and its mouse not.
  await mount(<AssistantBarFixture />);
  const missed: string[] = [];
  for (const name of ["At rest", "With a question", "With a control"]) {
    const field = page.getByRole("textbox", { name });
    const pill = (await field.locator("xpath=..").boundingBox())!;
    expect(Math.round(pill.height), `${name}'s pill`).toBe(44);
    const words = (await field.boundingBox())!;
    if (words.height < 43.5)
      missed.push(`${name}: the field is ${words.height} tall`);
    for (const [where, y] of [
      ["above", pill.y + 3],
      ["below", pill.y + pill.height - 3],
    ] as const)
      for (const across of [0.02, 0.5, 0.98]) {
        const point = { x: words.x + words.width * across, y };
        const hits = await field.evaluate((element, { x, y }) => {
          const hit = document.elementFromPoint(x, y);
          return hit === element ? null : (hit?.outerHTML ?? "nothing");
        }, point);
        await pressAt(page, browserName, point);
        await page.waitForTimeout(50);
        const focused = await field.evaluate(
          (element) => element === document.activeElement,
        );
        if (hits || !focused)
          missed.push(
            `${name}, ${where} the words at ${across}: ${hits ? `hits ${hits.slice(0, 60)}` : "hits the field"}, ${focused ? "focused" : "not focused"}`,
          );
        await field.evaluate((element) => element.blur());
      }
  }
  expect(missed).toEqual([]);
});

test("a taller line grows the assistant's pill, its padding kept (GAP-575)", async ({
  mount,
  page,
}) => {
  // The field reaches over the pill's padding and its edges, 9 either side:
  // its own padding keeps them round words that outgrow the 44, as in large
  // text, and the words where they were.
  await mount(<AssistantBarFixture />);
  const field = page.getByRole("textbox", { name: "With a question" });
  await field.evaluate((element) => {
    element.style.setProperty("line-height", "48px", "important");
  });
  const pill = (await field.locator("xpath=..").boundingBox())!;
  expect(Math.round(pill.height)).toBe(48 + 18);
});

test("under the compact mark a control's target is its own box", async ({
  mount,
  page,
}) => {
  await mount(<TapTargetsFixture density="compact" />);
  await page.locator("[role=checkbox]").waitFor();
  const after = await page.evaluate(() => {
    const checkbox = document.querySelector("[role=checkbox]")!;
    const style = getComputedStyle(checkbox, "::after");
    return [style.width, style.height];
  });
  // Its padding box: the 20 box inside its 1px edge, no larger.
  expect(after).toEqual(["18px", "18px"]);
  // ColorPicker's (GAP-523): the swatch's label its own 24, the presets 8
  // apart, as compact draws them.
  const picker = await page.evaluate(() => {
    const swatch = getComputedStyle(
      document.querySelector(".kozmos-color-picker-swatch-label")!,
      "::after",
    );
    return {
      swatch: [swatch.width, swatch.height],
      presetGap: getComputedStyle(
        document.querySelector(".kozmos-color-picker-presets")!,
      ).rowGap,
    };
  });
  expect(picker).toEqual({ swatch: ["24px", "24px"], presetGap: "8px" });
});

test.describe("the map sheet's grip", () => {
  const sheetTop = (page: Page) =>
    page
      .locator(".kozmos-map-sheet")
      .evaluate((sheet) => sheet.getBoundingClientRect().top);
  const gripAndField = async (page: Page) => {
    const targets = await page.evaluate(readTargets);
    return ["Panel height", "Search places"].map(
      (name) => targets.find((target) => target.name.endsWith(name))!,
    );
  };

  test("holds a 44 tap target on touch, over the map and clear of the header's field", async ({
    mount,
    page,
  }) => {
    await mount(<MapSheetFixture />);
    const grip = page.getByRole("slider", { name: "Panel height" });
    await expect(grip).toHaveAttribute("aria-valuetext", "Half height");
    const [handle, field] = await gripAndField(page);
    // Drawn as it was: a row 16 tall, its target 44 around the grip.
    expect(handle!.drawn[1]).toBe(16);
    expect(handle!.target).toEqual([44, 44]);
    expect(field!.hit[1], "the field keeps its own").toBeGreaterThanOrEqual(43);
    // A finger on the map 20 above the sheet's edge is on the grip; one
    // beside it, 40 along, is on the map.
    const top = await sheetTop(page);
    await page.touchscreen.tap(393 / 2 + 40, top - 20);
    await expect(grip).toHaveAttribute("aria-valuetext", "Half height");
    await page.touchscreen.tap(393 / 2, top - 20);
    await expect(grip).toHaveAttribute("aria-valuetext", "Expanded");
  });

  test("gives way to a credit's link right above it", async ({
    mount,
    page,
  }) => {
    await mount(<MapSheetFixture credits />);
    const link = page.getByRole("link");
    await expect(link).toBeVisible();
    const over = await link.evaluate((credit) => {
      const box = credit.getBoundingClientRect();
      const sheet = document
        .querySelector(".kozmos-map-sheet")!
        .getBoundingClientRect();
      const y = box.bottom - 1;
      return {
        // The link is over the middle, and its foot within 24 of the sheet:
        // where the grip's target is.
        inReach:
          box.left < 393 / 2 && box.right > 393 / 2 && sheet.top - y < 24,
        hit: credit.contains(document.elementFromPoint(393 / 2, y)),
      };
    });
    expect(over).toEqual({ inReach: true, hit: true });
  });

  test("lets a status over the credits and the grip take its own press (decision 296)", async ({
    mount,
    page,
  }) => {
    await mount(<MapSheetFixture credits status />);
    const status = page.getByText("Route updated");
    await expect(status).toBeVisible();
    const over = await page
      .locator(".kozmos-map-status-pill")
      .evaluate((pill) => {
        const box = pill.getBoundingClientRect();
        const link = document
          .querySelector("[data-kozmos-attribution] a")!
          .getBoundingClientRect();
        const sheet = document
          .querySelector(".kozmos-map-sheet")!
          .getBoundingClientRect();
        const hit = (y: number) =>
          pill.contains(document.elementFromPoint(393 / 2, y));
        const foot = box.bottom - 2;
        return {
          // Its foot is where the grip's target is, and the link is under it.
          inReach: sheet.top - foot < 24,
          foot: hit(foot),
          linkCovered: link.top >= box.top && link.bottom <= box.bottom + 1,
          link: hit(link.top + link.height / 2),
        };
      });
    expect(over).toEqual({
      inReach: true,
      foot: true,
      linkCovered: true,
      link: true,
    });
  });

  test("is 44 under the compact mark too, as the SDK's parts keep touch's geometry (decision 89)", async ({
    mount,
    page,
  }) => {
    await mount(<MapSheetFixture density="compact" />);
    const grip = page.getByRole("slider", { name: "Panel height" });
    await expect(grip).toHaveAttribute("aria-valuetext", "Half height");
    const [handle] = await gripAndField(page);
    expect(handle!.target).toEqual([44, 44]);
  });
});

test("a Select's list fits the room a phone gives it (GAP-314)", async ({
  mount,
  page,
}) => {
  await mount(<PhoneSelectFixture />);
  await page.getByRole("combobox", { name: "Timezone" }).tap();
  const list = page.getByRole("listbox");
  await expect(list).toBeVisible();
  const panel = await page.evaluate(() => {
    const content = document.querySelector("[role=listbox]")!;
    const box = content.getBoundingClientRect();
    return { top: box.top, bottom: box.bottom, height: innerHeight };
  });
  expect(panel.top).toBeGreaterThanOrEqual(0);
  expect(panel.bottom).toBeLessThanOrEqual(panel.height);
  await page.getByRole("option", { name: "Zone 16" }).scrollIntoViewIfNeeded();
  await page.getByRole("option", { name: "Zone 16" }).tap();
  await expect(page.getByRole("combobox", { name: "Timezone" })).toHaveText(
    "Zone 16",
  );
});

test("a tap on empty space outside React's root closes a Popover (GAP-315)", async ({
  mount,
  page,
  browserName,
}) => {
  await mount(<PhonePopoverFixture />);
  await page.getByRole("button", { name: "Open popover" }).tap();
  const content = page.getByRole("dialog");
  await expect(content).toBeVisible();
  // Below everything React drew: the page's own empty space.
  const outside = await page.evaluate(() => {
    const root = document.getElementById("root")!.getBoundingClientRect();
    return { x: 200, y: Math.max(root.bottom + 40, 560) };
  });
  const target = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.tagName,
    outside,
  );
  expect(["BODY", "HTML"]).toContain(target);
  await pressAt(page, browserName, outside);
  await expect(content).toBeHidden();
});

// The owner's ruling (30 Nov): the spacing that changes the look (ChipGroup's
// rows 16 apart) is a real touch device's alone. A fine pointer at the touch
// density draws them as before, while the invisible targets stay. A Slider is
// as tall as its thumb under any pointer, so its label stands as a field's. Rating's stars are 44 under any pointer (decision 311).
test.describe("under a fine pointer at the touch density", () => {
  test.use({
    hasTouch: false,
    isMobile: false,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
  });

  test("the parts are spaced as before, and the targets stay (GAP-313)", async ({
    mount,
    page,
  }) => {
    await mount(<TapTargetsFixture />);
    await page.locator(".kozmos-field-reset").waitFor();
    const read = await page.evaluate(() => {
      const box = (selector: string) =>
        document.querySelector(selector)!.getBoundingClientRect();
      return {
        coarse: matchMedia("(pointer: coarse)").matches,
        star: Math.round(box(".kozmos-rating-option").width),
        slider: Math.round(box(".kozmos-slider").height),
        rowGap: getComputedStyle(document.querySelector(".kozmos-chip-group")!)
          .rowGap,
        checkboxTarget: getComputedStyle(
          document.querySelector("[role=checkbox]")!,
          "::after",
        ).height,
        // ColorPicker's presets keep their 8 (GAP-523), as Calendar's days
        // keep theirs: their targets, which need 12, are a touch device's.
        colorPresetGap: getComputedStyle(
          document.querySelector(".kozmos-color-picker-presets")!,
        ).rowGap,
      };
    });
    expect(read).toEqual({
      coarse: false,
      star: 44,
      slider: 20,
      rowGap: "8px",
      checkboxTarget: "44px",
      colorPresetGap: "8px",
    });
  });
});
