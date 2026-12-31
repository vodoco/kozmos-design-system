import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import {
  BrowseBesideATabletsMap,
  BrowseGrid,
} from "./BrowseCategoriesPanel.fixture";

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
  const component = await mount(<BrowseBesideATabletsMap wordWidth={71} />);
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
  // A word no tile holds breaks inside its tile, on two lines at most.
  const long = await read("long");
  expect(long.lines).toBeGreaterThan(1);
  expect(long.label.height).toBeCloseTo(28, 0);
  expect(long.label.left).toBeGreaterThanOrEqual(long.tile.left - 0.1);
  expect(long.label.right).toBeLessThanOrEqual(long.tile.right + 0.1);
  // The next tile's name is still 8 away.
  const next = await read("gates");
  expect(next.tile.left - name.tile.right).toBeCloseTo(8, 1);
  expect(next.label.left - name.label.right).toBeGreaterThanOrEqual(8);
});
