import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import {
  apart,
  boxOf,
  coloursAt,
  furthestApart,
  wordLines,
  type Rgb,
} from "./drawn";
import {
  Credits,
  Facts,
  FindingControl,
  LegacyCards,
  LocationControls,
  PlaceFacts,
} from "./SameLookPlaces.fixture";

// The place and map parts whose web drawing was at fault when the web, iPhone
// and Android were compared (Olcay, 2026-12-24), each read from what is drawn.

const WHITE: Rgb = [255, 255, 255];
const THEME_600: Rgb = [16, 81, 232];
const middle = (box: { top: number; bottom: number }) =>
  (box.top + box.bottom) / 2;

// The underline was asked for and never seen: Link sets it 4 below the words,
// where the credits' own scroll box cut it off.
for (const appearance of ["map", "surface"] as const)
  test(`${appearance}: a linked credit is underlined`, async ({
    mount,
    page,
  }) => {
    await mount(<Credits appearance={appearance} />);
    /** The longest run of ink there is on any line across a credit. */
    const longestInk = async (words: string) => {
      const credit = page.locator("li").filter({ hasText: words });
      const { width, height } = await boxOf(credit);
      const across = Array.from({ length: Math.floor(width) - 2 }, (_, x) => x);
      let longest = 0;
      for (let y = 0; y < height; y += 1) {
        const row = await coloursAt(
          credit,
          across.map((x) => [x + 1, y] as const),
        );
        let run = 0;
        for (const colour of row) {
          run = apart(colour, WHITE) > 240 ? run + 1 : 0;
          longest = Math.max(longest, run / across.length);
        }
      }
      return longest;
    };
    // "Outdoor contributors" has no letter that reaches below the line, so
    // its line is drawn whole.
    expect(await longestInk("Outdoor contributors")).toBeGreaterThan(0.9);
    expect(await longestInk("Indoor data")).toBeLessThan(0.3);
  });

test("a MetaStrip is 64 tall with its labels and without, its words inside it", async ({
  mount,
}) => {
  const component = await mount(<Facts />);
  for (const id of ["labels", "values"]) {
    const strip = component.getByTestId(id);
    const box = await boxOf(strip);
    expect.soft(box.height, id).toBe(64);
    for (const line of await wordLines(strip.locator("dd").first())) {
      expect(line.top - box.top, id).toBeGreaterThanOrEqual(8);
      expect(box.bottom - line.bottom, id).toBeGreaterThanOrEqual(8);
    }
  }
});

// The strip's line and the card's edge were drawn one on the other. A card
// ends 16 under its last row on every platform (GAP-546).
for (const presentation of ["inline", "panel", "sheet"] as const)
  test(`${presentation}: a place card that ends with its facts leaves 16 under them`, async ({
    mount,
    page,
  }) => {
    const component = await mount(<PlaceFacts presentation={presentation} />);
    const room = async () => {
      const card = page.getByTestId("card");
      const edge = await card.evaluate((element) =>
        parseFloat(getComputedStyle(element).borderBottomWidth),
      );
      const strip = await boxOf(card.locator(".kozmos-poi-summary"));
      return (await boxOf(card)).bottom - edge - strip.bottom;
    };
    expect(await room()).toBe(16);
    // With more under it, the body's own room is there already.
    await component.update(<PlaceFacts presentation={presentation} services />);
    const body = await boxOf(page.locator(".kozmos-poi-body"));
    const strip = await boxOf(page.locator(".kozmos-poi-summary"));
    expect(body.top).toBe(strip.bottom);
  });

// The phones' and Figma's edge. Its edge was 1, with a pale ring outside it.
test("a selected result card of the legacy look has a 2 theme edge", async ({
  mount,
}) => {
  const component = await mount(<LegacyCards />);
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
  const rest = await across("rest");
  expect(
    near(rest, [WHITE, WHITE, WHITE, [199, 202, 209], WHITE, WHITE]),
    JSON.stringify(rest),
  ).toEqual(all);
  const selected = await across("selected");
  expect(
    near(selected, [WHITE, WHITE, WHITE, THEME_600, THEME_600, WHITE]),
    JSON.stringify(selected),
  ).toEqual(all);
  // Featured keeps its amber edge, selected or not (GAP-054, 29 Sep 2026).
  const [, , , featured] = await across("featured");
  expect(apart(featured, [250, 183, 53]), `${featured}`).toBeLessThan(12);
});

// GAP-559: the arrow stood beside the ring, which it pushed off the middle.
test("a location control that waits draws the ring alone, where the arrow was", async ({
  mount,
  page,
}) => {
  await mount(<LocationControls />);
  const control = (id: string) => page.getByTestId(id).getByRole("button");
  for (const presentation of ["icon-only", "labelled"]) {
    const waiting = control(`locating-${presentation}`);
    const still = control(`off-${presentation}`);
    const box = await boxOf(waiting);
    const [ring, arrow] = [
      await boxOf(waiting.locator(".kozmos-button-loader")),
      await boxOf(still.locator(".kozmos-map-control-mark")),
    ];
    const other = await boxOf(still);
    // The ring's middle is where the arrow's is in a control that waits not.
    expect
      .soft((ring.left + ring.right) / 2 - box.left, presentation)
      .toBeCloseTo((arrow.left + arrow.right) / 2 - other.left, 0);
    expect(middle(ring) - box.top).toBeCloseTo(middle(arrow) - other.top, 0);
    expect.soft(box.width, presentation).toBeCloseTo(other.width, 0);
    await expect(waiting.locator(".kozmos-map-control-mark")).toBeHidden();
    await expect(still.locator(".kozmos-map-control-mark")).toBeVisible();
  }
});

// Its line is as tall as the type and hid what fell outside it, so a label's
// g and y lost their tails. Drawn again with nothing hidden, it is the same: a
// lost tail is 162 apart, and the last letter's edge, which leans a fraction of
// a pixel past its own width in CI's font, 29.
for (const placement of ["inline", "stacked"])
  test(`${placement}: a labelled location control draws its letters whole`, async ({
    mount,
    page,
  }) => {
    await mount(<FindingControl />);
    const control = page
      .getByTestId(placement)
      .locator('[data-presentation="labelled"]');
    await expect(
      control.locator(`.kozmos-map-control-words-${placement}`),
    ).toContainText("Finding");
    const drawn = await control.screenshot({ animations: "disabled" });
    await page.addStyleTag({
      content:
        ".kozmos-map-control-words, .kozmos-map-control-line { overflow: visible !important; }",
    });
    const whole = await control.screenshot({ animations: "disabled" });
    expect(await furthestApart(control, drawn, whole)).toBeLessThan(60);
  });
