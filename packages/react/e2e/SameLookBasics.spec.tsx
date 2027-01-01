import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { apart, boxOf, coloursAt, wordLines } from "./drawn";
import {
  AvatarPhoto,
  ButtonWidths,
  CounterLooks,
  ProgressEnds,
  SegmentedLooks,
} from "./SameLookBasics.fixture";

// A part looks the same on the web, an iPhone and an Android phone unless the
// platform makes it differ (Olcay, 2026-12-24). These are the basic parts
// whose web drawing was the one at fault, each read from what is drawn.

// Until then a Button's label never wrapped, so one too long for its button
// ran past both of its ends, in the button's own ink on the page.
for (const density of ["touch", "compact"] as const)
  test(`${density}: a Button's label too long for it wraps inside it`, async ({
    mount,
  }) => {
    const component = await mount(<ButtonWidths density={density} />);
    const column = await boxOf(component.getByTestId("column"));
    const least = {
      default: { touch: 44, compact: 40 },
      sm: { touch: 44, compact: 32 },
      lg: { touch: 44, compact: 48 },
    };
    for (const size of ["default", "sm", "lg"] as const) {
      const long = component.getByTestId(`long-${size}`);
      const button = await boxOf(long);
      const lines = await wordLines(long);
      expect(lines.length, `${size}: lines`).toBeGreaterThan(1);
      expect(button.right, `${size}: in its column`).toBeLessThanOrEqual(
        column.right - 24 + 0.5,
      );
      for (const line of lines) {
        expect(line.left, `${size}: start`).toBeGreaterThan(button.left);
        expect(line.right, `${size}: end`).toBeLessThan(button.right);
        // Centred, as one line is.
        expect(
          Math.abs(
            (line.left + line.right) / 2 - (button.left + button.right) / 2,
          ),
          `${size}: centred`,
        ).toBeLessThan(3);
      }
      expect(lines[0].top, `${size}: above`).toBeGreaterThan(button.top + 4);
      expect(lines.at(-1)!.bottom, `${size}: below`).toBeLessThan(
        button.bottom - 4,
      );
      // One line keeps the density's height.
      const short = await boxOf(component.getByTestId(`short-${size}`));
      expect(short.height, `${size}: one line`).toBe(least[size][density]);
    }
  });

test("a Button's icon keeps its size beside a wrapped label, and an IconButton its square", async ({
  mount,
}) => {
  const component = await mount(<ButtonWidths density="compact" />);
  const long = component.getByTestId("icon-long");
  expect((await wordLines(long)).length).toBeGreaterThan(1);
  // Compact's most for a button of 40, and for a square of 32 (decision 340).
  for (const [id, side] of [
    ["icon-long", 20],
    ["square-default", 16],
  ] as const) {
    const symbol = await boxOf(component.getByTestId(id).locator("svg"));
    expect([symbol.width, symbol.height], id).toEqual([side, side]);
  }
  for (const [size, side] of [
    ["sm", 28],
    ["default", 32],
    ["lg", 40],
  ] as const) {
    const square = await boxOf(component.getByTestId(`square-${size}`));
    expect([square.width, square.height], size).toEqual([side, side]);
  }
});

test("a Button in a row keeps its one line, its height, and a caller's own cut", async ({
  mount,
}) => {
  const component = await mount(<ButtonWidths />);
  const beside = component.getByTestId("beside-words");
  expect(await wordLines(beside)).toHaveLength(1);
  expect((await boxOf(beside)).height).toBe(44);
  expect((await boxOf(component.getByTestId("beside-tall"))).height).toBe(44);
  // Two that share a row (SaveLocationCard's) have one line each while both
  // fit: equal halves would have wrapped the longer.
  for (const id of ["share-long", "share-short"]) {
    const button = component.getByTestId(id);
    expect(await wordLines(button), id).toHaveLength(1);
    expect((await boxOf(button)).height, id).toBe(44);
  }
  const cut = await boxOf(component.getByTestId("cut"));
  expect(cut.width).toBeLessThanOrEqual(120);
  expect(cut.height).toBe(44);
});

// SegmentedControl was 54 tall with no edge and a shadow under the chosen
// segment, where Figma and the phones draw 52, an edge and no shadow.
for (const theme of ["light", "dark"] as const)
  test(`${theme}: SegmentedControl is 52, 56 large, with an edge and a flat chosen segment`, async ({
    mount,
  }) => {
    const component = await mount(<SegmentedLooks theme={theme} />);
    for (const [size, height] of [
      ["sm", 52],
      ["default", 52],
      ["lg", 56],
    ] as const) {
      const track = component.getByRole("radiogroup", {
        name: size,
        exact: true,
      });
      const box = await boxOf(track);
      expect(box.height, size).toBe(height);
      const chosen = track.getByRole("radio", { checked: true });
      const segment = await boxOf(chosen);
      // Between the chosen segment and the next, clear of both corners: the
      // edge, the track inside it, and the track under the chosen segment.
      const middle = segment.left + segment.width / 2 - box.left;
      const [edge, inside, under, bare] = await coloursAt(track, [
        [middle, 0],
        [middle, 2],
        [middle, height - 2.5],
        [box.width - 40, height - 2.5],
      ]);
      expect(apart(edge, inside), `${size}: its edge`).toBeGreaterThan(20);
      expect(apart(under, bare), `${size}: under the chosen`).toBeLessThan(3);
    }
  });

// In the dark a neutral Counter was drawn in a secondary Badge's own fill, so
// no pill showed in it.
test("dark: a neutral Counter shows on the page and in a secondary Badge", async ({
  mount,
}) => {
  const component = await mount(<CounterLooks theme="dark" />);
  const badge = component.getByTestId("badge");
  const pill = await boxOf(component.getByTestId("in-badge"));
  const box = await boxOf(badge);
  const [counter, around] = await coloursAt(badge, [
    [pill.left - box.left + 3, box.height / 2],
    [pill.left - box.left - 2, box.height / 2],
  ]);
  expect(apart(counter, around)).toBeGreaterThan(40);
  await expect(component.getByTestId("counter")).toHaveCSS(
    "background-color",
    "rgb(70, 74, 83)",
  );
});

test("light: a neutral Counter keeps its fill", async ({ mount }) => {
  const component = await mount(<CounterLooks theme="light" />);
  await expect(component.getByTestId("counter")).toHaveCSS(
    "background-color",
    "rgb(199, 202, 209)",
  );
});

// A photo that is not square was squashed into the circle.
test("an Avatar crops a photo that is not square, and never squashes it", async ({
  mount,
}) => {
  const component = await mount(<AvatarPhoto />);
  const avatar = component.getByTestId("avatar");
  await expect(avatar.getByRole("img")).toBeVisible();
  const [start, middle, end] = await coloursAt(avatar, [
    [5, 20],
    [20, 20],
    [35, 20],
  ]);
  for (const colour of [start, middle, end])
    expect(apart(colour, [0, 255, 0])).toBeLessThan(12);
});

// The fill's moving end was square in a round track.
test("a Progress bar's fill ends round in the flow, and square at the top", async ({
  mount,
}) => {
  const component = await mount(<ProgressEnds />);
  const inline = component.getByTestId("inline");
  const { width } = await boxOf(inline);
  const [corner, middle, empty, filled] = await coloursAt(inline, [
    [width / 2 - 0.5, 0],
    [width / 2 - 1.5, 4],
    [width - 20, 4],
    [20, 4],
  ]);
  expect(apart(middle, filled), "the middle of its end").toBeLessThan(12);
  expect(apart(corner, empty), "its corner").toBeLessThan(
    apart(filled, empty) / 3,
  );
  const fill = component.getByTestId("top").locator("div").first();
  await expect(fill).toHaveCSS("border-top-right-radius", "0px");
});
