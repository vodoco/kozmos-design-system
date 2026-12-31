import { expect, test } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";

import { ToolbarTour } from "./MapEditToolbarTour.fixture";

/**
 * MapEditToolbar with a tour step on one item and its tooltip held open
 * (GAP-328): where the two stand, which jsdom cannot say.
 */
const REASON = "Select two areas to merge them";
const read = (page: Page, id: string) =>
  page.evaluate((item) => {
    const box = (element: Element | null | undefined) => {
      const { x, y, width, height } = element!.getBoundingClientRect();
      return { x, y, width, height, right: x + width, bottom: y + height };
    };
    return {
      item: box(document.querySelector(`[data-item="${item}"]`)),
      ring: box(document.querySelector(".kozmos-backdrop-ring")),
      card: box(document.querySelector(".kozmos-tour-step")),
    };
  }, id);
const settled = async (page: Page) => {
  await expect(page.locator(".kozmos-tour-step")).toBeVisible();
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((a) => a.finished.catch(() => 0))),
  );
};
/** The cut-out's room round what it lights, 8, and its ring, 2, on every side. */
const lights = async (page: Page, id: string) => {
  await expect
    .poll(async () => {
      const { item, ring } = await read(page, id);
      return [
        Math.round(item.x - ring.x),
        Math.round(ring.right - item.right),
        Math.round(item.y - ring.y),
        Math.round(ring.bottom - item.bottom),
      ];
    })
    .toEqual([10, 10, 10, 10]);
  const { item, card } = await read(page, id);
  expect(card.y).toBeGreaterThan(item.bottom);
};

for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: the step lights the item, and its reason stands over it`, async ({
    mount,
    page,
  }) => {
    await mount(<ToolbarTour dir={dir} />);
    await settled(page);
    await lights(page, "merge");
    const tip = page.locator("[data-side]", { hasText: REASON }).last();
    await expect(tip).toBeVisible();
    const over = (await tip.boundingBox())!;
    const { item, card } = await read(page, "merge");
    expect(over.y + over.height).toBeLessThanOrEqual(item.y);
    expect(card.y).toBeGreaterThan(over.y + over.height);
    expect(
      Math.abs(over.x + over.width / 2 - (item.x + item.width / 2)),
    ).toBeLessThan(2);
  });

test("on a narrow map the step lights More, and Merge's reason is not shown", async ({
  mount,
  page,
}) => {
  await mount(<ToolbarTour width={220} />);
  await settled(page);
  await lights(page, "more");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
});

// The tooltip is drawn over the step, so Escape reaches it first. It goes, and
// the next Escape is the step's: held open for good, it kept every one.
test("a reason shown after the step opened does not keep Escape from the step", async ({
  mount,
  page,
}) => {
  await mount(<ToolbarTour explainLater />);
  await settled(page);
  await page.getByRole("button", { name: "Why not now?" }).click();
  await expect(page.getByRole("tooltip")).toHaveText(REASON);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(page.locator(".kozmos-tour-step")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator(".kozmos-tour-step")).toHaveCount(0);
});
