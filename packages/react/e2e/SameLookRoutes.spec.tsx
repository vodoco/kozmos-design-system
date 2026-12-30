import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { apart, boxOf, coloursAt, type Rgb } from "./drawn";
import {
  AskButton,
  RouteDots,
  RouteOptions,
  Step,
  Wayfinding,
} from "./SameLookRoutes.fixture";

// The route parts whose web drawing was at fault when the web, iPhone and
// Android were compared (Olcay, 2026-12-24), each read from what is drawn.

const WHITE: Rgb = [255, 255, 255];
const THEME_600: Rgb = [16, 81, 232];

test("a DirectionStep's distance line is 12 on 16", async ({ mount }) => {
  const component = await mount(<Step />);
  const line = component.getByText("120 m • 2 min");
  await expect(line).toHaveCSS("font-size", "12px");
  expect((await boxOf(line)).height).toBe(16);
});

test("a chosen RouteOptionCard has a 2 theme edge, focused or not", async ({
  mount,
  page,
}) => {
  const component = await mount(<RouteOptions />);
  /** Across the card's start edge, from 2.5 outside it to 2.5 inside. */
  const across = async (id: string) => {
    const box = component.getByTestId(id);
    const { height } = await boxOf(box);
    return coloursAt(
      box,
      [5.5, 6.5, 7.5, 8.5, 9.5, 10.5].map((x) => [x, height / 2] as const),
    );
  };
  const near = (colours: Rgb[], wanted: Rgb[]) =>
    colours.map((colour, i) => apart(colour, wanted[i]) < 12);
  const all = Array(6).fill(true);
  const other = await across("other");
  expect(
    near(other, [WHITE, WHITE, WHITE, [199, 202, 209], WHITE, WHITE]),
    JSON.stringify(other),
  ).toEqual(all);
  const tint: Rgb = [243, 246, 254];
  const chosen = await across("chosen");
  expect(
    near(chosen, [WHITE, WHITE, WHITE, THEME_600, THEME_600, tint]),
    JSON.stringify(chosen),
  ).toEqual(all);
  // From the keyboard, the focus ring is round it and the edge stays.
  await component.getByTestId("other").getByRole("button").focus();
  await page.keyboard.press("Tab");
  const card = component.getByTestId("chosen").getByRole("button");
  await card.focus();
  const [ring, , , edge, inner] = await across("chosen");
  expect(apart(ring, WHITE), `${ring}`).toBeGreaterThan(200);
  expect(apart(edge, THEME_600)).toBeLessThan(12);
  expect(apart(inner, THEME_600)).toBeLessThan(12);
});

for (const theme of ["light", "dark"] as const)
  test(`${theme}: a WayfindingCard pads 16, its close is 8 in, and its swap is RoutingInputGroup's`, async ({
    mount,
  }) => {
    const component = await mount(<Wayfinding theme={theme} />);
    const card = component.getByTestId("card");
    const box = await boxOf(card);
    const row = await boxOf(card.locator(".relative.flex").first());
    const title = await boxOf(card.getByText("Navigation"));
    const close = await boxOf(card.getByRole("button").first());
    // From inside its 1 edge.
    expect.soft(title.left - box.left - 1).toBe(16);
    // Close follows the card's corner (decision 313).
    expect.soft(box.right - 1 - close.right).toBe(8);
    expect.soft(close.top - box.top - 1).toBe(8);
    expect.soft(row.left - box.left - 1).toBe(16);
    expect.soft(box.right - 1 - row.right).toBe(16);
    expect.soft(box.bottom - 1 - row.bottom).toBe(16);
    const [one] = await coloursAt(
      component.getByRole("button", { name: "Swap origin and destination" }),
      [[22, 5]],
    );
    const [two] = await coloursAt(
      component.getByRole("button", { name: "Swap route points" }),
      [[22, 5]],
    );
    expect(one).toEqual(two);
  });

// An outlined icon also had a border, so each dot had a thin ring in its ring.
test("a RoutingInputGroup's dots are one ring each", async ({ mount }) => {
  const component = await mount(<RouteDots />);
  const dots = component.locator(".rounded-pill.border-2");
  await expect(dots).toHaveCount(2);
  for (const [index, ink] of [
    [0, THEME_600],
    [1, null],
  ] as const) {
    const dot = dots.nth(index);
    const { width, height } = await boxOf(dot);
    expect([width, height]).toEqual([14, 14]);
    const [edge, ...inside] = await coloursAt(
      dot,
      // 2.5 is where the round edge fades into what is inside it.
      [1.5, 3.5, 4.5, 5.5, 7].map((x) => [x, 7] as const),
    );
    if (ink) expect(apart(edge, ink), `${edge}`).toBeLessThan(12);
    for (const colour of inside)
      expect
        .soft(apart(colour, inside.at(-1)!), `${index}: ${inside.join(" / ")}`)
        .toBeLessThan(6);
  }
});

// Figma's and the phones' ring starts at three o'clock.
test("an AISearchButton's ring at rest is red at three o'clock", async ({
  mount,
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const component = await mount(<AskButton />);
  const button = component.getByRole("button");
  await expect(button.locator(".kozmos-ai-search-ring")).toHaveCSS(
    "transform",
    "none",
  );
  const [three, twelve] = await coloursAt(button, [
    [46.75, 24],
    [24, 1.25],
  ]);
  expect(apart(three, [220, 38, 38]), `${three}`).toBeLessThan(30);
  expect(apart(twelve, [220, 38, 38]), `${twelve}`).toBeGreaterThan(100);
});
