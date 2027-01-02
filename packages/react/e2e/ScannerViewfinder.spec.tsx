import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, type Rgb } from "./drawn";
import { Scan } from "./ScannerViewfinder.fixture";
import { leastBehind, standing, stands } from "./viewfinder";

// GAP-241: a viewfinder's frame, where it stands, what it dims, and that
// nothing meets on the smallest phone.

const part = (page: Page) => page.getByTestId("scan");
const WHITE: Rgb = [255, 255, 255];
// 45% black over white, which is what a white wall is dimmed to.
const DIMMED: Rgb = [140, 140, 140];

for (const theme of ["light", "dark"] as const)
  test(`the picture is dimmed but for a square of 250, corner 24, edge 3, ${theme}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mount(<Scan theme={theme} />);
    const { square } = await standing(part(page));
    expect([square.width, square.height]).toEqual([250, 250]);
    expect((square.left + square.right) / 2).toBe(195);
    // The picture fills the part, cut and never squeezed.
    const feed = page.getByTestId("feed");
    expect(await boxOf(feed)).toEqual(await boxOf(part(page)));
    await expect(feed).toHaveCSS("object-fit", "cover");
    // The clear picture and its edge are white both: the corner tells them
    // from the dimming, and the marked square's edge below its width.
    const { left, right, top, bottom } = square;
    const [inside, edge, beyond, corner, rounded, foot, side] = await coloursAt(
      part(page),
      [
        [left + 20, top + 60],
        [left - 2, top + 125],
        [left - 5, top + 125],
        [left + 1, top + 1],
        [left + 9, top + 9],
        [195, bottom + 20],
        [right + 40, top + 125],
      ],
    );
    for (const clear of [inside, edge, rounded])
      expect(apart(clear, WHITE)).toBeLessThan(6);
    for (const dim of [beyond, corner, foot, side])
      expect(apart(dim, DIMMED)).toBeLessThan(6);
  });

test("the square stands a little above the middle, and a new hint leaves it there", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mount(<Scan />);
  const before = await standing(part(page));
  const centre = (before.square.top + before.square.bottom) / 2 / 844;
  expect(centre).toBeGreaterThan(0.41);
  expect(centre).toBeLessThan(0.45);
  await page.getByRole("button", { name: "Enter a code instead" }).click();
  await expect(page.getByRole("status")).toHaveText("Code found.");
  const after = await standing(part(page));
  expect(after.card.height).toBeLessThan(before.card.height);
  expect(after.square).toEqual(before.square);
});

for (const [width, height, size] of [
  [320, 568, 250],
  [375, 667, 250],
  [1024, 1366, 250],
] as const)
  test(`nothing meets at ${width} by ${height}`, async ({ mount, page }) => {
    await page.setViewportSize({ width, height });
    await mount(<Scan />);
    const { close, title, square, card } = await standing(part(page));
    expect([close.width, close.height]).toEqual([44, 44]);
    expect([close.left, close.top]).toEqual([16, 16]);
    expect(title.left).toBe(close.right + 12);
    expect(square.width).toBeGreaterThanOrEqual(size);
    expect(square.width).toBeCloseTo(square.height, 1);
    expect(square.top - 3).toBeGreaterThanOrEqual(close.bottom + 15);
    expect(card.top).toBeGreaterThanOrEqual(square.bottom + 3 + 15);
    expect(card.bottom).toBe(height - 16);
    expect(card.width).toBe(Math.min(width - 32, 448));
    expect((card.left + card.right) / 2).toBe(width / 2);
    expect(await stands(page)).toBe(true);
  });

test("a title of several lines leaves the close in its corner", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mount(<Scan title="Scan the code on the wall beside the lift" />);
  const { close, title } = await standing(part(page));
  expect(title.height).toBeGreaterThan(50);
  expect([close.left, close.top]).toEqual([16, 16]);
  expect(title.top).toBe(16);
});

for (const [width, height, size, column] of [
  [740, 360, 250, 210],
  [667, 375, 237, 180],
  [932, 430, 250, 306],
] as const)
  for (const dir of ["ltr", "rtl"] as const)
    test(`on a phone's side, ${width} by ${height}, the card stands beside the square, ${dir}`, async ({
      mount,
      page,
    }) => {
      await page.setViewportSize({ width, height });
      await mount(<Scan dir={dir} />);
      const { close, title, square, card } = await standing(part(page));
      expect(square.width).toBeCloseTo(size, 1);
      expect(square.height).toBeCloseTo(size, 1);
      expect((square.left + square.right) / 2).toBeCloseTo(width / 2, 1);
      expect((square.top + square.bottom) / 2).toBeCloseTo(height / 2, 1);
      const ltr = dir === "ltr";
      expect(close.top).toBe(16);
      expect(ltr ? close.left : width - close.right).toBe(16);
      expect(ltr ? width - card.right : card.left).toBe(16);
      expect(card.width).toBeCloseTo(column, 1);
      expect((card.top + card.bottom) / 2).toBeCloseTo(height / 2, 0);
      for (const [before, after] of ltr
        ? [
            [title, square],
            [square, card],
          ]
        : [
            [card, square],
            [square, title],
          ])
        expect(after.left - before.right).toBeGreaterThanOrEqual(18.9);
      expect(await stands(page)).toBe(true);
    });

test("in a narrow box on a phone's side it stands as in a window that narrow", async ({
  mount,
  page,
}) => {
  // A dialog's width: three columns left the square no room at all.
  await page.setViewportSize({ width: 590, height: 390 });
  const view = await mount(<Scan box={400} />);
  const narrow = await standing(part(page));
  expect(narrow.square.width).toBeGreaterThanOrEqual(90);
  await page.setViewportSize({ width: 844, height: 390 });
  await view.update(<Scan box={400} />);
  expect(await standing(part(page))).toEqual(narrow);
});

test("words too long for the window scroll into it, and none is lost", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 256 });
  await mount(<Scan />);
  const { square } = await standing(part(page));
  expect(square.height).toBeGreaterThanOrEqual(90);
  const link = page.getByRole("button", { name: "Enter a code instead" });
  await expect(link).not.toBeInViewport({ ratio: 1 });
  await link.focus();
  await expect(link).toBeInViewport({ ratio: 1 });
  await link.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Code found.");
});

test("right to left, the close button is at the right and the title at its left", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mount(<Scan dir="rtl" />);
  const { close, title, square } = await standing(part(page));
  expect(close.right).toBe(304);
  expect(title.right).toBe(close.left - 12);
  expect((square.left + square.right) / 2).toBe(160);
});

for (const theme of ["light", "dark"] as const) {
  test(`the title keeps 4.5:1 over a white wall, ${theme}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await mount(<Scan theme={theme} />);
    const title = page.getByRole("heading");
    await expect(title).toHaveCSS("color", "rgb(255, 255, 255)");
    expect(await leastBehind(title)).toBeGreaterThanOrEqual(4.5);
  });

  test(`a code is read: a green edge and a tick in the middle, ${theme}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mount(<Scan theme={theme} />);
    await page.getByRole("button", { name: "Enter a code instead" }).click();
    const square = page.getByRole("img", { name: /square/ });
    await expect(square).toHaveCSS("outline-color", "rgb(40, 204, 122)");
    await expect(square).toHaveCSS("outline-width", "3px");
    const box = await boxOf(square);
    const mark = await boxOf(square.locator("span"));
    const tick = await boxOf(square.locator("svg"));
    expect([mark.width, mark.height]).toEqual([56, 56]);
    expect([tick.width, tick.height]).toEqual([32, 32]);
    for (const drawn of [mark, tick]) {
      expect((drawn.left + drawn.right) / 2).toBe((box.left + box.right) / 2);
      expect((drawn.top + drawn.bottom) / 2).toBe((box.top + box.bottom) / 2);
    }
  });
}

test("a reader meets the title, the square, the hint and one way on", async ({
  mount,
  page,
}) => {
  await mount(<Scan />);
  await expect(page.locator("#root")).toMatchAriaSnapshot(`
    - button "Close the scanner"
    - heading "Scan a code" [level=1]
    - img "Hold the code inside the square"
    - status: Point the camera at the code on the wall, and hold it inside the square.
    - button "Enter a code instead"
  `);
});

test("the square has an edge in forced colours, where nothing is dimmed", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(browserName === "webkit", "WebKit has no forced colours");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ forcedColors: "active", colorScheme: "light" });
  await mount(<Scan />);
  const { square } = await standing(part(page));
  const [edge, inside] = await coloursAt(part(page), [
    [square.left - 2, square.top + 125],
    [square.left + 20, square.top + 60],
  ]);
  expect(apart(edge, inside)).toBeGreaterThan(300);
});
