import { expect, test } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";

import { BandTree } from "./TreeBandMark.fixture";

/** A selected band among open rows (GAP-329): what marks it, and where. */
const read = (component: Locator) =>
  component.evaluate((root) => {
    const rgb = (colour: string) =>
      (colour.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
    const light = (colour: string) => {
      const [r, g, b] = rgb(colour).map((channel) => {
        const c = channel / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const against = (a: string, b: string) => {
      const [high, low] = [light(a), light(b)].sort((x, y) => y - x);
      return (high + 0.05) / (low + 0.05);
    };
    const panel = root
      .querySelector('[data-testid="panel"]')!
      .getBoundingClientRect();
    const boxes = [...root.querySelectorAll<HTMLElement>("[data-tree-band]")];
    const open = getComputedStyle(boxes[0]).backgroundColor;
    return boxes.map((box) => {
      const mark = getComputedStyle(box, "::before");
      const drawn = mark.content !== "none";
      const at = box.getBoundingClientRect();
      return {
        name: box.textContent,
        height: at.height,
        reaches: at.left === panel.left && at.right === panel.right,
        mark: drawn
          ? {
              wide: parseFloat(mark.width),
              tall: parseFloat(mark.height),
              fromLeft: parseFloat(mark.left),
              fromRight: parseFloat(mark.right),
              onOpenRow: against(mark.backgroundColor, open),
              onItsBand: against(
                mark.backgroundColor,
                getComputedStyle(box).backgroundColor,
              ),
            }
          : null,
      };
    });
  });

for (const theme of ["light", "dark"] as const) {
  test(`${theme}: the selected row's mark stands 3:1 from an open row and its own band`, async ({
    mount,
  }) => {
    const rows = await read(await mount(<BandTree theme={theme} />));
    expect(rows.filter((row) => row.mark).map((row) => row.name)).toEqual([
      "Terminal B",
    ]);
    const { mark } = rows.find((row) => row.name === "Terminal B")!;
    expect(mark!.onOpenRow).toBeGreaterThanOrEqual(3);
    expect(mark!.onItsBand).toBeGreaterThanOrEqual(3);
    expect(mark!.wide).toBe(2);
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  test(`${dir}: the mark is at the row's start, at the panel's edge, and moves no row`, async ({
    mount,
  }) => {
    const component = await mount(<BandTree dir={dir} />);
    const rows = await read(component);
    const row = rows.find((each) => each.name === "Terminal B")!;
    expect(row.reaches).toBe(true);
    expect(row.mark![dir === "ltr" ? "fromLeft" : "fromRight"]).toBe(0);
    // Down the row, not over the divider's 1px, which a selected row leaves clear.
    expect(row.mark!.tall).toBe(row.height - 1);
    expect(new Set(rows.map((each) => each.height)).size).toBe(1);
  });
}

test("a pressed row takes the mark", async ({ mount, page }) => {
  const component = await mount(<BandTree />);
  await page.getByRole("treeitem", { name: "Level C1" }).click();
  const rows = await read(component);
  expect(rows.filter((row) => row.mark).map((row) => row.name)).toEqual([
    "Level C1",
  ]);
});
