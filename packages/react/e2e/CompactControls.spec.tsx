import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { CompactControls } from "./CompactControls.fixture";

// GAP-146: in compact density these follow the sizes the buttons and fields
// beside them have there. On touch each is as it was.

const height = async (target: Locator) => {
  const { top, bottom } = await boxOf(target);
  return bottom - top;
};

const SIZES = {
  touch: {
    segments: { sm: [44, 52], default: [44, 52], lg: [48, 56] },
    code: 44,
    star: 44,
    row: 44,
    close: 44,
  },
  compact: {
    segments: { sm: [28, 36], default: [32, 40], lg: [40, 48] },
    code: 40,
    star: 32,
    row: 32,
    close: 32,
  },
} as const;

for (const density of ["touch", "compact"] as const)
  test(`controls take the density's sizes, ${density} (GAP-146)`, async ({
    mount,
    page,
  }) => {
    await mount(<CompactControls density={density} />);
    const close = page.getByRole("dialog").getByRole("button");
    await expect(close).toBeVisible();
    const size = SIZES[density];
    for (const [name, [segment, track]] of Object.entries(size.segments)) {
      const control = page.getByTestId(`segmented-${name}`);
      expect(await height(control), `${name} track`).toBe(track);
      expect(
        await height(control.getByRole("radio").first()),
        `${name} segment`,
      ).toBe(segment);
    }
    const code = await boxOf(page.getByRole("textbox").first());
    expect([code.right - code.left, code.bottom - code.top]).toEqual([
      size.code,
      size.code,
    ]);
    const star = page.getByTestId("rating").getByRole("radio").first();
    expect(await height(star)).toBe(size.star);
    expect(await height(star.locator("svg"))).toBe(24);
    for (const [id, role] of [
      ["checks", "checkbox"],
      ["radios", "radio"],
      ["switches", "switch"],
    ] as const) {
      const row = page.getByTestId(id).getByRole(role).first();
      expect(
        await row.evaluate((node) => {
          const label = node.closest("div")!;
          return label.getBoundingClientRect().height;
        }),
        id,
      ).toBe(size.row);
    }
    expect(await height(close)).toBe(size.close);
    // Its cross stays level with the sheet's title, once the sheet is still:
    // within the 1 that the title's own box is off its line.
    const offset = await page.getByRole("dialog").evaluate(async (sheet) => {
      await Promise.all(
        sheet.getAnimations({ subtree: true }).map((a) => a.finished),
      );
      const middle = (node: Element) => {
        const { top, bottom } = node.getBoundingClientRect();
        return (top + bottom) / 2;
      };
      return Math.abs(
        middle(sheet.querySelector("button")!) -
          middle(sheet.querySelector("h2")!),
      );
    });
    expect(offset).toBeLessThanOrEqual(1);
  });
