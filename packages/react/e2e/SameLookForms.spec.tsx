import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { apart, boxOf, coloursAt, wordLines } from "./drawn";
import {
  ColorPickerLooks,
  CropperFrame,
  DateRangeOpen,
  DateRangeOpenedLater,
  DateRangeWords,
  FieldPopups,
  SelectChevron,
  SliderLooks,
  WrappedLabels,
} from "./SameLookForms.fixture";

// The form parts whose web drawing was at fault when the web, iPhone and
// Android were compared (Olcay, 2026-12-24), each read from what is drawn.

const MUTED = "rgb(93, 98, 111)";

// A label's lines were 14 apart, nearly touching; Figma and the phones draw
// 20. The control stays level with the middle of its words, as theirs does.
test("a control's label, or a Label alone, has its lines 20 apart", async ({
  mount,
}) => {
  const component = await mount(<WrappedLabels />);
  for (const part of ["checkbox", "switch", "radio"]) {
    const control = component.getByTestId(part);
    const label = control.locator("xpath=following-sibling::label");
    const lines = await wordLines(label);
    expect(lines.length, `${part}: lines`).toBeGreaterThan(1);
    expect(lines[1].top - lines[0].top, part).toBeCloseTo(20, 0);
    const [box, words] = [await boxOf(control), await boxOf(label)];
    expect(
      Math.abs((box.top + box.bottom) / 2 - (words.top + words.bottom) / 2),
      `${part}: level with its words`,
    ).toBeLessThanOrEqual(0.5);
  }
  const alone = await wordLines(component.getByTestId("label"));
  expect(alone[1].top - alone[0].top).toBeCloseTo(20, 0);
});

// Select's chevron was the value's black at half strength, and a quarter
// disabled, where every other field's is the muted foreground.
test("Select's chevron is the muted foreground, at full strength disabled too", async ({
  mount,
}) => {
  const strength = (element: Element) => {
    let opacity = 1;
    for (let at: Element | null = element; at; at = at.parentElement)
      opacity *= Number(getComputedStyle(at).opacity);
    return opacity;
  };
  const component = await mount(<SelectChevron />);
  const chevron = component.getByRole("combobox").locator("svg");
  await expect(chevron).toHaveCSS("color", MUTED);
  expect(await chevron.evaluate(strength)).toBe(1);
  await component.unmount();
  const off = await mount(<SelectChevron disabled />);
  const grey = off.getByRole("combobox").locator("svg");
  // The disabled foreground, which is the same grey (decision 301).
  await expect(grey).toHaveCSS("color", MUTED);
  expect(await grey.evaluate(strength)).toBe(1);
});

// The list opened 4 under the field; the date and time fields' panels, Figma
// and the phones say 6.
for (const part of [
  "Combobox",
  "Combobox inline",
  "MultiSelect",
  "DatePicker",
] as const)
  test(`${part} opens 6 under its field`, async ({ mount, page }) => {
    const component = await mount(<FieldPopups part={part} />);
    if (part === "DatePicker")
      await component.getByRole("button", { name: "Choose date" }).click();
    else await component.getByRole("combobox").click();
    const popup =
      part === "DatePicker"
        ? page.getByRole("dialog")
        : page.getByRole("listbox");
    await expect(popup).toBeVisible();
    // What draws the field's edge: MultiSelect's box, the others' input.
    const field = component.locator(
      part === "MultiSelect" ? ".kozmos-multiselect-field" : "input",
    );
    // The panel is the popup itself, or the outermost box round it that
    // draws a surface of its own.
    await expect
      .poll(async () => (await boxOf(popup)).top - (await boxOf(field)).bottom)
      .toBeLessThan(20);
    const gap = async () => {
      const bottom = (await boxOf(field)).bottom;
      const top = await popup.evaluate((element) => {
        let top = element.getBoundingClientRect().top;
        for (
          let at = element.parentElement;
          at && at !== document.body;
          at = at.parentElement
        ) {
          const style = getComputedStyle(at);
          if (parseFloat(style.borderTopWidth) && style.boxShadow !== "none")
            top = at.getBoundingClientRect().top;
        }
        return top;
      });
      return Math.round((top - bottom) * 10) / 10;
    };
    await expect.poll(gap).toBe(6);
  });

// Disabled, the range and the thumb kept their full theme colour: the thumb
// is a span, which `disabled:` never matches. Then they were at half; now
// each is a grey (decision 301).
test("a disabled Slider is painted in the greys", async ({ mount }) => {
  const read = async (disabled: boolean) => {
    const component = await mount(<SliderLooks disabled={disabled} />);
    const slider = component.getByTestId("slider");
    const thumb = await boxOf(component.getByRole("slider"));
    const box = await boxOf(slider);
    const middle = box.height / 2;
    const colours = await coloursAt(slider, [
      [30, middle],
      [thumb.left - box.left + 1, thumb.top - box.top + thumb.height / 2],
    ]);
    await component.unmount();
    return colours;
  };
  const [range, edge] = await read(false);
  const [offRange, offEdge] = await read(true);
  // background/200 and foreground/500, within the edge's own blending.
  for (const [on, off, grey, name] of [
    [range, offRange, [199, 202, 209], "range"],
    [edge, offEdge, [116, 123, 139], "thumb"],
  ] as const) {
    expect(apart(on, [255, 255, 255]), `${name}, enabled`).toBeGreaterThan(300);
    expect(apart(off, [...grey]), `${name}, disabled`).toBeLessThan(12);
  }
});

// The value was set in a code font, and "Hue" and "Opacity" in small grey.
test("ColorPicker's value is in the field's face, and its sliders named as fields are", async ({
  mount,
}) => {
  const component = await mount(<ColorPickerLooks />);
  const read = (element: Element) => {
    const { fontFamily, fontWeight, fontSize, fontVariantNumeric, color } =
      getComputedStyle(element);
    return { fontFamily, fontWeight, fontSize, fontVariantNumeric, color };
  };
  const name = await component
    .getByRole("textbox", { name: "Name" })
    .evaluate(read);
  const value = await component
    .getByRole("textbox", { name: "Colour", exact: true })
    .evaluate(read);
  expect(value).toEqual({ ...name, fontVariantNumeric: "tabular-nums" });

  await component.getByRole("button", { name: "Show color picker" }).click();
  const field = await component
    .getByText("Name", { exact: true })
    .evaluate(read);
  for (const words of ["Hue", "Opacity"]) {
    const label = await component
      .getByText(words, { exact: true })
      .evaluate(read);
    expect(label, words).toEqual(field);
  }
  for (const control of await component
    .locator(".kozmos-color-picker-control")
    .all())
    expect((await control.evaluate(read)).fontFamily).toBe(name.fontFamily);
});

// A range's two dates were medium, its own single date regular.
test("DateRangePicker's dates are regular, under medium words", async ({
  mount,
}) => {
  const component = await mount(<DateRangeWords />);
  await expect(component.getByLabel("One day")).toHaveCSS("font-weight", "400");
  for (const words of ["Start date", "End date"]) {
    await expect(component.getByLabel(words, { exact: true })).toHaveCSS(
      "font-weight",
      "400",
    );
    await expect(component.getByText(words, { exact: true })).toHaveCSS(
      "font-weight",
      "500",
    );
  }
});

// Drawn already open on a phone, it showed its two months one above the
// other, 694 tall: the room was read only when its own button opened it.
for (const how of ["defaultOpen", "open"] as const)
  test(`a DateRangePicker drawn with ${how} shows one month on a phone, two on a desktop`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const phone = await mount(<DateRangeOpen how={how} />);
    await expect(page.getByRole("grid")).toHaveCount(1);
    expect((await boxOf(page.getByRole("dialog"))).height).toBeLessThan(420);
    await phone.unmount();
    await page.setViewportSize({ width: 1280, height: 844 });
    await mount(<DateRangeOpen how={how} />);
    await expect(page.getByRole("grid")).toHaveCount(2);
  });

test("a DateRangePicker its product opens later shows one month on a phone", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const component = await mount(<DateRangeOpenedLater />);
  await component.getByRole("button", { name: "Open it" }).click();
  await expect(page.getByRole("grid")).toHaveCount(1);
});

// The frame's line was asked for and never drawn: the provider's reset took
// it off the pseudo-element.
test("ImageCropper draws a line round its frame", async ({ mount }) => {
  const component = await mount(<CropperFrame />);
  const frame = component.locator('[data-slot="image-cropper-frame"]');
  await expect(frame.getByRole("img")).toBeVisible();
  const { width } = await boxOf(frame);
  const [top, start, inside] = await coloursAt(frame, [
    [width / 2, 0],
    [0, width / 2],
    [width / 2, 4],
  ]);
  expect(apart(top, [116, 123, 139])).toBeLessThan(6);
  expect(apart(start, [116, 123, 139])).toBeLessThan(6);
  expect(apart(inside, [255, 255, 255])).toBeLessThan(6);
});
