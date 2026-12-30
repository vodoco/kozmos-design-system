import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { boxOf } from "./drawn";
import { MetaBelowTree } from "./TreeRows.fixture";

// A Tree's rows as a browser lays them out: what jsdom cannot measure.

for (const [density, words] of [
  ["default", 52],
  ["compact", 48],
] as const) {
  test(`a meta line stands one step, 4, under its name, ${density} (GAP-505)`, async ({
    mount,
  }) => {
    const look = await mount(<MetaBelowTree density={density} />);
    for (const id of ["tag", "words"]) {
      const column = look.locator(
        `[data-tree-id=${id}] [data-tree-meta-placement=below]`,
      );
      const name = await boxOf(column.locator("> :first-child"));
      const meta = await boxOf(column.locator("> :last-child"));
      expect(meta.top - name.bottom, id).toBe(4);
      // The name keeps its own line of 20, and what is under it starts there.
      expect(name.bottom - name.top, id).toBe(20);
      expect(meta.left, id).toBe(name.left);
    }
    // A row with no meta is as tall as it was.
    const plain = await boxOf(look.locator("[data-tree-id=none]"));
    expect(plain.bottom - plain.top).toBe(density === "compact" ? 32 : 40);
    // What a virtualised tree reckons a row is before it is drawn
    // (treeVirtualOffsets, held to the same two figures in Tree's tests).
    const row = await boxOf(look.locator("[data-tree-id=words]"));
    expect(row.bottom - row.top).toBe(words);
  });
}
