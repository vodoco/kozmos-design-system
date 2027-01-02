import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { apart, boxOf, coloursAt, type Rgb } from "./drawn";
import { Photo } from "./CameraViewfinder.fixture";
import { leastBehind, standing, stands } from "./viewfinder";

// GAP-246: the scanner's frame with a square of 326 and a shutter under its
// card. ScannerViewfinder.spec.tsx reads what the two share.

const part = (page: Page) => page.getByTestId("photo");
const shutter = (page: Page) =>
  page.getByRole("button", { name: /photo$/ }).last();
const words = (page: Page) => page.getByText(/ the photo$/).last();
const WHITE: Rgb = [255, 255, 255];
const DIMMED: Rgb = [140, 140, 140];

for (const theme of ["light", "dark"] as const)
  test(`a square of 326, and a shutter of 72: a ring of 4 round a disc of 56, ${theme}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await mount(<Photo theme={theme} />);
    const { square } = await standing(part(page));
    expect([square.width, square.height]).toEqual([326, 326]);
    expect((square.left + square.right) / 2).toBe(195);
    const button = await boxOf(shutter(page));
    const disc = await boxOf(shutter(page).locator("span"));
    const said = await boxOf(words(page));
    expect([button.width, button.height]).toEqual([72, 72]);
    expect([disc.width, disc.height]).toEqual([56, 56]);
    expect((button.left + button.right) / 2).toBeCloseTo(195, 1);
    expect(disc.left - button.left).toBe(8);
    expect(said.top - button.bottom).toBe(8);
    expect((said.left + said.right) / 2).toBeCloseTo(195, 0);
    // The ring, the gap the picture shows through, the disc, and no box.
    const across = await coloursAt(
      part(page),
      [2, 6, 12, 36].map((x) => [button.left + x, button.top + 36]),
    );
    for (const [n, white] of [true, false, true, true].entries())
      expect(apart(across[n], white ? WHITE : DIMMED), `${n}`).toBeLessThan(12);
    const [corner] = await coloursAt(part(page), [
      [button.left + 3, button.top + 3],
    ]);
    expect(apart(corner, DIMMED)).toBeLessThan(6);
    // The same under a pointer: no fill of a button's own.
    await shutter(page).hover();
    await page.waitForTimeout(300);
    const [gap] = await coloursAt(part(page), [
      [button.left + 6, button.top + 36],
    ]);
    expect(apart(gap, DIMMED)).toBeLessThan(12);
  });

for (const [width, height, size] of [
  [320, 568, 240],
  [360, 640, 316],
  [375, 667, 326],
  [1024, 1366, 326],
] as const)
  test(`nothing meets at ${width} by ${height}`, async ({ mount, page }) => {
    await page.setViewportSize({ width, height });
    await mount(<Photo />);
    const { close, square, card } = await standing(part(page));
    const button = await boxOf(shutter(page));
    const said = await boxOf(words(page));
    expect(square.width).toBeGreaterThan(size - 0.1);
    expect(square.width).toBeLessThanOrEqual(Math.min(326, width - 38));
    expect(square.width).toBeCloseTo(square.height, 1);
    expect(square.top - 3).toBeGreaterThanOrEqual(close.bottom + 15);
    expect(card.top).toBeGreaterThanOrEqual(square.bottom + 3 + 15);
    expect(button.top).toBe(card.bottom + 12);
    expect(said.bottom).toBe(height - 16);
    expect(await stands(page)).toBe(true);
  });

for (const [width, height, size] of [
  [740, 360, 310],
  [667, 375, 237],
  [932, 430, 326],
] as const)
  test(`on a phone's side, ${width} by ${height}, the shutter stands beside the square`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await mount(<Photo />);
    const { title, square, card } = await standing(part(page));
    const button = await boxOf(shutter(page));
    const said = await boxOf(words(page));
    expect(square.width).toBeCloseTo(size, 1);
    expect(square.height).toBeCloseTo(size, 1);
    expect((square.top + square.bottom) / 2).toBeCloseTo(height / 2, 1);
    expect(title.right).toBeLessThanOrEqual(square.left - 18.9);
    expect(card.left).toBeGreaterThanOrEqual(square.right + 18.9);
    expect(button.top).toBeCloseTo(card.bottom + 12, 1);
    expect((button.left + button.right) / 2).toBeCloseTo(
      (card.left + card.right) / 2,
      1,
    );
    // The card, the shutter and its words, in the middle of the window.
    expect((card.top + said.bottom) / 2).toBeCloseTo(height / 2, 0);
    expect(await stands(page)).toBe(true);
  });

test("in a narrow box on a phone's side it stands as in a window that narrow", async ({
  mount,
  page,
}) => {
  // A dialog's width: three columns left the square no room at all.
  await page.setViewportSize({ width: 590, height: 390 });
  const view = await mount(<Photo box={400} />);
  const narrow = await standing(part(page));
  expect(narrow.square.width).toBeGreaterThanOrEqual(90);
  await page.setViewportSize({ width: 844, height: 390 });
  await view.update(<Photo box={400} />);
  expect(await standing(part(page))).toEqual(narrow);
});

test("in a window too low for its words it scrolls to the shutter", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 640, height: 240 });
  await mount(<Photo />);
  expect(await stands(page)).toBe(false);
  await shutter(page).focus();
  await expect(shutter(page)).toBeInViewport({ ratio: 1 });
  await words(page).scrollIntoViewIfNeeded();
  await expect(words(page)).toBeInViewport({ ratio: 1 });
});

for (const theme of ["light", "dark"] as const)
  test(`the shutter's words keep 4.5:1 over a white wall, ${theme}`, async ({
    mount,
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 568 });
    await mount(<Photo theme={theme} />);
    await expect(words(page)).toHaveCSS("color", "rgb(255, 255, 255)");
    expect(await leastBehind(words(page))).toBeGreaterThanOrEqual(4.5);
  });

test("busy: an arc of 32 turns on the disc, one press is heard, focus stays", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mount(<Photo />);
  const before = await standing(part(page));
  await shutter(page).focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Space");
  await expect(part(page)).toHaveAttribute("data-asked", "1");
  await expect(shutter(page)).toHaveAccessibleName("Taking the photo");
  await expect(shutter(page)).toHaveAttribute("aria-busy", "true");
  await expect(shutter(page)).toBeFocused();
  const button = await boxOf(shutter(page));
  const arc = shutter(page).locator("svg");
  await expect(arc).toHaveCSS("width", "32px");
  await expect(arc).toHaveCSS("color", "rgba(0, 0, 0, 0.5)");
  const { left, right } = await boxOf(shutter(page).locator("span"));
  expect((left + right) / 2).toBe((button.left + button.right) / 2);
  expect(await arc.evaluate((svg) => svg.getAnimations().length)).toBe(1);
  expect((await standing(part(page))).square).toEqual(before.square);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect
    .poll(() => arc.evaluate((svg) => svg.getAnimations().length))
    .toBe(0);
  await page
    .getByRole("button", { name: "Close the camera without a photo" })
    .click();
  await expect(shutter(page)).not.toHaveAttribute("aria-busy");
  await expect(arc).toHaveCount(0);
});

test("the shutter shows where the keyboard is", async ({ mount, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await mount(<Photo />);
  const box = await boxOf(shutter(page));
  const at: [number, number][] = [[box.left - 3, box.top + 36]];
  const [still] = await coloursAt(part(page), at);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(shutter(page)).toBeFocused();
  await page.waitForTimeout(300);
  const [focused] = await coloursAt(part(page), at);
  expect(apart(focused, still)).toBeGreaterThan(100);
});

test("a reader meets the title, the square, the hint and the shutter", async ({
  mount,
  page,
}) => {
  await mount(<Photo />);
  await expect(page.locator("#root")).toMatchAriaSnapshot(`
    - button "Close the camera without a photo"
    - heading "Photo of the beacon" [level=1]
    - img "Keep the beacon inside the square"
    - status: Frame the beacon fixed in place with its label in view, so it can be checked.
    - button "Take the photo"
  `);
});
