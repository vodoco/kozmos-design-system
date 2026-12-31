import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { DenseTables } from "./TableDensity.fixture";

// GAP-503: a Table's density, its own or the one it is in.

const heightOf = async (target: Locator) => {
  const { top, bottom } = await boxOf(target);
  return bottom - top;
};
const read = async (page: Page) => {
  const table = (id: string) => page.getByTestId(id);
  const row = (id: string, at: number) => table(id).locator("tbody tr").nth(at);
  return {
    header: await heightOf(table("words").locator("th").first()),
    words: await heightOf(row("words", 0).locator("td").first()),
    // An app's own padding on a cell still wins.
    own: await heightOf(row("words", 1).locator("td").first()),
    selectable: await heightOf(row("controls", 0).locator("td").first()),
    controlsHeader: await heightOf(table("controls").locator("th").first()),
    side: await table("words")
      .locator("td")
      .first()
      .evaluate((cell) => getComputedStyle(cell).paddingInlineStart),
  };
};

// A cell holds its row's 1 of divider.
const roomy = {
  header: 48,
  words: 53,
  own: 28.5,
  selectable: 53,
  controlsHeader: 48,
  side: "16px",
};
const dense = {
  header: 36,
  words: 37,
  own: 28.5,
  selectable: 37,
  controlsHeader: 36,
  side: "16px",
};

for (const [name, props, expected] of [
  ["unset on touch, as it was", { provider: "touch" }, roomy],
  ["unset in a compact ThemeProvider", { provider: "compact" }, dense],
  [
    "unset in a compact DensityScope",
    { provider: "touch", scope: "compact" },
    dense,
  ],
  [
    "unset in a touch DensityScope in a compact provider",
    { provider: "compact", scope: "touch" },
    roomy,
  ],
  [
    "default in a compact ThemeProvider",
    { provider: "compact", density: "default" },
    roomy,
  ],
  [
    "compact on touch: its controls keep 44",
    { provider: "touch", density: "compact" },
    { ...dense, header: 44, selectable: 45, controlsHeader: 44 },
  ],
] as const)
  test(`a Table's rows, ${name} (GAP-503)`, async ({ mount, page }) => {
    await mount(<DenseTables {...props} />);
    const drawn = await read(page);
    // The last row draws no divider, so its cell's own is not in it.
    for (const [key, value] of Object.entries(expected))
      if (typeof value === "number")
        expect(drawn[key as "words"], key).toBeCloseTo(value, 0);
      else expect(drawn[key as "side"], key).toBe(value);
  });

test("on touch every control of a compact Table is pressed anywhere in its 44 (GAP-503)", async ({
  mount,
  page,
}) => {
  await mount(<DenseTables provider="touch" density="compact" />);
  const table = page.getByTestId("controls");
  for (const control of [
    ...(await table.getByRole("checkbox").all()),
    table.getByRole("button"),
  ]) {
    const hits = await control.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
      return [-21, 0, 21].map(
        (by) =>
          document
            .elementFromPoint(x, y + by)
            ?.closest("[role=checkbox], button") === el,
      );
    });
    expect(hits).toEqual([true, true, true]);
  }
});
