import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { wordLines } from "./drawn";
import { Corner, type CornerPart } from "./CornerButtons.fixture";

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
  "summary-estimate": "End route",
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

// A host whose browser or build drops @scope drops every utility with it: the
// owned rules alone keep the button in the corner, clear of the card's words.
for (const part of names)
  test(`without @scope, ${part}: its corner button follows the card's corner`, async ({
    mount,
    page,
  }) => {
    await mount(<Corner dir="ltr" part={part} title={SHORT} />);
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
    const { button, radius, contents, middle } = await drawn(
      page,
      SHORT,
      PARTS[part],
    );
    expect.soft(radius, "the card's corner").toBe(24);
    expect.soft(button!.top, "over the button").toBeCloseTo(8, 0);
    expect.soft(button!.side, "beside the button").toBeCloseTo(8, 0);
    expect.soft(contents, "the contents are 16 in").toBeCloseTo(16, 0);
    // These two set their words beside a mark, in a row only utilities draw.
    if (part !== "summary-estimate" && part !== "saved-place")
      expect
        .soft(
          Math.abs(middle - button!.middle),
          "the title is level with the button",
        )
        .toBeLessThanOrEqual(1);
    expect(button!.whole, "nothing lies over the button").toBe(true);
  });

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

  for (const part of ["dialog", "drawer-right", "tour"] as const)
    test(`${dir}, ${part}: a compact close keeps its middle where touch's is`, async ({
      mount,
      page,
    }) => {
      await mount(
        <Corner dir={dir} part={part} title={SHORT} density="compact" />,
      );
      const { button, middle } = await drawn(page, SHORT, PARTS[part]);
      expect(button!.width).toBe(32);
      expect(button!.top + 16).toBeCloseTo(30, 0);
      expect(button!.side + 16).toBeCloseTo(30, 0);
      expect(Math.abs(middle - button!.middle)).toBeLessThanOrEqual(1);
    });
}
