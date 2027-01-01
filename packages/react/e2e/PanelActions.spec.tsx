import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { RouteOnAMap } from "./PanelActions.fixture";

/** Whether the middle of a part is what a finger there would press. */
const isOnTop = (part: Locator) =>
  part.evaluate((node) => {
    const { left, top, width, height } = node.getBoundingClientRect();
    const hit = document.elementFromPoint(left + width / 2, top + height / 2);
    return !!hit && node.contains(hit);
  });
const box = async (part: Locator) => (await part.boundingBox())!;

const PRESSED = {
  preview: ["Back", "Start"],
  setup: ["Continue"],
} as const;

// They stood under the panel's edge, 42 below the screen's on a phone on its
// side: a drag, or a scroll nobody was told of, before a route could start.
for (const part of ["preview", "setup"] as const)
  for (const [screen, width, height, presentation] of [
    ["a phone on its side", 874, 402, undefined],
    ["a small phone on its side", 667, 375, undefined],
    ["a phone on its side, in a sheet", 874, 402, "bottom"],
    ["the smallest phone on its side", 568, 320, undefined],
  ] as const)
    test(`${PRESSED[part].join(" and ")} can be pressed without a drag on ${screen}`, async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width, height });
      const component = await mount(
        <RouteOnAMap
          width={width}
          height={height}
          part={part}
          presentation={presentation}
        />,
      );
      const panel = component.getByRole("complementary", { name: "Route" });
      await expect(panel).toBeVisible();
      for (const name of PRESSED[part]) {
        const button = panel.getByRole("button", { name, exact: true });
        await expect.poll(() => isOnTop(button)).toBe(true);
        const [own, edge] = [await box(button), await box(panel)];
        const shell = await box(page.locator("[data-map-screen]"));
        // 16 above the panel's edge, as it ends when all of it fits.
        const under = edge.y + edge.height - own.y - own.height;
        expect(under).toBeGreaterThan(14);
        // And no more, or what scrolls under it shows below it.
        expect(under).toBeLessThan(19);
        expect(edge.y + edge.height).toBeLessThanOrEqual(
          shell.y + shell.height + 0.5,
        );
      }
    });

test("what is under a route's buttons scrolls clear of them", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 874, height: 402 });
  const component = await mount(
    <RouteOnAMap width={874} height={402} part="preview" />,
  );
  const start = component.getByRole("button", { name: "Start", exact: true });
  await expect.poll(() => isOnTop(start)).toBe(true);
  const alert = component.getByText(/The lift by the north entrance/);
  await alert.evaluate((node) =>
    node.closest("[data-kozmos-scroller]")!.scrollTo(0, 10_000),
  );
  const [notice, button] = [await box(alert), await box(start)];
  expect(notice.y + notice.height).toBeLessThanOrEqual(button.y - 16);
});

test("the keyboard's focus is never under them", async ({ mount, page }) => {
  await page.setViewportSize({ width: 874, height: 402 });
  const component = await mount(
    <RouteOnAMap width={874} height={402} part="setup" />,
  );
  const go = component.getByRole("button", { name: "Continue", exact: true });
  await expect.poll(() => isOnTop(go)).toBe(true);
  const clear = component.getByRole("button", { name: "Clear destination" });
  await clear.focus();
  await expect.poll(() => isOnTop(clear)).toBe(true);
});

test("a sheet put away shows where the route goes, not its buttons", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 760 });
  const component = await mount(
    <RouteOnAMap width={390} height={760} part="preview" detent="collapsed" />,
  );
  const name = component.getByRole("heading", { name: "Gallery" });
  await expect.poll(() => isOnTop(name)).toBe(true);
  expect(
    await isOnTop(
      component.getByRole("button", { name: "Start", exact: true }),
    ),
  ).toBe(false);
});

for (const [screen, width, height] of [
  ["a small phone on its side", 667, 375],
  ["a tablet", 834, 1194],
] as const) {
  test(`a sheet fitted to choosing the way is put away by its grip, and comes back, on ${screen}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width, height });
    const component = await mount(
      <RouteOnAMap
        width={width}
        height={height}
        part="preview"
        sizing="content"
      />,
    );
    const start = component.getByRole("button", { name: "Start", exact: true });
    const name = component.getByRole("heading", { name: "Gallery" });
    await expect.poll(() => isOnTop(start)).toBe(true);
    const grip = component.getByRole("slider", { name: "Panel height" });
    await grip.focus();
    await page.keyboard.press("Home");
    await expect.poll(() => isOnTop(start)).toBe(false);
    await expect.poll(() => isOnTop(name)).toBe(true);
    await page.keyboard.press("End");
    await expect.poll(() => isOnTop(start)).toBe(true);
  });
}
