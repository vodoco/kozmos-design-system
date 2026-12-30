import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { ForcedButtons, ForcedField } from "./ForcedColours.fixture";

// Windows' high contrast (forced colours) repaints every fill in the page's
// own colour and drops every shadow, and paints the outline that
// `outline-none` leaves transparent: a filled Button was words alone, and a
// field whose input took one drew a second box (GAP-570).

// Each field drawn as one box; NumberInput is three in a row.
const FIELDS = [
  "Input",
  "Textarea",
  "PasswordInput",
  "Search",
  "SearchBar",
  "Select",
  "Combobox",
  "MultiSelect",
  "ChipInput",
  "DatePicker",
  "TimePicker",
];

/**
 * How many lines are crossed from 8 before an element to 8 past it, 6 down
 * from its top, over its words and its icons: 2 for one box, 4 for a box in
 * a box or in a ring. Read from its picture.
 */
async function linesAcross(element: Locator) {
  await element.scrollIntoViewIfNeeded();
  // At rest: SearchBar's bar fades its ring in.
  await element.evaluate((at) =>
    Promise.all(at.getAnimations().map((animation) => animation.finished)),
  );
  const box = (await element.boundingBox())!;
  const png = await element.page().screenshot({
    clip: { x: box.x - 8, y: box.y + 6, width: box.width + 16, height: 1 },
  });
  return element.evaluate(async (at, png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const { data } = context.getImageData(0, 0, image.width, 1);
    const probe = document.createElement("i");
    probe.style.color = "Canvas";
    at.append(probe);
    const page = getComputedStyle(probe).color.match(/\d+/g)!.map(Number);
    probe.remove();
    let lines = 0;
    let on = false;
    for (let x = 0; x < image.width; x++) {
      const drawn =
        Math.abs(data[x * 4] - page[0]) +
          Math.abs(data[x * 4 + 1] - page[1]) +
          Math.abs(data[x * 4 + 2] - page[2]) >
        120;
      if (drawn && !on) lines += 1;
      on = drawn;
    }
    return lines;
  }, png.toString("base64"));
}

for (const theme of ["light", "dark"] as const) {
  test.describe(theme, () => {
    test.beforeEach(async ({ page, browserName }) => {
      test.skip(
        browserName !== "chromium",
        "forced colours are emulated in Chromium",
      );
      await page.emulateMedia({ forcedColors: "active", colorScheme: theme });
    });

    test("in forced colours a Button drawn by its fill has an edge, at rest and disabled (GAP-570)", async ({
      mount,
      page,
    }) => {
      await mount(<ForcedButtons theme={theme} />);
      const lines: Record<string, number> = {};
      for (const part of await page.locator("[data-part]").all())
        lines[(await part.getAttribute("data-part"))!] =
          await linesAcross(part);
      const each = (state: string) => ({
        [`default${state}`]: 2,
        [`secondary${state}`]: 2,
        [`destructive${state}`]: 2,
        [`subtle${state}`]: 2,
        [`outline${state}`]: 2,
        [`glass${state}`]: 2,
        [`success${state}`]: 2,
        [`icon${state}`]: 2,
        // Its halves' edges meet as one line.
        [`split${state}`]: 3,
        // Words alone in every mode: neither draws a fill or an edge.
        [`ghost${state}`]: 0,
        [`link${state}`]: 0,
      });
      expect(lines).toEqual({ ...each(""), ...each(", disabled") });
    });

    test("in forced colours a focused Button is ringed once (GAP-570)", async ({
      mount,
      page,
    }) => {
      await mount(<ForcedButtons theme={theme} />);
      const button = page.locator('[data-part="default"]');
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      expect(await linesAcross(button)).toBe(2);
      // The ring, 2 out from it, and not the edge it has at rest.
      await expect(button).toHaveCSS("outline-width", "2px");
      await expect(button).toHaveCSS("outline-offset", "2px");
    });

    test("in forced colours each field is one box, and focused has a ring round it (GAP-570)", async ({
      mount,
      page,
    }) => {
      const drawn: Record<string, unknown> = {};
      const wanted: Record<string, unknown> = {};
      for (const part of FIELDS) {
        const mounted = await mount(<ForcedField part={part} theme={theme} />);
        // The box is the input's, or the bar's or field's that holds it.
        const control = page.getByLabel("Field", { exact: true }).first();
        const box = control.locator(
          "xpath=ancestor-or-self::*[not(self::input) or @class][contains(@class,'border')][1]",
        );
        const at = (await box.count()) ? box : control;
        const rest = await linesAcross(at);
        await control.focus();
        const focused = await linesAcross(at);
        drawn[part] = { rest, focused };
        wanted[part] = { rest: 2, focused: 4 };
        await mounted.unmount();
      }
      expect(drawn).toEqual(wanted);
    });
  });
}
