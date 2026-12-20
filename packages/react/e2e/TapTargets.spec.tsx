import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import {
  PhonePopoverFixture,
  PhoneSelectFixture,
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
    ["PhoneSelect", <PhoneSelectFixture key="select" />],
    ["PhonePopover", <PhonePopoverFixture key="popover" />],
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
  // Tag's remove is the one target ruled smaller (the next test holds it).
  const under = targets.filter(
    (target) => target.side < 43.5 && !target.tagRemove,
  );
  expect(under, JSON.stringify(under)).toEqual([]);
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
    // A range draws in its content box: on touch its padding is its target.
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
      // A <select>'s 36 is drawn by its label, which it fills.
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
    toggle: 36,
    search: 44,
    colorSwatch: [32, 32],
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
 * `across` of its width), in view: a range draws in its content box, a
 * <select> in its label's box. With what the point hits: the control (or
 * what is in it), or a label that presses it (PRESSED_BY_ITS_LABEL).
 */
async function beside(control: Locator, by: number, across: number) {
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
      const y = by >= 0 ? top - by : bottom - by;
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
      kozmosPress?: { x: number; y: number } | null;
      kozmosPressHeard?: boolean;
    };
    heard.kozmosPress = null;
    if (!heard.kozmosPressHeard) {
      heard.kozmosPressHeard = true;
      document.addEventListener(
        "pointerdown",
        (event) => {
          heard.kozmosPress = { x: event.clientX, y: event.clientY };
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
        (window as unknown as { kozmosPress: { x: number; y: number } | null })
          .kozmosPress,
    );
  await expect.poll(landed, { timeout: 2000 }).not.toBeNull();
  const at = (await landed())!;
  expect(
    Math.abs(at.x - point.x) <= 1 && Math.abs(at.y - point.y) <= 1,
    `the press measured at ${point.x.toFixed(2)}, ${point.y.toFixed(2)} landed at ${at.x.toFixed(2)}, ${at.y.toFixed(2)}`,
  ).toBe(true);
}

/** A press on a control there, and what it did, as each kind shows it. */
async function pressed(
  page: Page,
  browserName: string,
  control: Locator,
  by: number,
  across = 0.5,
) {
  const before = await control.evaluate((element) => ({
    value: (element as HTMLInputElement).value,
  }));
  const point = await beside(control, by, across);
  await pressAt(page, browserName, point);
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
  return { point, before, after };
}

test("a press inside a ColorPicker control's target, outside its box, presses it (GAP-523)", async ({
  mount,
  page,
  browserName,
}) => {
  // A target is a press on the control, not a place to focus it: a <select>
  // opens its list, a range moves to the press, a button acts and the swatch
  // takes the click that opens the platform's colour dialog. In every engine
  // the point pressed must hit the control or a label that presses it, and
  // every engine decides what the press did: Chromium's press is a finger's,
  // so its touch adjustment chooses the target as an Android phone's does
  // (pressAt). The text and number fields are the next test's.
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
  // Each slider 8 over its 20 at 80% across (its target reaches 16 over),
  // then 4 under it at 30% (its target reaches 8 under).
  for (const name of ["Hue", "Opacity"]) {
    for (const [by, across, where] of [
      [8, 0.8, "over"],
      [-4, 0.3, "under"],
    ] as const) {
      const { point, before, after } = await pressed(
        page,
        browserName,
        control(name),
        by,
        across,
      );
      const at = Number(after.value) / after.max;
      say(
        `${name} (range, ${where})`,
        point,
        after.value !== before.value && Math.abs(at - across) < 0.1,
        { before: before.value, after: after.value, focused: after.focused },
      );
    }
  }
  // Each <select> 3 over its 36 (its target reaches 4).
  for (const name of ["Color format", "Color palette"]) {
    const { point, after } = await pressed(page, browserName, control(name), 3);
    if (after.open === null) {
      // WebKit has no :open, and its list is the platform's: here a press
      // can be seen to focus the <select>, not to open it.
      test.info().annotations.push({
        type: "unproven",
        description: `${browserName}: ${name}'s list cannot be seen to open (no :open)`,
      });
      say(`${name} (select)`, point, after.focused, after);
    } else say(`${name} (select)`, point, after.open, after);
  }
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
  // Each swatch 5 over its 32, the open one's and the closed one's.
  for (const name of ["Accent color", "Brand color color"]) {
    const { point } = await pressed(page, browserName, control(name), 5);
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

test("a press inside a ColorPicker field's target, outside its box, focuses it (GAP-523)", async ({
  mount,
  page,
  browserName,
}) => {
  // A text or number field's target is the ::after of the label that holds
  // it: a press there focuses the field, its activation. Each field in each
  // format, 3 over its 36 (its target reaches 4), where the control above
  // it (the Opacity slider's 8 below, or the format <select>'s 4 below)
  // reaches no further than 1 px off.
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
  // Chromium gives each of these presses to the control above. Its touch
  // adjustment judges a text field by the box of the line its text is typed
  // on (17 of its 36, in the middle), not by its own box or its label's, and
  // the control above, whose own box reaches the press, scores better: the
  // field wins only from 2 inside its box. No CSS gives that line the
  // field's height and leaves the field drawn as it was (GAP-523's row).
  // Pinned, so a change either way shows.
  expect(failed).toEqual(
    browserName === "chromium"
      ? fields.map(
          ([format, name]) =>
            `${name} (${format}): ${name === "Opacity value" ? "Color format" : "Opacity"} took it`,
        )
      : [],
  );
});

test("a ColorPicker slider's label ends at its 20, where its ring is drawn (GAP-523)", async ({
  mount,
  page,
}) => {
  // On touch a range's box reaches 16 over and 8 under the 20 it draws, and
  // its margin gives the 24 back below. Its label must end at the 20: a
  // label the margin collapsed through reaches 24 lower, where it drew the
  // range's ring (its ::after, at its foot) over the next row's words, and
  // took the values row's gaps (a press there focused the Opacity slider).
  await mount(<TapTargetsFixture />);
  await page.getByRole("button", { name: "Hide color picker" }).waitFor();
  for (const name of ["Hue", "Opacity"]) {
    const range = page.locator(`.kozmos-field [aria-label="${name}"]`).first();
    // The ring shows for a keyboard's focus.
    await range.evaluate((element) => (element as HTMLElement).focus());
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    const read = await range.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const label = element.closest("label")!.getBoundingClientRect();
      // The ring: the range's own outline, else its label's ::after's.
      const after = getComputedStyle(element.closest("label")!, "::after");
      const own = style.outlineStyle !== "none";
      const ringBottom = own
        ? box.bottom
        : label.bottom - parseFloat(after.bottom);
      const ringTop = own ? box.top : ringBottom - parseFloat(after.height);
      return {
        focusVisible: element.matches(":focus-visible"),
        ring: own ? style.outlineStyle : after.outlineStyle,
        content: [
          box.top + parseFloat(style.paddingTop),
          box.bottom - parseFloat(style.paddingBottom),
        ].map((value) => Math.round(value * 10) / 10),
        drawn: [ringTop, ringBottom].map(
          (value) => Math.round(value * 10) / 10,
        ),
        labelBottom: Math.round(label.bottom * 10) / 10,
      };
    });
    expect(read.focusVisible, name).toBe(true);
    expect(read.ring, name).not.toBe("none");
    expect
      .soft({ name, ring: read.drawn, labelBottom: read.labelBottom })
      .toEqual({
        name,
        ring: read.content,
        labelBottom: read.content[1],
      });
  }
  // A press in the values row's gaps, beside its fields, is no slider's.
  const gaps = await page.evaluate(() => {
    const values = document
      .querySelector('.kozmos-field select[aria-label="Color format"]')!
      .closest("label")!.parentElement!;
    const cells = [...values.children].map((cell) =>
      cell.getBoundingClientRect(),
    );
    const top = values.getBoundingClientRect().top;
    const hits: string[] = [];
    for (let i = 0; i + 1 < cells.length; i++) {
      if (cells[i + 1]!.top !== cells[i]!.top) continue;
      const x = (cells[i]!.right + cells[i + 1]!.left) / 2;
      for (const dy of [1, 6, 11]) {
        const label = document
          .elementFromPoint(x, top + dy)
          ?.closest("label") as HTMLLabelElement | null;
        if (label?.control?.matches("input[type=range]"))
          hits.push(`${label.control.getAttribute("aria-label")} at ${dy}`);
      }
    }
    return hits;
  });
  expect.soft(gaps).toEqual([]);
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
  // ColorPicker's (GAP-523): the swatch's label its own 32, the presets 8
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
  expect(picker).toEqual({ swatch: ["32px", "32px"], presetGap: "8px" });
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

// The owner's ruling (30 Nov): the spacing that changes the look (Rating's
// 44 stars, a 44-tall Slider, ChipGroup's rows 16 apart) is a real touch
// device's alone. A fine pointer at the touch density draws them as before,
// while the invisible targets stay.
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
      star: 24,
      slider: 8,
      rowGap: "8px",
      checkboxTarget: "44px",
      colorPresetGap: "8px",
    });
  });
});
