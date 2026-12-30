import type { Locator, Page } from "@playwright/test";
import { expect, test } from "@playwright/experimental-ct-react";
import React from "react";
import { apart, type Rgb } from "./drawn";
import { EmptyTemporalFixture } from "./EmptyTemporal.fixture";

// GAP-580: a date or time field that holds nothing writes its "mm/dd/yyyy"
// in the hint's grey, foreground/400, as every other empty field does, and
// a value in foreground/0. The browser draws both in the field's colour.

/** The colour of a field's words, and that of a role. */
const colour = (field: Locator) =>
  field.evaluate((element) => getComputedStyle(element).color);
const role = (field: Locator, token: string) =>
  field.evaluate((element, token) => {
    const probe = document.createElement("span");
    probe.style.color = `var(${token})`;
    element.parentElement!.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, token);

/**
 * Whether the browser draws a date's parts and takes a key in one, asked of a
 * plain date field. Chromium and Safari do. Playwright's WebKit on Linux,
 * which CI runs and nobody browses with, draws nothing in an empty one and
 * takes no key: there, what the field's words look like is not to be read.
 */
async function hasParts(page: Page, browserName: string): Promise<boolean> {
  await page.evaluate(() => {
    const plain = document.createElement("input");
    plain.type = "date";
    plain.id = "plain-date";
    document.body.append(plain);
    plain.focus();
  });
  await page.keyboard.press("ArrowUp");
  const parts = await page.evaluate(() => {
    const plain = document.querySelector<HTMLInputElement>("#plain-date")!;
    const { badInput } = plain.validity;
    plain.remove();
    return badInput;
  });
  if (browserName !== "webkit") expect(parts, browserName).toBe(true);
  return parts;
}

// The strokes of a "--" are thin: drawn at 3, they reach their colour.
test.use({ deviceScaleFactor: 3 });

/**
 * The colour drawn in a field's first two letters or figures that is
 * furthest from its fill: a date's first part, not the "/" after it. WebKit
 * draws an empty part fainter than the field's colour, and the "/" in it.
 */
async function ink(field: Locator): Promise<Rgb> {
  const png = (await field.screenshot()).toString("base64");
  return field.evaluate(async (element, png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const scale = image.width / element.getBoundingClientRect().width;
    const start = parseFloat(getComputedStyle(element).paddingLeft) + 1;
    const { data } = context.getImageData(
      Math.round(start * scale),
      Math.round(6 * scale),
      Math.round(14 * scale),
      image.height - Math.round(12 * scale),
    );
    const at = (i: number): [number, number, number] => [
      data[i],
      data[i + 1],
      data[i + 2],
    ];
    const fill = at(0);
    const far = (i: number) =>
      at(i).reduce((sum, value, k) => sum + Math.abs(value - fill[k]), 0);
    let most = 0;
    for (let i = 0; i < data.length; i += 4) if (far(i) > far(most)) most = i;
    return at(most);
  }, png);
}

const EMPTY = ["Date", "Time", "From", "To", "Product's"];
const HELD = ["Date held", "Time held", "From held", "To held"];

for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test("an empty date or time is in the hint's grey, and a value in full ink (GAP-580)", async ({
      browserName,
      mount,
      page,
    }) => {
      const component = await mount(<EmptyTemporalFixture theme={theme} />);
      const parts = await hasParts(page, browserName);
      const field = (name: string) =>
        component.getByLabel(name, { exact: true });
      const grey = await role(
        field("Date"),
        "--primitives-colors-foreground-400",
      );
      const full = await role(
        field("Date"),
        "--primitives-colors-foreground-0",
      );
      const drawn: Record<string, string> = {};
      for (const name of [...EMPTY, ...HELD])
        drawn[name] = await colour(field(name));
      expect(drawn).toEqual({
        ...Object.fromEntries(EMPTY.map((name) => [name, grey])),
        ...Object.fromEntries(HELD.map((name) => [name, full])),
      });
      // As drawn: the hint's own ink, and a text value's.
      const [hint, words] = [
        await ink(field("Hint")),
        await ink(field("Words")),
      ];
      for (const name of parts ? EMPTY : [])
        expect(apart(await ink(field(name)), hint), name).toBeLessThan(
          apart(hint, words) / 4,
        );
      for (const name of HELD)
        expect(apart(await ink(field(name)), words), name).toBeLessThan(
          apart(hint, words) / 4,
        );
      // Disabled, it is the disabled grey, as a disabled text field's hint.
      expect(await colour(field("Off"))).toBe(
        await role(field("Off"), "--semantics-disabled-foreground"),
      );
      if (parts)
        expect(
          apart(await ink(field("Off")), await ink(field("Hint off"))),
          "Off",
        ).toBeLessThan(apart(hint, words) / 4);
    });

    test("the grey follows what the field holds, however it comes to hold it (GAP-580)", async ({
      browserName,
      mount,
      page,
    }) => {
      const component = await mount(<EmptyTemporalFixture theme={theme} />);
      const parts = await hasParts(page, browserName);
      const field = (name: string) =>
        component.getByLabel(name, { exact: true });
      const press = (name: string) =>
        component.getByRole("button", { name, exact: true }).click();
      const grey = await role(
        field("Date"),
        "--primitives-colors-foreground-400",
      );
      const full = await role(
        field("Date"),
        "--primitives-colors-foreground-0",
      );

      if (parts) {
        // By the keyboard, segment by segment: a part of a time is no hint, a
        // whole one is a value, and one taken out is a hint again.
        const time = field("Time");
        await time.focus();
        await page.keyboard.press("ArrowUp");
        await expect(time).toHaveValue("");
        await expect(time).toHaveCSS("color", full);
        // Away from it, which marks the part in focus in its own colours.
        await field("Words").focus();
        const [hint, words] = [
          await ink(field("Hint")),
          await ink(field("Words")),
        ];
        expect(apart(await ink(time), words)).toBeLessThan(
          apart(hint, words) / 4,
        );
        await time.focus();
        for (let i = 0; i < 2; i++) {
          await page.keyboard.press("ArrowRight");
          await page.keyboard.press("ArrowUp");
        }
        await expect(time).toHaveValue(/^\d\d:\d\d$/);
        await expect(time).toHaveCSS("color", full);
        for (let i = 0; i < 3; i++) {
          await page.keyboard.press("Backspace");
          await page.keyboard.press("ArrowLeft");
        }
        await expect(time).toHaveValue("");
        await expect(time).toHaveCSS("color", grey);
      }

      // Set by the product, and by code that says nothing of it.
      const own = field("Product's");
      await press("Set");
      await expect(own).toHaveValue("2026-12-30");
      await expect(own).toHaveCSS("color", full);
      await press("Unset");
      await expect(own).toHaveValue("");
      await expect(own).toHaveCSS("color", grey);
      const date = field("Date");
      await date.evaluate((input: HTMLInputElement) => {
        input.value = "2026-12-30";
      });
      await expect(date).toHaveCSS("color", full);

      // Reset with its form: what it began with.
      const held = field("Date held");
      await held.evaluate((input: HTMLInputElement) => {
        input.value = "";
      });
      await expect(held).toHaveCSS("color", grey);
      await press("Reset");
      await expect(date).toHaveValue("");
      await expect(date).toHaveCSS("color", grey);
      await expect(held).toHaveValue("2026-12-30");
      await expect(held).toHaveCSS("color", full);
    });
  });
}
