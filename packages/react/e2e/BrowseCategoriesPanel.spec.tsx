import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { BrowseBesideAMap, BrowseGrid } from "./BrowseCategoriesPanel.fixture";

// The prototype's grid, measured on 2026-09-22: a CSS grid, row-gap 12px and
// column-gap 8px. The panel drew its rows 8 apart until then, as did Compose
// and Figma; SwiftUI drew 12.
test("the grid is four across 8 apart, its rows 12 apart", async ({
  mount,
}) => {
  const component = await mount(<BrowseGrid />);
  const tiles = component.locator("li");
  await expect(tiles).toHaveCount(8);
  const [first, second, fifth] = await Promise.all(
    [0, 1, 4].map((index) => tiles.nth(index).boundingBox()),
  );
  if (!first || !second || !fifth) throw new Error("a tile has no box");
  expect(second.y).toBeCloseTo(first.y, 1);
  expect(second.x - (first.x + first.width)).toBeCloseTo(8, 1);
  expect(fifth.x).toBeCloseTo(first.x, 1);
  expect(fifth.y - (first.y + first.height)).toBeCloseTo(12, 1);
});

// On an upright tablet the side panel is 350 wide and a tile 73.5. The tile
// kept 4 of it empty on each side, so its name had 65.5 and "Accessibility",
// 65.6 wide in a phone's own font, broke in two.
test("a name takes its tile's whole width before it breaks", async ({
  mount,
}) => {
  const component = await mount(<BrowseBesideAMap wordWidth={71} />);
  const read = (id: string) =>
    component
      .locator(`[data-category-id="${id}"]`)
      .evaluate((tile: HTMLElement) => {
        const label = tile.children[1] as HTMLElement;
        const words = document.createRange();
        words.selectNodeContents(label);
        const lines = new Set(
          [...words.getClientRects()].map((line) => Math.round(line.top)),
        );
        return {
          tile: tile.getBoundingClientRect(),
          label: label.getBoundingClientRect(),
          lines: lines.size,
        };
      });
  const name = await read("accessibility");
  expect(name.tile.width).toBeCloseTo(73.5, 1);
  expect(name.lines).toBe(1);
  // A word no tile holds breaks 3 past its tile at most, on two lines at most.
  const long = await read("long");
  expect(long.lines).toBeGreaterThan(1);
  expect(long.label.height).toBeCloseTo(28, 0);
  expect(long.label.left).toBeGreaterThanOrEqual(long.tile.left - 3.1);
  expect(long.label.right).toBeLessThanOrEqual(long.tile.right + 3.1);
  // The next tile's name is still 8 away.
  const next = await read("gates");
  expect(next.tile.left - name.tile.right).toBeCloseTo(8, 1);
  expect(next.label.left - name.label.right).toBeGreaterThanOrEqual(8);
});

// Narrower still, "Accessibility" at 65.6 and "Food & drink" at 66.9 are wider
// than a tile: in the side panel of a phone on its side, 312 wide at 667 by 375
// and 304 at 640 by 360, and in the sheet of an upright phone 320 wide. A name
// reaches 3 into the 8 between two tiles before it breaks. The widths given are
// inside the panel's hairlines.
for (const [where, width, tile] of [
  ["a small phone on its side", 310, 63.5],
  ["the smallest phone on its side", 302, 61.5],
  ["an upright phone 320 wide", 318, 65.5],
] as const)
  test(`a name stays whole beside or under the map of ${where}`, async ({
    mount,
  }) => {
    const component = await mount(
      <BrowseBesideAMap wordWidth={66.9} width={width} />,
    );
    const [name, next] = await Promise.all(
      ["accessibility", "gates"].map((id) =>
        component
          .locator(`[data-category-id="${id}"]`)
          .evaluate((node: HTMLElement) => {
            const label = node.children[1] as HTMLElement;
            const words = document.createRange();
            words.selectNodeContents(label);
            const lines = [...words.getClientRects()];
            return {
              tile: node.getBoundingClientRect(),
              label: label.getBoundingClientRect(),
              lines: new Set(lines.map((line) => Math.round(line.top))).size,
            };
          }),
      ),
    );
    expect(name!.tile.width).toBeCloseTo(tile, 1);
    expect(name!.lines).toBe(1);
    // As far over one side as the other, and clear of the next name.
    expect(name!.tile.left - name!.label.left).toBeCloseTo(
      name!.label.right - name!.tile.right,
      1,
    );
    expect(next!.label.left - name!.label.right).toBeGreaterThanOrEqual(2);
    // Past the outer tile it stays in the panel, which never scrolls sideways.
    expect(
      await component
        .locator('[data-category-id="accessibility"]')
        .evaluate((node) => {
          for (let e = node.parentElement; e; e = e.parentElement)
            if (
              getComputedStyle(e).overflowX !== "visible" &&
              e.scrollWidth > e.clientWidth
            )
              return `${e.tagName} ${e.scrollWidth} in ${e.clientWidth}`;
          return "";
        }),
    ).toBe("");
  });
