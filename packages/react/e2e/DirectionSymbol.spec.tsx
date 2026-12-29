import { test, expect } from "@playwright/experimental-ct-react";
import React from "react";
import { apart, coloursAt, wordLines, type Rgb } from "./drawn";
import { DirectionSymbol, type SymbolPart } from "./DirectionSymbol.fixture";

// A direction's symbol has no circle behind it (decision 315): 24, in the
// middle of a clear 32, on the card itself. The estimate's is the app's own
// node, often a 20 one, so its size is read and not its classes; and what is
// behind it is read from the picture, where the old disc was.

/** Each card: its symbol's box from its inside edge, and its height. */
const CARDS: Record<SymbolPart, { inset: number; height: number }> = {
  estimate: { inset: 16, height: 82 },
  "estimate-wrapped": { inset: 16, height: 82 },
  "estimate-end": { inset: 12, height: 66 },
  step: { inset: 12, height: 66 },
  "step-one-line": { inset: 12, height: 66 },
};

for (const [part, { inset, height }] of Object.entries(CARDS) as [
  SymbolPart,
  (typeof CARDS)[SymbolPart],
][])
  for (const [theme, dir] of [
    ["light", "ltr"],
    ["dark", "rtl"],
  ] as const)
    test(`${part}, ${theme} ${dir}: the symbol is 24 in a clear 32, with nothing behind it`, async ({
      mount,
      page,
    }) => {
      await mount(<DirectionSymbol part={part} theme={theme} dir={dir} />);
      const card = page.getByTestId("card");
      const read = await card.evaluate((element) => {
        const svg = element.querySelector("svg")!;
        const box = svg.closest("div")!;
        const [outer, around, symbol] = [element, box, svg].map((node) =>
          node.getBoundingClientRect(),
        );
        const rtl = getComputedStyle(element).direction === "rtl";
        const edge = parseFloat(getComputedStyle(element).borderLeftWidth);
        const style = getComputedStyle(box);
        const probe = document.createElement("span");
        probe.style.color = "var(--primitives-colors-theme-600)";
        element.append(probe);
        const theme600 = getComputedStyle(probe).color;
        probe.remove();
        return {
          height: outer.height,
          box: [around.width, around.height],
          symbol: [symbol.width, symbol.height],
          offCentre: [
            symbol.left + symbol.right - around.left - around.right,
            symbol.top + symbol.bottom - around.top - around.bottom,
          ].map((twice) => Math.abs(twice / 2)),
          inset: rtl
            ? outer.right - edge - around.right
            : around.left - outer.left - edge,
          boxEnd: rtl ? around.left : around.right,
          middle: [
            (around.left + around.right) / 2 - outer.left,
            (around.top + around.bottom) / 2 - outer.top,
          ],
          ink: getComputedStyle(svg).color,
          theme600,
          behind: {
            fill: style.backgroundColor,
            image: style.backgroundImage,
            corner: style.borderTopLeftRadius,
            shadow: style.boxShadow,
            before: getComputedStyle(box, "::before").content,
            after: getComputedStyle(box, "::after").content,
          },
          surface: getComputedStyle(element).backgroundColor,
        };
      });

      expect.soft(read.height, "the card's height").toBeCloseTo(height, 1);
      expect.soft(read.box, "the box").toEqual([32, 32]);
      expect.soft(read.symbol, "the symbol").toEqual([24, 24]);
      for (const off of read.offCentre)
        expect.soft(off, "the symbol's middle").toBeLessThan(0.1);
      expect.soft(read.inset, "the box's inset").toBeCloseTo(inset, 1);
      const [line] = await wordLines(card.getByText("Head North"));
      const gap =
        dir === "rtl" ? read.boxEnd - line.right : line.left - read.boxEnd;
      // The words' own first letter may start a little inside its box.
      expect.soft(Math.abs(gap - 12), "to the words, 12").toBeLessThan(1);
      expect.soft(read.ink, "the symbol's colour").toBe(read.theme600);
      expect.soft(read.behind).toEqual({
        fill: "rgba(0, 0, 0, 0)",
        image: "none",
        corner: "0px",
        shadow: "none",
        before: "none",
        after: "none",
      });

      // 14 from the middle, on each side: inside the disc of 40 there was,
      // outside the symbol's 12.
      const [x, y] = read.middle;
      const surface = read.surface
        .match(/\d+/g)!
        .slice(0, 3)
        .map(Number) as Rgb;
      const around = await coloursAt(card, [
        [x - 14, y],
        [x + 14, y],
        [x, y - 14],
        [x, y + 14],
      ]);
      for (const colour of around)
        expect
          .soft(apart(colour, surface), `painted round it: ${colour}`)
          .toBeLessThan(6);
    });
