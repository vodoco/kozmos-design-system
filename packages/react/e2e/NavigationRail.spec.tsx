import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { BadgedRail } from "./NavigationRail.fixture";

// GAP-504: a rail item's badge hangs from its icon's corner. The icon stays
// the thing that is seen: whatever the count, the same 8 by 8 of its 24 is
// under it, and the longest count keeps inside the rail, clear of a selected
// item's bar.

const mark = (item: Locator) =>
  item.locator('[data-slot="navigation-item-mark"]');

for (const dir of ["ltr", "rtl"] as const)
  for (const fontFamily of [undefined, "Verdana"])
    test(`a count covers one corner of the icon, 3, 12 or 99+, and keeps in its rail, ${dir}, ${fontFamily ?? "the app's font"}`, async ({
      mount,
      page,
    }) => {
      await mount(<BadgedRail dir={dir} fontFamily={fontFamily} />);
      const rail = await boxOf(page.getByRole("navigation"));
      const plain = await boxOf(page.getByTestId("none"));
      const widths: number[] = [];
      for (const id of ["one", "two", "three"]) {
        const item = page.getByTestId(id);
        const icon = await boxOf(item.locator("svg"));
        const count = await boxOf(mark(item));
        const over = {
          x: dir === "ltr" ? icon.right - count.left : count.right - icon.left,
          y: count.bottom - icon.top,
        };
        expect(over.x, id).toBeCloseTo(8, 1);
        expect(over.y, id).toBeCloseTo(8, 1);
        // 1 the rail's edge, 2 a selected item's bar.
        const clear =
          dir === "ltr" ? rail.right - count.right : count.left - rail.left;
        expect(clear, id).toBeGreaterThanOrEqual(3);
        expect(count.bottom - count.top, id).toBe(18);
        widths.push(count.right - count.left);
        // The item is as tall as one with no badge.
        const box = await boxOf(item);
        expect(box.bottom - box.top, id).toBe(plain.bottom - plain.top);
        expect(count.top, id).toBeGreaterThan(box.top);
      }
      expect(widths[0]).toBe(18);
      expect(widths[1]).toBeGreaterThan(widths[0]);
      expect(widths[2]).toBeGreaterThan(widths[1]);
    });

test("a dot is 8, on the icon's corner, and is read in words", async ({
  mount,
  page,
}) => {
  await mount(<BadgedRail />);
  const item = page.getByTestId("dot");
  const icon = await boxOf(item.locator("svg"));
  const dot = await boxOf(mark(item));
  expect(dot.right - dot.left).toBe(8);
  expect(dot.right - icon.right).toBeCloseTo(2, 1);
  expect(icon.top - dot.top).toBeCloseTo(2, 1);
  await expect(item).toHaveAccessibleName(/^Alerts ?, New reply$/);
  await expect(page.getByTestId("three")).toHaveAccessibleName(
    /^Alerts ?, 99\+$/,
  );
  await expect(page.getByTestId("none")).toHaveAccessibleName("Alerts");
});

test("forced colours keep a count outlined and a dot filled", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  await mount(<BadgedRail />);
  const read = (id: string) =>
    mark(page.getByTestId(id)).evaluate((el) => {
      const style = getComputedStyle(el);
      const text = document.createElement("i");
      text.style.color = "CanvasText";
      document.body.append(text);
      const canvasText = getComputedStyle(text).color;
      text.remove();
      return {
        outlined: style.outlineStyle === "solid" && style.outlineWidth,
        filled: style.backgroundColor === canvasText,
      };
    });
  expect(await read("three")).toEqual({ outlined: "1px", filled: false });
  expect(await read("dot")).toEqual({ outlined: "1px", filled: true });
});
