import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import React from "react";
import {
  AssistantBarFixture,
  ColorPickerPressFixture,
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
 * The controls a press on their label presses: a label's activation focuses
 * a text or number field, which is the field's own, and forwards its click
 * to a checkbox, a radio or a colour well. It does not open a <select>'s
 * list or move a range's value (GAP-523: Firefox and WebKit; Chromium's
 * touch adjustment only snaps a press near the control onto it), so a
 * label's box or a press on it is never theirs.
 */
const PRESSED_BY_ITS_LABEL = ":not(select, input[type=range])";

/**
 * The controls that take a press in less than 44 on touch, by name, and the
 * side they take it in (GAP-523): ColorPicker's <select>s open from their
 * own 36 alone and its ranges move from their own 20 alone; a press on the
 * rest of their label's 44 focuses them. Neither can take more and draw as
 * it did: a <select> draws the box it is, and padding round a range changes
 * how Firefox draws its thumb (GAP-523's row has the measures). Pinned, so
 * a change either way shows.
 */
const SHORT_OF_44: Record<string, number> = {
  "select[] Color format": 36,
  "select[] Color palette": 36,
  "input[] Hue": 20,
  "input[] Opacity": 20,
};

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
function readTargets(pressedByItsLabel: string) {
  const CONTROLS =
    "a[href], button, input:not([type=hidden]), select, [role=checkbox], [role=radio], [role=switch], [role=slider], [role=tab], [role=gridcell][tabindex]";
  const hits = (control: Element, x: number, y: number) => {
    if (x < 0 || y < 0 || x >= innerWidth || y >= innerHeight) return false;
    const at = document.elementFromPoint(x, y);
    if (!at) return false;
    if (control.contains(at)) return true;
    return (
      control.matches(pressedByItsLabel) &&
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
      const labels = control.matches(pressedByItsLabel)
        ? [...((control as HTMLInputElement).labels ?? [])]
        : [];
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
  const targets = await page.evaluate(readTargets, PRESSED_BY_ITS_LABEL);
  expect(targets.length).toBeGreaterThan(20);
  // Tag's remove is the one target ruled smaller (the next test holds it),
  // and ColorPicker's <select>s and ranges take a press in their own box.
  const under = targets.filter(
    (target) =>
      target.side < 43.5 && !target.tagRemove && !(target.name in SHORT_OF_44),
  );
  expect(under, JSON.stringify(under)).toEqual([]);
  const short = Object.fromEntries(
    targets
      .filter((target) => target.name in SHORT_OF_44)
      .map((target) => [target.name, Math.round(target.side)]),
  );
  expect(short).toEqual(SHORT_OF_44);
});

test("a small Button takes a press 44 wide on touch, drawn as it was, and leaves its neighbours theirs (GAP-536)", async ({
  mount,
  page,
}) => {
  await mount(<SmallButtonsFixture />);
  await page.getByRole("button", { name: "Edit reception" }).waitFor();
  const targets = await page.evaluate(readTargets, PRESSED_BY_ITS_LABEL);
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
  expect(targets[0]!.drawn).toEqual([42, 44]);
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
  const targets = await page.evaluate(readTargets, PRESSED_BY_ITS_LABEL);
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
  const targets = await page.evaluate(readTargets, PRESSED_BY_ITS_LABEL);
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
  const targets = await page.evaluate(readTargets, PRESSED_BY_ITS_LABEL);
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
      colorRange: content(".kozmos-color-picker-range"),
      colorField: size(
        '.kozmos-color-picker-control[aria-label="Opacity value"]',
      )[1],
      // A <select>'s 36, which its label holds.
      colorSelect: size('label:has(> select[aria-label="Color format"])')[1],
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
    colorRange: 20,
    colorField: 36,
    colorSelect: 36,
    colorPreset: 32,
  });
});

/**
 * Each of an open ColorPicker's controls and its target: the box its ::after
 * draws (on the control, or on the label that holds a text, number or colour
 * <input>), else its own: a <select>'s and a range's are their own box,
 * since a press on their label does not press them (PRESSED_BY_ITS_LABEL).
 */
function colorPickerTargets(pressedByItsLabel: string) {
  const picker = document
    .querySelector('[aria-label="Hide color picker"]')!
    .closest(".kozmos-field")!;
  return [
    ...picker.querySelectorAll(
      "input:not(.kozmos-color-picker-input), select, button",
    ),
  ].map((control) => {
    const host = control.matches(pressedByItsLabel)
      ? (control.closest("label") ?? control)
      : control;
    const box = host.getBoundingClientRect();
    const after = getComputedStyle(host, "::after");
    const drawn = after.content !== "none" && after.position === "absolute";
    const rect = drawn
      ? {
          left: box.left + parseFloat(after.left),
          top: box.top + parseFloat(after.top),
          width: parseFloat(after.width),
          height: parseFloat(after.height),
        }
      : { left: box.left, top: box.top, width: box.width, height: box.height };
    return { name: control.getAttribute("aria-label")!, ...rect };
  });
}

test("ColorPicker's targets are 44 and meet without crossing (GAP-523)", async ({
  mount,
  page,
}) => {
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  const targets = await page.evaluate(colorPickerTargets, PRESSED_BY_ITS_LABEL);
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
  // Each <select> and range takes a press in its own box (SHORT_OF_44).
  const short = Object.fromEntries(
    Object.entries(SHORT_OF_44).map(([name, side]) => [
      name.slice(name.indexOf("] ") + 2),
      side,
    ]),
  );
  const small = targets.filter(
    (target) =>
      Math.min(target.width, target.height) < 43.5 && !(target.name in short),
  );
  expect(small, JSON.stringify(small)).toEqual([]);
  expect(
    Object.fromEntries(
      targets
        .filter((target) => target.name in short)
        .map((target) => [
          target.name,
          Math.round(Math.min(target.width, target.height)),
        ]),
    ),
  ).toEqual(short);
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
 * `across` of its width), or through the box's middle row (`"middle"`), in
 * view: a range draws in its content box, a <select> in its label's box.
 * With what the point hits: the control (or what is in it), or a label that
 * presses it (PRESSED_BY_ITS_LABEL).
 */
async function beside(control: Locator, by: number | "middle", across: number) {
  return control.evaluate(
    (element, [by, across, pressedByItsLabel]) => {
      element.scrollIntoView({ block: "center", inline: "nearest" });
      const box = (
        element.matches("select") ? element.closest("label")! : element
      ).getBoundingClientRect();
      const style = getComputedStyle(element);
      const range = element.matches("input[type=range]");
      const top = range ? box.top + parseFloat(style.paddingTop) : box.top;
      const bottom = range
        ? box.bottom - parseFloat(style.paddingBottom)
        : box.bottom;
      const x = box.left + box.width * across;
      const y =
        by === "middle" ? (top + bottom) / 2 : by >= 0 ? top - by : bottom - by;
      const at = document.elementFromPoint(x, y);
      const label = at?.closest("label") as HTMLLabelElement | null;
      const hits =
        !!at &&
        (element.contains(at) ||
          (element.matches(pressedByItsLabel) && label?.control === element));
      return { x, y, hits, at: at?.tagName.toLowerCase() ?? null };
    },
    [by, across, PRESSED_BY_ITS_LABEL] as const,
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
  by: number | "middle",
  across = 0.5,
) {
  const before = await control.evaluate((element) => ({
    value: (element as HTMLInputElement).value,
  }));
  const point = await beside(control, by, across);
  const target = await pressAt(page, browserName, point);
  await page.waitForTimeout(250);
  const after = await control.evaluate((element) => {
    let open: boolean | null = null;
    try {
      open = element.matches(":open");
    } catch {
      // No :open in this engine (WebKit).
    }
    const input = element as HTMLInputElement;
    return {
      value: input.value,
      max: Number(input.max || 0),
      expanded: element.getAttribute("aria-expanded"),
      pressed: element.getAttribute("aria-pressed"),
      focused: document.activeElement === element,
      open,
    };
  });
  // A list a press opened closes before the next press: Firefox's list
  // stays open through Escape, and the next press would only close it.
  await page.keyboard.press("Escape").catch(() => {});
  await control.evaluate((element) => (element as HTMLElement).blur());
  await page.waitForTimeout(100);
  return { point, before, after, target };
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
  // are the next test's; the <select>s and sliders, which take a press in
  // their own box, the one after.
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

test("a press on a ColorPicker <select>'s or slider's own box presses it, and the rest of its label's target focuses it (GAP-523)", async ({
  mount,
  page,
  browserName,
}) => {
  // A press on a label only focuses a <select> or a range: its list does
  // not open and its value does not move. So each stands over its label's
  // target, and a press on its own box reaches it: the pointerdown's target
  // is the control in every engine, a <select>'s list opens (Chromium and
  // Firefox: WebKit has no :open, and its list is the platform's) and a
  // range moves to the press, by a finger's tap and, in Chromium, a
  // finger's drag. A press 3 over its box lands on its label's target and
  // focuses it, or presses it where Chromium's touch adjustment snaps the
  // press onto it; WebKit focuses no range or <select> a press reaches, as
  // at a5eb3da18.
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  const control = (name: string) =>
    page.locator(`.kozmos-field [aria-label="${name}"]`).first();
  const failed: string[] = [];
  for (const name of ["Hue", "Opacity"])
    for (const across of [0.8, 0.3]) {
      const { before, after, target } = await pressed(
        page,
        browserName,
        control(name),
        "middle",
        across,
      );
      const at = Number(after.value) / after.max;
      if (target !== name) failed.push(`${name}: the press reached ${target}`);
      if (after.value === before.value || Math.abs(at - across) > 0.1)
        failed.push(
          `${name} at ${across}: ${before.value} to ${after.value} of ${after.max}`,
        );
    }
  for (const name of ["Color format", "Color palette"]) {
    const { after, target } = await pressed(
      page,
      browserName,
      control(name),
      "middle",
    );
    if (target !== name) failed.push(`${name}: the press reached ${target}`);
    if (after.open === false) failed.push(`${name}: its list stayed shut`);
  }
  if (browserName === "webkit")
    test.info().annotations.push({
      type: "unproven",
      description:
        "webkit: a <select>'s list cannot be seen to open (no :open); its pointerdown reaches it",
    });
  // A finger's drag, Chromium's own touch input: from the middle to 20%.
  if (browserName === "chromium")
    for (const name of ["Hue", "Opacity"]) {
      const range = control(name);
      const start = await beside(range, "middle", 0.5);
      const end = await beside(range, "middle", 0.2);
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
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } finally {
        await cdp.detach();
      }
      await page.waitForTimeout(200);
      const moved = await range.evaluate((element) => {
        const input = element as HTMLInputElement;
        return Number(input.value) / Number(input.max);
      });
      if (Math.abs(moved - 0.2) > 0.1)
        failed.push(`${name}: a finger's drag to 0.2 left it at ${moved}`);
    }
  // 3 over each, on its label's target: it is focused, or pressed.
  for (const name of ["Hue", "Opacity", "Color format", "Color palette"]) {
    const { point, before, after } = await pressed(
      page,
      browserName,
      control(name),
      3,
    );
    if (point.at !== "label")
      failed.push(`${name}: the point hits ${point.at}`);
    if (
      browserName !== "webkit" &&
      !after.focused &&
      !after.open &&
      after.value === before.value
    )
      failed.push(`${name} 3 over: ${JSON.stringify(after)}`);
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
  // format, 3 over its 36 (its target reaches 4), where the control above
  // it (the Opacity slider, which reaches nothing below its 20, or the
  // format <select>'s target, 4 below its 36) reaches no further than 1 px
  // off.
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  const control = (name: string) =>
    page.locator(`.kozmos-field [aria-label="${name}"]`).first();
  const fields = [
    ["hsl", "Hue value"],
    ["hsl", "Saturation value"],
    ["hsl", "Lightness value"],
    ["hsl", "Opacity value"],
    ["rgb", "Red value"],
    ["rgb", "Green value"],
    ["rgb", "Blue value"],
    ["hex", "Hex value"],
  ] as const;
  const failed: string[] = [];
  for (const [format, name] of fields) {
    await control("Color format").selectOption(format);
    await control("Color format").evaluate((element) =>
      (element as HTMLElement).blur(),
    );
    const { point, after } = await pressed(page, browserName, control(name), 3);
    if (!point.hits) failed.push(`${name}: the point hits ${point.at}`);
    if (!after.focused)
      failed.push(
        `${name} (${format}): ${await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName)} took it`,
      );
  }
  // Chromium's finger 2 over each field gives it to the control above (the
  // press table holds that, as it was at a5eb3da18): its touch adjustment
  // judges a text field by the line its text is typed on, 17 of its 36.
  expect(failed).toEqual([]);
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
    const targets = await page.evaluate(readTargets, PRESSED_BY_ITS_LABEL);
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

/**
 * GAP-523's press table, a spot at a time. A spot is a point beside one of
 * TapTargets' two ColorPickers' controls (the closed one's swatch, text and
 * open button; every control of the open one, its value fields in each
 * format, its presets' first row and each other row's first and the last):
 * on one side of the box the control draws, `by` px out from its edge (a
 * negative `by` inside it), through its middle. What a press there did is
 * what each kind shows: a range moved by its own press (its mousedown, or a
 * finger's pointerdown on it), a <select>'s list open or its mousedown, a
 * swatch's or a button's click, a text or number field's focus.
 */
type PressSpot = {
  format: "hsl" | "rgb" | "hex";
  picker: "closed" | "open";
  name: string;
  side: "top" | "bottom" | "start" | "end";
  by: number;
};
const spotKey = (spot: PressSpot) =>
  `${spot.format} ${spot.picker} ${spot.name} | ${spot.side} ${spot.by}`;
const spotOf = (key: string): PressSpot => {
  const [control, place] = key.split(" | ") as [string, string];
  const [format, picker, ...name] = control.split(" ");
  const [side, by] = place.split(" ");
  return {
    format: format as PressSpot["format"],
    picker: picker as PressSpot["picker"],
    name: name.join(" "),
    side: side as PressSpot["side"],
    by: Number(by),
  };
};

/** Every spot, each side from 2 inside a control's box to 2 past its 44. */
async function pressSpots(page: Page) {
  const spots: PressSpot[] = [];
  for (const format of ["hsl", "rgb", "hex"] as const) {
    await remount(page, format);
    const controls = await page.evaluate((format) => {
      const out: { picker: string; name: string; w: number; h: number }[] = [];
      const pickers = [...document.querySelectorAll(".kozmos-field")];
      for (const [i, field] of pickers.entries()) {
        const picker = i === 0 ? "closed" : "open";
        const presets = [...field.querySelectorAll('[role="group"] > button')];
        const rows = [
          ...new Set(
            presets.map((p) => Math.round(p.getBoundingClientRect().top)),
          ),
        ];
        for (const el of field.querySelectorAll("input, select, button")) {
          const name =
            el.getAttribute("aria-label") ??
            (el.matches('input[type="text"]') ? "text" : el.tagName);
          if (el.closest('[role="group"]')) {
            const top = Math.round(el.getBoundingClientRect().top);
            const row = presets.filter(
              (p) => Math.round(p.getBoundingClientRect().top) === top,
            );
            if (
              !(
                top === rows[0] ||
                row[0] === el ||
                el === presets[presets.length - 1]
              )
            )
              continue;
          }
          // After hsl, only that format's fields and their neighbours.
          if (
            format !== "hsl" &&
            (picker === "closed" || !/value$|Color format|Opacity$/.test(name))
          )
            continue;
          const r = el.getBoundingClientRect();
          // The swatch's box is the one it drew at a5eb3da18 (pressSpot).
          const [w, h] = el.matches("input[type=color]")
            ? [32, 32]
            : [r.width, r.height];
          out.push({ picker, name, w, h });
        }
      }
      return out;
    }, format);
    for (const c of controls)
      for (const side of ["top", "bottom", "start", "end"] as const) {
        const size =
          side === "top" || side === "bottom"
            ? c.name === "Hue" || c.name === "Opacity"
              ? 20
              : c.h
            : c.w;
        const reach = Math.max(0, Math.ceil((44 - size) / 2));
        for (let by = -2; by <= reach + 2; by += 2)
          spots.push({
            format,
            picker: c.picker as PressSpot["picker"],
            name: c.name,
            side,
            by,
          });
      }
  }
  return spots;
}

/** The fixture drawn afresh, its open picker in `format`. */
async function remount(page: Page, format: PressSpot["format"]) {
  await page.keyboard.press("Escape").catch(() => {});
  const n = await page.evaluate((format) => {
    const w = window as unknown as {
      kozmosRemount: (format: string) => void;
      kozmosMounted: number;
    };
    w.kozmosRemount(format);
    return w.kozmosMounted + 1;
  }, format);
  await page.waitForFunction(
    (n) =>
      (window as unknown as { kozmosMounted: number }).kozmosMounted === n &&
      !!document.querySelector('[aria-label="Hide color picker"]'),
    n,
  );
}

/** A press at a spot on a fresh mount, by mouse or by a finger: what it did. */
/**
 * a5eb3da18's ColorPicker in the page: what GAP-523's round 7 added to its
 * CSS taken back, its labels' own layer and the <select>s and ranges lifted
 * over them, and decision 294's swatch: 32 again and 8 in.
 * Nothing else that takes a press has changed since, so with this the page
 * presses as a5eb3da18 does on whatever machine runs it.
 */
async function asA5eb3da18(page: Page, on: boolean) {
  await page.evaluate((on) => {
    document.getElementById("kozmos-as-a5eb3da18")?.remove();
    if (!on) return;
    const style = document.createElement("style");
    style.id = "kozmos-as-a5eb3da18";
    style.textContent =
      ".kozmos-color-picker-target { z-index: auto !important; } " +
      ".kozmos-color-picker-target > select, " +
      '.kozmos-color-picker-target > input[type="range"] ' +
      "{ position: static !important; z-index: auto !important; } " +
      ".kozmos-color-picker-swatch-label " +
      "{ inset-inline-start: 0.5rem !important; } " +
      ".kozmos-color-picker-swatch " +
      "{ width: 2rem !important; height: 2rem !important; " +
      "pointer-events: auto !important; }";
    document.head.append(style);
  }, on);
}

async function pressSpot(
  page: Page,
  browserName: string,
  mode: "mouse" | "finger",
  spot: PressSpot,
) {
  await remount(page, spot.format);
  const where = await page.evaluate((spot) => {
    const field = [...document.querySelectorAll(".kozmos-field")][
      spot.picker === "closed" ? 0 : 1
    ]!;
    const el =
      spot.name === "text"
        ? field.querySelector('input[type="text"]')!
        : field.querySelector(`[aria-label="${spot.name}"]`)!;
    el.scrollIntoView({ block: "center", inline: "nearest" });
    // The box it draws: a range's content box, a <select>'s and a value
    // field's label (36), else its own. The swatch's is the one it drew at
    // a5eb3da18, 32 wide and 8 into the text field, so that a recorded spot
    // is the same place in the field (decision 294 drew it smaller).
    const held =
      el.matches("select") ||
      el.matches(".kozmos-color-picker-control:not(select)");
    const outer = (held ? el.closest("label")! : el).getBoundingClientRect();
    const text = field
      .querySelector(".kozmos-color-picker-input")!
      .getBoundingClientRect();
    const style = getComputedStyle(el);
    const b = el.matches("input[type=range]")
      ? new DOMRect(
          outer.left + parseFloat(style.paddingLeft),
          outer.top + parseFloat(style.paddingTop),
          outer.width -
            parseFloat(style.paddingLeft) -
            parseFloat(style.paddingRight),
          outer.height -
            parseFloat(style.paddingTop) -
            parseFloat(style.paddingBottom),
        )
      : el.matches("input[type=color]")
        ? new DOMRect(text.left + 8, text.top + text.height / 2 - 16, 32, 32)
        : outer;
    const midX = b.left + b.width / 2;
    const midY = b.top + b.height / 2;
    const p =
      spot.side === "top"
        ? { x: midX, y: b.top - spot.by }
        : spot.side === "bottom"
          ? { x: midX, y: b.bottom + spot.by }
          : spot.side === "start"
            ? { x: b.left - spot.by, y: midY }
            : { x: b.right + spot.by, y: midY };
    if (p.x < 0 || p.y < 0 || p.x >= innerWidth || p.y >= innerHeight)
      throw new Error(`off the screen: ${JSON.stringify(p)}`);
    type Heard = {
      down: null | { x: number; y: number; t: string };
      mousedown: string[];
      click: string[];
    };
    const w = window as unknown as {
      kozmosHeard?: Heard;
      kozmosListening?: boolean;
      kozmosRanges?: string[];
    };
    const name = (t: Element) =>
      t.getAttribute("aria-label") ?? t.tagName.toLowerCase();
    w.kozmosHeard = { down: null, mousedown: [], click: [] };
    if (!w.kozmosListening) {
      w.kozmosListening = true;
      const heard = () => w.kozmosHeard!;
      const first = (e: MouseEvent) => {
        if (!heard().down)
          heard().down = {
            x: e.clientX,
            y: e.clientY,
            t: name(e.target as Element),
          };
      };
      document.addEventListener("pointerdown", first, { capture: true });
      document.addEventListener(
        "mousedown",
        (e) => {
          heard().mousedown.push(name(e.target as Element));
          first(e);
        },
        { capture: true },
      );
      document.addEventListener(
        "click",
        (e) => {
          const t = e.target as Element;
          heard().click.push(name(t));
          // The swatch's click opens the platform's colour dialog: kept.
          if (t.matches('input[type="color"]')) e.preventDefault();
        },
        { capture: true },
      );
    }
    w.kozmosRanges = [...document.querySelectorAll("input[type=range]")].map(
      (r) => (r as HTMLInputElement).value,
    );
    return {
      ...p,
      vx: p.x - visualViewport!.offsetLeft,
      vy: p.y - visualViewport!.offsetTop,
    };
  }, spot);
  const press = async () => {
    if (mode === "finger" && browserName === "chromium") {
      const cdp = await page.context().newCDPSession(page);
      try {
        const point = { x: where.vx, y: where.vy };
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchStart",
          touchPoints: [
            { ...point, radiusX: 12, radiusY: 12, force: 1, id: 1 },
          ],
        });
        await cdp.send("Input.dispatchTouchEvent", {
          type: "touchEnd",
          touchPoints: [],
        });
      } finally {
        await cdp.detach();
      }
    } else if (mode === "finger")
      await page.touchscreen.tap(where.vx, where.vy);
    else await page.mouse.click(where.vx, where.vy);
  };
  const heard = () =>
    page.evaluate(
      () =>
        !!(window as unknown as { kozmosHeard: { down: unknown } }).kozmosHeard
          .down,
    );
  await press();
  // Firefox keeps a <select>'s list open through Escape and a remount, and
  // the next press only shuts it: shut it on the page's empty corner, then
  // press again.
  if (
    !(await expect
      .poll(heard, { timeout: 1500 })
      .toBe(true)
      .then(
        () => true,
        () => false,
      ))
  ) {
    await page.mouse.click(2, 2);
    await page.waitForTimeout(200);
    await page.evaluate(() => {
      (window as unknown as { kozmosHeard: unknown }).kozmosHeard = {
        down: null,
        mousedown: [],
        click: [],
      };
    });
    await press();
    await expect.poll(heard, { timeout: 3000 }).toBe(true);
  }
  await page.waitForTimeout(150);
  const got = await page.evaluate(() => {
    const w = window as unknown as {
      kozmosHeard: {
        down: { x: number; y: number; t: string };
        mousedown: string[];
        click: string[];
      };
      kozmosRanges: string[];
    };
    const acts: string[] = [];
    const label = (e: Element) => e.getAttribute("aria-label")!;
    const fields = [...document.querySelectorAll(".kozmos-field")];
    const pick = (e: Element) =>
      fields.indexOf(e.closest(".kozmos-field")!) === 0 ? "closed " : "";
    [...document.querySelectorAll("input[type=range]")].forEach((r, i) => {
      if (
        (r as HTMLInputElement).value !== w.kozmosRanges[i] &&
        (w.kozmosHeard.mousedown.includes(label(r)) ||
          w.kozmosHeard.down.t === label(r))
      )
        acts.push(`range:${pick(r)}${label(r)}`);
    });
    for (const s of document.querySelectorAll("select")) {
      let open: boolean | null = null;
      try {
        open = s.matches(":open");
      } catch {
        // No :open in this engine (WebKit).
      }
      if (w.kozmosHeard.mousedown.includes(label(s)) || open)
        acts.push(`select:${pick(s)}${label(s)}`);
    }
    for (const c of w.kozmosHeard.click) {
      if (/color$/.test(c)) acts.push(`swatch:${c}`);
      else if (/^(Use #|Show color|Hide color|Choose saturation)/.test(c))
        acts.push(`button:${c}`);
    }
    const a = document.activeElement;
    if (
      a?.matches('input[type="text"], input[type="number"], input:not([type])')
    )
      acts.push(
        `field:${pick(a)}${a.getAttribute("aria-label") ?? (a.matches('input[type="text"]') ? "text" : a.tagName)}`,
      );
    return { acts, down: w.kozmosHeard.down };
  });
  expect(
    Math.abs(got.down.x - where.x) <= 1 && Math.abs(got.down.y - where.y) <= 1,
    `${spotKey(spot)}: the press landed at ${got.down.x.toFixed(1)}, ${got.down.y.toFixed(1)}, not ${where.x.toFixed(1)}, ${where.y.toFixed(1)}`,
  ).toBe(true);
  // A colour a preset or the area sets moves the Hue range: not its press.
  const wins = got.acts.some((act) => /^(swatch|button):/.test(act))
    ? got.acts.filter((act) => !act.startsWith("range:"))
    : got.acts;
  return [...new Set(wins)].sort();
}

/** The recorded table of an engine: every spot a control took, and by whom. */
const pressTable = (browserName: string) =>
  join(
    process.cwd(),
    "e2e",
    `TapTargets.color-picker-presses.${browserName}.json`,
  );

/**
 * What takes a recorded spot since decision 294, where that is another
 * control. The swatch stands 10 from the field's start where it stood 8 and
 * is 24 wide where it was 32, so the 44 centred on it runs from the field's
 * own edge to 44, not from 2 to 46: a press on the field's outermost 2 px
 * presses the swatch, and one between 44 and 46 focuses the text field. A
 * finger's press in Chromium reaches the swatch from 2 px further, so there
 * the end of it is the swatch's as before, and the 2 px past that too.
 */
function since294(
  key: string,
  recorded: string,
  mode: "mouse" | "finger",
  browserName: string,
) {
  const [, picker, spot] = /^hsl (closed|open) (.+)$/.exec(key) ?? [];
  const swatch = picker === "closed" ? "Brand color color" : "Accent color";
  const text = picker === "closed" ? "field:closed text" : "field:text";
  const snaps = mode === "finger" && browserName === "chromium";
  switch (spot) {
    case "text | start 0":
    case `${swatch} | start 8`:
      return `swatch:${swatch}`;
    case `${swatch} | end 4`:
      return snaps ? recorded : text;
    case `${swatch} | end 6`:
      return snaps ? `swatch:${swatch}` : recorded;
    default:
      return recorded;
  }
}

test.describe("GAP-523's press table", () => {
  // The phone's width, and room for both pickers: nothing scrolls, so a
  // spot lies where it lay when the table was recorded, to the pixel's
  // fraction (a scrolled page put a spot at a target's very edge on one
  // side of it or the other, by the scroll it came from).
  test.use({ viewport: { width: 393, height: 1200 } });

  test("no press a ColorPicker control took at a5eb3da18 goes elsewhere (GAP-523)", async ({
    mount,
    page,
    browserName,
  }) => {
    // GAP-523 may only add presses (the ruling of 21 Dec): its controls
    // stand over their labels' targets, and a press that went to a control
    // before must still go to it, by mouse and by a finger, in each engine.
    // The table holds, for each spot where a control took a press at
    // a5eb3da18, what took it. Each such spot is pressed, and a spot that
    // lost its control is pressed again on a fresh mount. A loss that
    // repeats is pressed once more as a5eb3da18 (asA5eb3da18): it fails when
    // a5eb3da18's CSS takes it on this machine. The table was recorded on
    // macOS, and another machine's fonts can move a spot at a target's very
    // edge (the sliders' words take their height from the font); such a spot
    // is noted, not failed. KOZMOS_RECORD_PRESSES=1 records the table
    // instead: every spot, each spot a control took pressed twice and kept
    // when both agree.
    test.setTimeout(1_800_000);
    await mount(<ColorPickerPressFixture />);
    await page.getByRole("button", { name: "Hide color picker" }).waitFor();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollHeight <= innerHeight,
      ),
      "the fixture fits the viewport",
    ).toBe(true);
    const record = !!process.env.KOZMOS_RECORD_PRESSES;
    const file = pressTable(browserName);
    const table: Record<"mouse" | "finger", Record<string, string>> = record
      ? { mouse: {}, finger: {} }
      : JSON.parse(readFileSync(file, "utf8")).presses;
    const spots = record ? await pressSpots(page) : null;
    const lost: string[] = [];
    const elsewhere: string[] = [];
    for (const mode of ["mouse", "finger"] as const) {
      if (record) {
        for (const spot of spots!) {
          const wins = await pressSpot(page, browserName, mode, spot);
          if (!wins.length) continue;
          const again = await pressSpot(page, browserName, mode, spot);
          const kept = wins.filter((win) => again.includes(win));
          if (kept.length) table[mode][spotKey(spot)] = kept.join(",");
        }
        continue;
      }
      for (const [key, recorded] of Object.entries(table[mode])) {
        const spot = spotOf(key);
        const was = since294(key, recorded, mode, browserName);
        const missing = async () => {
          const now = await pressSpot(page, browserName, mode, spot);
          return was.split(",").filter((win) => !now.includes(win));
        };
        if ((await missing()).length) {
          const gone = await missing();
          if (!gone.length) continue;
          await asA5eb3da18(page, true);
          const then = await missing();
          await asA5eb3da18(page, false);
          const at = `${mode} ${key}: ${gone.join(",")}`;
          if (gone.some((win) => !then.includes(win))) lost.push(at);
          else elsewhere.push(at);
        }
      }
    }
    if (record) {
      writeFileSync(
        file,
        `${JSON.stringify(
          {
            recorded:
              "What took each press by a5eb3da18's ColorPicker: TapTargets.spec.tsx's press table, recorded with KOZMOS_RECORD_PRESSES=1 on a checkout of a5eb3da18 with this spec, its fixture and playwright.config.ts (its Firefox project) copied in",
            presses: table,
          },
          null,
          2,
        )}\n`,
      );
      return;
    }
    expect(existsSync(file), file).toBe(true);
    expect(
      Object.keys(table.mouse).length + Object.keys(table.finger).length,
    ).toBeGreaterThan(100);
    if (elsewhere.length)
      test.info().annotations.push({
        type: "not a5eb3da18's here either",
        description: elsewhere.join("; "),
      });
    expect(lost).toEqual([]);
  });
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
