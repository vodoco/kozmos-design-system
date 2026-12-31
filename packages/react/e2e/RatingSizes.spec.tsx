import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { SmallRatings } from "./RatingSizes.fixture";

// GAP-507: a small Rating's options are as large as a small IconButton, 44 on
// touch and 28 compact, its marks 16, and the arrow keys go the way the
// thumbs are seen.

const sizeOf = async (target: Locator) => {
  const { left, right, top, bottom } = await boxOf(target);
  return [right - left, bottom - top];
};

for (const [density, side] of [
  ["touch", 44],
  ["compact", 28],
] as const)
  test(`a small Rating is a small IconButton's size, ${density} (GAP-507)`, async ({
    mount,
    page,
  }) => {
    await mount(<SmallRatings density={density} />);
    expect(await sizeOf(page.getByTestId("icon-button"))).toEqual([side, side]);
    for (const id of ["thumbs", "stars"]) {
      const options = page.getByTestId(id).getByRole("radio");
      const boxes = [];
      for (const option of await options.all()) {
        expect(await sizeOf(option), id).toEqual([side, side]);
        expect(await sizeOf(option.locator("svg")), id).toEqual([16, 16]);
        boxes.push(await boxOf(option));
      }
      // No two options meet.
      boxes.slice(1).forEach((box, at) => {
        expect(box.left, id).toBeGreaterThanOrEqual(boxes[at].right);
      });
    }
    expect(
      await sizeOf(page.getByTestId("thumbs").locator("span").first()),
    ).toEqual([28, 28]);
    // The one with no size is an IconButton of no size's, its mark 24.
    const regular = density === "touch" ? 44 : 32;
    const plain = page.getByTestId("plain").getByRole("radio").first();
    expect(await sizeOf(plain)).toEqual([regular, regular]);
    expect(await sizeOf(plain.locator("svg"))).toEqual([24, 24]);
  });

for (const dir of ["ltr", "rtl"] as const)
  test(`the arrow keys go the way the thumbs are seen, up first, ${dir} (GAP-507)`, async ({
    mount,
    page,
  }) => {
    await mount(<SmallRatings density="touch" dir={dir} />);
    const [up, down] = await page
      .getByTestId("thumbs")
      .getByRole("radio")
      .all();
    const value = page.getByTestId("value");
    await expect(up).toHaveAccessibleName("Good");
    const seen = (await boxOf(up)).left < (await boxOf(down)).left;
    expect(seen).toBe(dir === "ltr");
    await up.focus();
    await page.keyboard.press("Space");
    await expect(value).toHaveText("2");
    // Toward the side down is drawn on, whichever it is.
    await page.keyboard.press(seen ? "ArrowRight" : "ArrowLeft");
    await expect(down).toBeFocused();
    await expect(value).toHaveText("1");
    await page.keyboard.press(seen ? "ArrowLeft" : "ArrowRight");
    await expect(up).toBeFocused();
    await expect(value).toHaveText("2");
  });
