import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { LoadingMarks } from "./LoadingMark.fixture";

// While an IconButton or a FloatingActionButton loads, the spinner stands
// where its icon was, as on the phones. It was drawn before the icon, so both
// stood off the middle (GAP-594), and so did a Button of the size `icon`
// (GAP-600).

// A turning arc is another picture in every frame.
test.use({ contextOptions: { reducedMotion: "reduce" } });

/** The spinner's arc in its 16 box: radius 9 and a stroke of 2 in a 24. */
const ARC = (16 * 20) / 24;

/**
 * The box round what is drawn on a button's fill, from the button's picture,
 * in CSS pixels from its top left corner. Its edge and its count are left out:
 * read inside its middle 30, which a round button's edge stands clear of, with
 * the count taken away for the picture.
 */
async function inkOf(button: Locator) {
  const png = (
    await button.screenshot({
      style: "[data-slot=counter] { visibility: hidden !important }",
    })
  ).toString("base64");
  return button.evaluate(async (element, png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    const scale = image.width / element.getBoundingClientRect().width;
    const side = Math.round(30 * scale);
    const x0 = Math.round((image.width - side) / 2);
    const y0 = Math.round((image.height - side) / 2);
    const { data } = context.getImageData(x0, y0, side, side);
    let [left, top, right, bottom] = [side, side, -1, -1];
    for (let i = 0; i < data.length; i += 4) {
      const off = [0, 1, 2].reduce(
        (sum, c) => sum + Math.abs(data[i + c]! - data[c]!),
        0,
      );
      if (off < 60) continue;
      const x = (i / 4) % side;
      const y = Math.floor(i / 4 / side);
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x + 1);
      bottom = Math.max(bottom, y + 1);
    }
    return {
      width: (right - left) / scale,
      height: (bottom - top) / scale,
      x: ((left + right) / 2 - side / 2) / scale,
      y: ((top + bottom) / 2 - side / 2) / scale,
    };
  }, png);
}

const boxes = (button: Locator) =>
  button.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const count = element
      .querySelector("[data-slot=counter]")
      ?.getBoundingClientRect();
    return {
      button: [x, y, width, height],
      count: count && [count.x, count.y, count.width, count.height],
    };
  });

for (const { theme, dir, disabled } of [
  { theme: "light", dir: "ltr", disabled: false },
  { theme: "dark", dir: "rtl", disabled: false },
  { theme: "light", dir: "ltr", disabled: true },
] as const)
  test(`${theme}, ${dir}${disabled ? ", disabled too" : ""}: loading, the spinner stands alone in the middle, where the icon was (GAP-594)`, async ({
    mount,
  }) => {
    const component = await mount(
      <LoadingMarks theme={theme} dir={dir} disabled={disabled} />,
    );
    const buttons = component.locator("button");
    await expect(buttons).toHaveCount(26);
    const rest = new Map<string, Awaited<ReturnType<typeof boxes>>>();
    for (const button of await buttons.all())
      rest.set(
        (await button.getAttribute("data-testid"))!,
        await boxes(button),
      );
    await component.update(
      <LoadingMarks theme={theme} dir={dir} disabled={disabled} loading />,
    );
    await expect(component.locator(".kozmos-button-loader")).toHaveCount(26);
    const wrong: string[] = [];
    for (const [id, before] of rest) {
      const button = component.getByTestId(id);
      const ink = await inkOf(button);
      // Within the pixel an edge is drawn across.
      if (
        Math.abs(ink.x) > 1 ||
        Math.abs(ink.y) > 1 ||
        Math.abs(ink.width - ARC) > 1.5 ||
        Math.abs(ink.height - ARC) > 1.5
      )
        wrong.push(`${id}: ${JSON.stringify(ink)}`);
      const after = await boxes(button);
      if (JSON.stringify(after) !== JSON.stringify(before))
        wrong.push(
          `${id}: from ${JSON.stringify(before)} to ${JSON.stringify(after)}`,
        );
      await expect(button, `${id}: its name`).toHaveAccessibleName(
        id.endsWith("a count")
          ? "Help, 3"
          : id.endsWith("a letter")
            ? "i"
            : "Help",
      );
    }
    expect(wrong, `one mark, ${ARC} wide, in the middle`).toEqual([]);
  });
