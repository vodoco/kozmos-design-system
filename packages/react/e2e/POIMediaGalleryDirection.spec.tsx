import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { POIMediaGalleryInDirection } from "./POIMediaGalleryDirection.fixture";

// WebKit remembers the photo a strip is snapped to by its count from the
// left: turned round, the gallery went to its last photo, and said so.
test("the gallery keeps its photo when the page is turned round (GAP-587)", async ({
  mount,
}) => {
  const changes: number[] = [];
  const component = await mount(
    <POIMediaGalleryInDirection
      onActiveIndexChange={(index) => changes.push(index)}
    />,
  );
  const list = component.locator(".kozmos-poi-gallery-list");
  const shown = () =>
    list.evaluate((strip) => {
      const box = strip.getBoundingClientRect();
      const rtl = getComputedStyle(strip).direction === "rtl";
      return [...strip.children].findIndex((item) => {
        const own = item.getBoundingClientRect();
        return (
          Math.abs(rtl ? own.right - box.right : own.left - box.left) <= 1.5
        );
      });
    });
  expect(await shown()).toBe(0);
  for (const dir of ["rtl", "ltr", "rtl"]) {
    await list.evaluate((strip, dir) => {
      strip.closest("[data-testid=turned]")!.setAttribute("dir", dir);
    }, dir);
    await expect(list).toHaveCSS("direction", dir);
    // It would leave a frame or two after the turn.
    await list.evaluate(
      () =>
        new Promise<void>((resolve) => {
          let frames = 10;
          const next = () =>
            frames-- ? requestAnimationFrame(next) : resolve();
          next();
        }),
    );
    expect(await shown(), `turned to ${dir}`).toBe(0);
  }
  expect(changes).toEqual([]);
  await expect(component.getByText("Photo 1 of 3")).toBeVisible();
});
