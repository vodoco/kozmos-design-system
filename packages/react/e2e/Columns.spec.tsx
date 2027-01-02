import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { Place, Results, Tiles } from "./Columns.fixture";

// A kiosk's wide card is low and wide, in columns (decision 353): its tiles,
// its results and a place's details take `columns`. Each asks for as many as
// that, and has as many as fit: the card's width decides, and the text's size.

/** Each box of `selector` in the card, a tenth of a pixel. */
const boxes = (card: Locator, selector: string) =>
  card.evaluate((root, selector) => {
    const at = root.getBoundingClientRect();
    const round = (value: number) => Math.round(value * 10) / 10;
    return [...root.querySelectorAll(selector)].map((node) => {
      const box = node.getBoundingClientRect();
      return {
        x: round(box.left - at.left),
        y: round(box.top - at.top),
        width: round(box.width),
        height: round(box.height),
      };
    });
  }, selector);
/** How many stand in each row. */
const rows = (drawn: readonly { y: number }[]) =>
  Object.values(
    drawn.reduce<Record<number, number>>((all, { y }) => {
      all[y] = (all[y] ?? 0) + 1;
      return all;
    }, {}),
  );

test("eight tiles in one row where they fit, and never fewer than four across", async ({
  mount,
}) => {
  const list = await mount(<Tiles width={760} columns={8} />);
  const card = list.getByTestId("card");
  const wide = await boxes(card, "li");
  expect(rows(wide)).toEqual([8]);
  // 16 in from both sides, 8 apart, all as wide.
  expect(wide[0].x).toBe(16);
  expect(wide[7].x + wide[7].width).toBeCloseTo(744, 0);
  expect(wide[1].x - wide[0].x - wide[0].width).toBeCloseTo(8, 0);
  expect(wide[7].width).toBeCloseTo(84, 0);

  for (const [width, across] of [
    [560, [6, 2]],
    [402, [4, 4]],
    [300, [4, 4]],
  ] as const) {
    await list.update(<Tiles width={width} columns={8} />);
    expect(rows(await boxes(card, "li")), `${width} wide`).toEqual(across);
  }
  // Two, in a card with room for eight, are two of eight.
  await list.update(<Tiles width={760} columns={8} count={2} />);
  expect(
    (await boxes(card, "li")).map(({ width }) => Math.round(width)),
  ).toEqual([84, 84]);
  // At twice the text's size a tile needs twice the width.
  await list.update(<Tiles width={760} columns={8} text={32} />);
  expect(rows(await boxes(card, "li"))).toEqual([4, 4]);
  // A phone's width draws the same four with the prop as without it.
  await list.update(<Tiles width={402} columns={8} text={16} />);
  const asked = await boxes(card, "li");
  await list.update(<Tiles width={402} text={16} />);
  const today = await boxes(card, "li");
  for (const [index, box] of today.entries())
    for (const side of ["x", "y", "width", "height"] as const)
      expect(asked[index][side]).toBeCloseTo(box[side], 0);
});

test("results two in a row, a group the whole row, and one under another without room", async ({
  mount,
}) => {
  const list = await mount(<Results width={728} columns={2} />);
  const card = list.getByTestId("card");
  const entries = ".kozmos-poi-result-list > ul > li";
  const wide = await boxes(card, entries);
  expect(wide.map(({ x }) => x)).toEqual([0, wide[1].x, 0, 0, 0]);
  expect(wide[1].x - wide[0].width).toBeCloseTo(12, 0);
  expect(wide[1].y).toBe(wide[0].y);
  expect(wide[2].y - wide[0].y - wide[0].height).toBeCloseTo(12, 0);
  expect(wide[3].width, "the group").toBeCloseTo(728, 0);
  for (const [props, why] of [
    [{ width: 402, columns: 2 }, "a phone's width"],
    [{ width: 728, columns: 2, text: 32 }, "twice the text"],
    [{ width: 728 }, "without the prop"],
  ] as const) {
    await list.update(<Results text={16} {...props} />);
    const one = await boxes(card, entries);
    expect(new Set(one.map(({ x }) => x)), why).toEqual(new Set([0]));
    expect(new Set(one.map(({ width }) => Math.round(width))), why).toEqual(
      new Set([props.width]),
    );
  }
});

test("a place's details beside it, its name and buttons across the top", async ({
  mount,
}) => {
  const list = await mount(<Place width={760} columns={2} />);
  const card = list.getByTestId("card");
  const read = async () => {
    const [[header], [main], [location], [body], [words], [close], [article]] =
      await Promise.all(
        [
          ".kozmos-poi-header",
          ".kozmos-poi-main",
          ".kozmos-poi-location",
          ".kozmos-poi-body",
          ".kozmos-poi-body > p",
          ".kozmos-poi-header-actions > button",
          "article",
        ].map((selector) => boxes(card, selector)),
      );
    return { header, main, location, body, words, close, article };
  };
  const wide = await read();
  expect(wide.header.width).toBe(760);
  expect(wide.close.x + wide.close.width).toBeGreaterThan(740);
  expect(wide.body.x).toBeCloseTo(wide.main.width, 0);
  expect(wide.body.x + wide.body.width).toBeCloseTo(760, 0);
  // The second column starts level with the first, and ends 16 in.
  expect(wide.words.y).toBeCloseTo(wide.location.y, 0);
  expect(wide.words.x + wide.words.width).toBeCloseTo(744, 0);

  // No room: the details under the place, 16 below it, as wide as the card.
  await list.update(<Place width={402} columns={2} />);
  const narrow = await read();
  expect(narrow.body.x).toBe(0);
  expect(narrow.body.width).toBe(402);
  expect(narrow.body.y - narrow.main.y - narrow.main.height).toBeCloseTo(16, 0);
  await list.update(<Place width={760} columns={2} text={32} />);
  expect((await read()).body.x, "twice the text").toBe(0);

  // Nothing to put beside it: one column, and no empty half.
  await list.update(<Place width={760} columns={2} text={16} bare />);
  const bare = await read();
  expect(bare.main).toBeUndefined();
  expect(bare.location.width).toBe(760);
});
