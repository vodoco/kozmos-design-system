import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { wordLines } from "./drawn";
import {
  Cards,
  Corner,
  Estimate,
  type CornerPart,
} from "./CornerButtons.fixture";

// A button in a card's corner follows the card's curve (decision 313): the
// same gap over it and beside it, and that gap is the card's corner less the
// button's. The card's contents stand 16 in, and its title's first line is
// level with the button. One rule (owned-corner.css), so one test, over every
// part that has one, read from the boxes and the words as drawn.

/** Each part, and the name of the button in its corner. */
const PARTS: Record<CornerPart, string> = {
  place: "Close details",
  "place-panel": "Close details",
  setup: "Close route setup",
  wayfinding: "Close navigation",
  "saved-place": "Edit location note",
  summary: "End",
  dialog: "Close dialog",
  "drawer-top": "Close drawer",
  "drawer-right": "Close drawer",
  "drawer-bottom": "Close drawer",
  "drawer-left": "Close drawer",
  "drawer-inline": "Close drawer",
  sheet: "Close bottom sheet",
  "sheet-title-alone": "Close bottom sheet",
  tour: "Close",
  "tour-title-alone": "Close",
};
const names = Object.keys(PARTS) as CornerPart[];
const SHORT = "Gate 12";
const LONG =
  "Northfield Artisan Bakery, Coffee Roastery and Reading Room by the harbour";

/** The card, its first line and what is in its corner, once it is still. */
async function drawn(page: Page, title: string, name?: string) {
  const card = page.getByTestId("card");
  await expect(card).toBeVisible();
  await card.evaluate((element) =>
    Promise.all(
      element
        .getAnimations()
        .map((animation) => animation.finished.catch(() => {})),
    ),
  );
  const words = card.getByText(title, { exact: false }).first();
  const lines = await wordLines(words);
  const read = await card.evaluate((element, name) => {
    const style = getComputedStyle(element);
    const rtl = style.direction === "rtl";
    const box = element.getBoundingClientRect();
    // Inside the card's edge, where its corner's gap is measured from.
    const inner = {
      left: box.left + parseFloat(style.borderLeftWidth),
      right: box.right - parseFloat(style.borderRightWidth),
      top: box.top + parseFloat(style.borderTopWidth),
      bottom: box.bottom - parseFloat(style.borderBottomWidth),
    };
    const start = (rect: DOMRect) =>
      rtl ? inner.right - rect.right : rect.left - inner.left;
    const end = (rect: DOMRect) =>
      rtl ? rect.left - inner.left : inner.right - rect.right;
    const buttons = [...element.querySelectorAll("button")];
    const corner = name
      ? buttons.find(
          (button) =>
            (
              button.getAttribute("aria-label") ?? button.textContent
            )?.trim() === name,
        )
      : undefined;
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const starts: number[] = [];
    while (text.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(text.currentNode);
      for (const rect of range.getClientRects())
        if (rect.width > 2 && rect.height > 2) starts.push(start(rect));
    }
    const others = buttons
      .filter((button) => button !== corner)
      .map((button) => button.getBoundingClientRect())
      .filter((rect) => rect.width);
    starts.push(...others.map(start));
    const radius = Math.max(
      parseFloat(style.borderTopLeftRadius),
      parseFloat(style.borderTopRightRadius),
      parseFloat(style.borderBottomLeftRadius),
      parseFloat(style.borderBottomRightRadius),
    );
    const at = corner?.getBoundingClientRect();
    return {
      inner,
      radius,
      contents: Math.min(...starts),
      foot: others.length
        ? inner.bottom - Math.max(...others.map((rect) => rect.bottom))
        : null,
      button: at && {
        top: at.top - inner.top,
        side: end(at),
        under: inner.bottom - at.bottom,
        radius: parseFloat(getComputedStyle(corner!).borderTopRightRadius),
        width: at.width,
        height: at.height,
        middle: at.top + at.height / 2,
        start: rtl ? at.right : at.left,
        bottom: at.bottom,
        // The middle of each edge, a pixel in: the button takes the press.
        whole: [
          [at.left + 1, at.top + at.height / 2],
          [at.right - 1, at.top + at.height / 2],
          [at.left + at.width / 2, at.top + 1],
          [at.left + at.width / 2, at.bottom - 1],
        ].every(([x, y]) =>
          corner!.contains(document.elementFromPoint(x, y) as Node),
        ),
      },
    };
  }, name);
  const middle = (line: { top: number; bottom: number }) =>
    (line.top + line.bottom) / 2;
  return { ...read, lines, middle: middle(lines[0]) };
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 402, height: 874 });
  await page.emulateMedia({ reducedMotion: "reduce" });
});

/** Draws the page as a browser or a build without @scope does. */
async function dropScope(page: Page) {
  const dropped = await page.evaluate(() => {
    let count = 0;
    for (const sheet of document.styleSheets)
      for (let i = sheet.cssRules.length - 1; i >= 0; i--)
        if (sheet.cssRules[i].cssText.startsWith("@scope")) {
          sheet.deleteRule(i);
          count += 1;
        }
    return count;
  });
  expect(dropped, "there was a @scope rule to drop").toBeGreaterThan(0);
}

// A host whose browser or build drops @scope drops every utility with it: the
// owned rules alone keep the button in the corner, clear of the card's words.
for (const part of names)
  test(`without @scope, ${part}: its corner button follows the card's corner`, async ({
    mount,
    page,
  }) => {
    await mount(<Corner dir="ltr" part={part} title={SHORT} />);
    await dropScope(page);
    const { button, radius, contents, middle } = await drawn(
      page,
      SHORT,
      PARTS[part],
    );
    expect.soft(radius, "the card's corner").toBe(24);
    expect.soft(button!.top, "over the button").toBeCloseTo(8, 0);
    expect.soft(button!.side, "beside the button").toBeCloseTo(8, 0);
    expect.soft(contents, "the contents are 16 in").toBeCloseTo(16, 0);
    // It sets its words beside a mark, in a row only utilities draw.
    if (part !== "saved-place")
      expect
        .soft(
          Math.abs(middle - button!.middle),
          "the title is level with the button",
        )
        .toBeLessThanOrEqual(1);
    expect(button!.whole, "nothing lies over the button").toBe(true);
  });

for (const part of names)
  test(`without @scope, ${part}: a long title leaves the corner button whole`, async ({
    mount,
    page,
  }) => {
    await mount(<Corner dir="ltr" part={part} title={LONG} />);
    await dropScope(page);
    const { button, lines } = await drawn(page, LONG, PARTS[part]);
    expect(lines.length, "the title wraps").toBeGreaterThan(1);
    expect.soft(button!.width).toBeGreaterThanOrEqual(44);
    expect.soft(button!.height).toBeGreaterThanOrEqual(44);
    expect.soft(button!.top, "over the button").toBeCloseTo(8, 0);
    expect.soft(button!.side, "beside the button").toBeCloseTo(8, 0);
    for (const line of lines.filter((l) => l.top < button!.bottom))
      expect(
        button!.start - line.right,
        "a line beside the button ends before it",
      ).toBeGreaterThanOrEqual(8);
  });

// The 16 inside a card is one rule, and what follows it inside the same card
// has none of its own over it. A card after another card keeps all of its own
// (GAP-583).
for (const host of ["with", "without"] as const) {
  for (const part of ["setup", "saved-place", "summary", "estimate"] as const)
    test(`${host} @scope, ${part}: a card after another is 16 in all round`, async ({
      mount,
      page,
    }) => {
      await mount(<Cards part={part} />);
      if (host === "without") await dropScope(page);
      const cards = page.getByTestId("card");
      await expect(cards).toHaveCount(2);
      for (const card of await cards.all())
        await expect(card).toHaveCSS("padding", "16px");
    });

  test(`${host} @scope, wayfinding: what follows the header has nothing over it`, async ({
    mount,
    page,
  }) => {
    await mount(<Cards part="wayfinding" />);
    if (host === "without") await dropScope(page);
    const cards = page.getByTestId("card");
    await expect(cards).toHaveCount(2);
    for (const card of await cards.all()) {
      const content = card.locator("> :nth-child(2)");
      await expect(content).toHaveCSS("padding", "0px 16px 16px");
    }
  });
}

for (const dir of ["ltr", "rtl"] as const) {
  for (const part of names)
    test(`${dir}, ${part}: its corner button follows the card's corner`, async ({
      mount,
      page,
    }) => {
      const name = PARTS[part];
      await mount(<Corner dir={dir} part={part} title={SHORT} />);
      const { button, radius, contents, foot, middle } = await drawn(
        page,
        SHORT,
        name,
      );
      expect(button, `${name} is drawn`).toBeTruthy();
      const gap = radius - button!.radius;
      expect.soft(radius, "the card's corner").toBe(24);
      expect.soft(gap, "the two curves apart").toBe(8);
      expect.soft(button!.top, "over the button").toBeCloseTo(gap, 0);
      expect.soft(button!.side, "beside the button").toBeCloseTo(gap, 0);
      expect
        .soft(Math.abs(button!.top - button!.side), "the two gaps are the same")
        .toBeLessThanOrEqual(0.5);
      expect
        .soft(
          Math.abs(middle - button!.middle),
          "the title's first line is level with the button",
        )
        .toBeLessThanOrEqual(1);
      expect.soft(contents, "the contents are 16 in").toBeCloseTo(16, 0);
      // A bottom sheet keeps the phone's safe area, 24 at least, under it.
      if (foot !== null)
        expect
          .soft(foot, "and 16 from the bottom")
          .toBeCloseTo(part.startsWith("sheet") ? 24 : 16, 0);
      expect.soft(button!.width).toBeGreaterThanOrEqual(44);
      expect.soft(button!.height).toBeGreaterThanOrEqual(44);
      expect(button!.whole, "nothing lies over the button").toBe(true);
    });

  for (const part of names)
    test(`${dir}, ${part}: a long title wraps before the corner button`, async ({
      mount,
      page,
    }) => {
      await mount(<Corner dir={dir} part={part} title={LONG} />);
      const { button, lines, middle } = await drawn(page, LONG, PARTS[part]);
      expect(lines.length, "the title wraps").toBeGreaterThan(1);
      expect
        .soft(
          Math.abs(middle - button!.middle),
          "its first line is level with the button",
        )
        .toBeLessThanOrEqual(1);
      for (const line of lines.filter((l) => l.top < button!.bottom))
        expect(
          dir === "ltr"
            ? button!.start - line.right
            : line.left - button!.start,
          "a line beside the button ends before it",
        ).toBeGreaterThanOrEqual(8);
    });

  for (const part of names.filter((name) =>
    /^(dialog|drawer|sheet)/.test(name),
  ))
    test(`${dir}, ${part}: with no close its title starts where it does with one`, async ({
      mount,
      page,
    }) => {
      const component = await mount(
        <Corner dir={dir} part={part} title={SHORT} />,
      );
      const shown = await drawn(page, SHORT);
      await component.update(
        <Corner dir={dir} part={part} title={SHORT} close={false} />,
      );
      await expect(page.getByRole("button", { name: PARTS[part] })).toHaveCount(
        0,
      );
      const without = await drawn(page, SHORT);
      expect(without.middle - without.inner.top).toBeCloseTo(
        shown.middle - shown.inner.top,
        0,
      );
      expect(without.middle - without.inner.top).toBeGreaterThan(29);
    });

  // Compact's button is 32 with a corner of 12 (decision 333), so the same
  // rule stands it 12 in: the dialog's, the drawers', the sheet's and the
  // tour's. An SDK part keeps touch's on a compact page (decision 89).
  for (const part of names) {
    const sdk = !/^(dialog|drawer|sheet|tour)/.test(part);
    test(`${dir}, ${part}: on a compact page its corner button is ${sdk ? "touch's" : "12 in"}`, async ({
      mount,
      page,
    }) => {
      await mount(
        <Corner dir={dir} part={part} title={SHORT} density="compact" />,
      );
      const { button, radius, middle } = await drawn(page, SHORT, PARTS[part]);
      const [size, corner] = sdk ? [44, 16] : [32, 12];
      expect.soft(radius, "the card's corner").toBe(24);
      // As tall as it is wide, but for a route's End, which is a word.
      expect.soft(button!.height).toBe(size);
      expect.soft(button!.radius, "the button's corner").toBe(corner);
      expect.soft(button!.top, "over it").toBeCloseTo(24 - corner, 0);
      expect.soft(button!.side, "beside it").toBeCloseTo(24 - corner, 0);
      expect(
        Math.abs(middle - button!.middle),
        "the title is level with it",
      ).toBeLessThanOrEqual(1);
    });
  }
}

// A route's estimate is one row, so its End is not in the corner but in the
// middle of the card's height (decision 314): the same 8 over it, under it and
// beside it, and drawn only when the product gives it something to do.
for (const [host, dir] of [
  ["ltr", "ltr"],
  ["rtl", "rtl"],
  ["without @scope", "ltr"],
] as const)
  for (const mark of [false, true])
    test(`${host}, an estimate${mark ? " with a mark" : ""}: End is 8 from the top, the foot and the side`, async ({
      mount,
      page,
    }) => {
      await mount(<Estimate dir={dir} mark={mark} />);
      if (host === "without @scope") await dropScope(page);
      const { button, radius, inner } = await drawn(page, "6 min", "End route");
      expect.soft(radius, "the card's corner").toBe(24);
      expect.soft(button!.radius, "the button's").toBe(16);
      expect.soft([button!.width, button!.height]).toEqual([48, 48]);
      expect.soft(button!.top, "over the button").toBeCloseTo(8, 1);
      expect.soft(button!.under, "under the button").toBeCloseTo(8, 1);
      expect.soft(button!.side, "beside the button").toBeCloseTo(8, 1);
      expect.soft(inner.bottom - inner.top, "the card").toBeCloseTo(64, 1);
      // The words start 16 in; a direction's symbol 12, in a box of 32 in the
      // card's middle, and the words 12 after it (decision 315).
      const lead = await page
        .getByTestId("card")
        .locator("> div > div > *")
        .first()
        .boundingBox();
      const start =
        dir === "rtl"
          ? inner.right - lead!.x - lead!.width
          : lead!.x - inner.left;
      expect.soft(start, "the contents").toBeCloseTo(mark ? 12 : 16, 1);
      if (mark)
        expect.soft(lead!.y - inner.top, "over the mark").toBeCloseTo(16, 1);
      const [words] = await wordLines(
        page.getByTestId("card").getByText("6 min"),
      );
      const first =
        dir === "rtl" ? inner.right - words.right : words.left - inner.left;
      // A digit is drawn a little inside its own box, never before it.
      expect
        .soft(Math.abs(first - (mark ? 56 : 16)), "the words")
        .toBeLessThan(1);
      expect(button!.whole, "nothing lies over the button").toBe(true);
    });

test("an estimate in larger words grows, and End stays 48 in its middle", async ({
  mount,
  page,
}) => {
  await mount(<Estimate mark />);
  await page.addStyleTag({
    content:
      "[data-testid=card] span { font-size: 40px !important; line-height: 1.4 !important; }",
  });
  const { button, inner } = await drawn(page, "6 min", "End route");
  expect(inner.bottom - inner.top).toBeGreaterThan(110);
  expect.soft([button!.width, button!.height]).toEqual([48, 48]);
  expect.soft(button!.top - button!.under, "the middle").toBeCloseTo(0, 1);
  expect.soft(button!.side, "beside the button").toBeCloseTo(8, 1);
});

for (const [why, props] of [
  ["with no handler", { end: false }],
  ["in preview", { state: "preview" }],
] as const)
  test(`an estimate ${why} draws no End and is 16 in all round`, async ({
    mount,
    page,
  }) => {
    await mount(<Estimate {...props} />);
    const { inner, contents } = await drawn(page, "6 min");
    await expect(page.getByRole("button")).toHaveCount(0);
    expect(contents).toBeCloseTo(16, 1);
    // 16, the two lines' 28 and 20, and 16.
    expect(inner.bottom - inner.top).toBeCloseTo(80, 1);
  });
