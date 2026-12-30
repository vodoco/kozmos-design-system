import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import { SelectTables } from "./TableSelect.fixture";

// GAP-601: a selectable Table's checkbox stands 16 before its row's first
// words, as on the phones, however wide the table is.

/** From the table's edge to the box, and from the box to the next words. */
const spacesOf = (row: Locator) =>
  row.evaluate((element) => {
    const rtl = getComputedStyle(element).direction === "rtl";
    const box = element
      .querySelector("[role=checkbox]")!
      .getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(element.children[1]);
    const words = range.getBoundingClientRect();
    const line = element.getBoundingClientRect();
    return rtl
      ? { before: line.right - box.right, after: box.left - words.right }
      : { before: box.left - line.left, after: words.left - box.right };
  });
const rows = (page: Page) => page.getByTestId("select").locator("tr");

for (const dir of ["ltr", "rtl"] as const)
  for (const width of [343, 734, 1246])
    test(`${dir}, ${width} wide: the box is 16 in, and 16 before the words (GAP-601)`, async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width: 1280, height: 600 });
      await mount(<SelectTables width={width} dir={dir} />);
      await expect(rows(page)).toHaveCount(3);
      for (const row of await rows(page).all()) {
        const { before, after } = await spacesOf(row);
        expect(before).toBeCloseTo(16, 0);
        expect(after).toBeCloseTo(16, 0);
      }
    });

for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: a column's header starts where its words start (GAP-601)`, async ({
    mount,
    page,
  }) => {
    await mount(<SelectTables width={734} dir={dir} />);
    await expect(rows(page)).toHaveCount(3);
    const starts = await rows(page).evaluateAll(
      (all, rtl) =>
        all.map((row) =>
          [1, 2].map((at) => {
            const range = document.createRange();
            range.selectNodeContents(row.children[at]);
            const words = range.getBoundingClientRect();
            return Math.round(rtl ? words.right : words.left);
          }),
        ),
      dir === "rtl",
    );
    expect(starts).toHaveLength(3);
    expect(starts[0]).toEqual(starts[1]);
    expect(starts[0]).toEqual(starts[2]);
  });

for (const [how, column] of [
  ["class", { className: "w-20" }],
  ["style", { style: { width: 80 } }],
] as const)
  test(`a width an app gives the checkbox's column by ${how} wins (GAP-601)`, async ({
    mount,
    page,
  }) => {
    await mount(<SelectTables width={734} column={column} />);
    const head = page.getByTestId("select").locator("th").first();
    expect((await head.boundingBox())!.width).toBeCloseTo(80, 0);
  });

test("an app's own checkbox with words keeps its share of the row (GAP-601)", async ({
  mount,
  page,
}) => {
  await mount(<SelectTables width={734} />);
  const label = page.getByText("Open on Sundays");
  const one = await label.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    return range.getClientRects().length;
  });
  expect(one).toBe(1);
  const cell = page.getByTestId("own").locator("td").first();
  expect((await cell.boundingBox())!.width).toBeGreaterThan(200);
});
