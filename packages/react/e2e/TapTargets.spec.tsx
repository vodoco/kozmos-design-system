import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import {
  PhonePopoverFixture,
  PhoneSelectFixture,
  TapTargetsFixture,
} from "./TapTargets.fixture";

// A phone: the iPhone 15's screen, touch and a mobile viewport, in each
// engine the project runs (WebKit is the iPhone's).
test.use({
  viewport: { width: 393, height: 659 },
  deviceScaleFactor: 3,
  hasTouch: true,
  isMobile: true,
});

/**
 * Where a press lands on each control, through its middle, as the Vue phone
 * suite reads it (scripts/vue/in-page.mjs, hitArea): the reach from the
 * middle along each axis while the point hit is the control, in it, or a
 * label of it. The larger of that and the control's own box and labels'.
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
      const labels = [...((control as HTMLInputElement).labels ?? [])].map(
        (label) => label.getBoundingClientRect(),
      );
      const side = Math.max(
        Math.min(box.width, box.height),
        Math.min(hit.width, hit.height),
        ...labels.map((label) => Math.min(label.width, label.height)),
      );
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
  const [width, height] = tag[0]!.hit;
  expect(width, JSON.stringify(tag)).toBeGreaterThanOrEqual(43.5);
  expect(width, JSON.stringify(tag)).toBeLessThanOrEqual(45);
  expect(height, JSON.stringify(tag)).toBeGreaterThanOrEqual(23);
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
  const [width, height] = close[0]!.hit;
  expect(width, JSON.stringify(close)).toBeGreaterThanOrEqual(43.5);
  expect(width, JSON.stringify(close)).toBeLessThanOrEqual(45);
  expect(height, JSON.stringify(close)).toBeGreaterThanOrEqual(43.5);
  expect(height, JSON.stringify(close)).toBeLessThanOrEqual(45);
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
      colorRange: size(".kozmos-color-picker-range")[1],
      colorControl: size(".kozmos-color-picker-control")[1],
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
    colorControl: 36,
    colorPreset: 32,
  });
});

/**
 * Each of an open ColorPicker's controls and its target: the box its ::after
 * draws (on the control, or on the label that holds an <input> or a
 * <select>), else its own.
 */
function colorPickerTargets() {
  const picker = document
    .querySelector('[aria-label="Hide color picker"]')!
    .closest(".kozmos-field")!;
  return [
    ...picker.querySelectorAll(
      "input:not(.kozmos-color-picker-input), select, button",
    ),
  ].map((control) => {
    const host = control.closest("label") ?? control;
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
  await page.touchscreen.tap(outside.x, outside.y);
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
