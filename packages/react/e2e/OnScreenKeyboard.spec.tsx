import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import {
  ON_SCREEN_KEYBOARD_ARABIC,
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_FRENCH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_RUSSIAN,
  ON_SCREEN_KEYBOARD_SPANISH,
  ON_SCREEN_KEYBOARD_TURKISH,
} from "../src/recipes/on-screen-keyboard";
import { SearchWithKeyboard } from "./OnScreenKeyboard.fixture";

// Decision 354 (GAP-652): what a browser does with its keys. What each key
// types, and the alphabets, are OnScreenKeyboard.test.tsx's.

const ALL = [
  ON_SCREEN_KEYBOARD_ENGLISH,
  ON_SCREEN_KEYBOARD_GERMAN,
  ON_SCREEN_KEYBOARD_FRENCH,
  ON_SCREEN_KEYBOARD_SPANISH,
  ON_SCREEN_KEYBOARD_TURKISH,
  ON_SCREEN_KEYBOARD_RUSSIAN,
  ON_SCREEN_KEYBOARD_ARABIC,
];
/** Each row's keys, where they stand in the keyboard. */
const rows = (keyboard: Locator) =>
  keyboard.evaluate((group) => {
    const box = group.getBoundingClientRect();
    return Array.from(group.children, (row) =>
      Array.from(row.children, (key) => {
        const { left, top, width, height } = key.getBoundingClientRect();
        const words = document.createRange();
        words.selectNodeContents(key);
        return {
          says: key.getAttribute("aria-label") ?? key.textContent!,
          letter: key.className === "kozmos-keyboard-key",
          left: left - box.left,
          top: top - box.top,
          width,
          height,
          // Not clientWidth, which is rounded: a key at 320 is 19.17 wide.
          cut: words.getBoundingClientRect().width > width,
        };
      }),
    );
  });
const keyboardOf = (page: Page) =>
  page.getByRole("group", { name: "Keyboard" });
const field = (page: Page) => page.getByRole("searchbox");

test("a press types in the field, which keeps the focus and its caret", async ({
  mount,
  page,
}) => {
  await mount(<SearchWithKeyboard value="gte" />);
  await field(page).focus();
  await field(page).evaluate((input: HTMLInputElement) =>
    input.setSelectionRange(1, 1),
  );
  const key = (name: string) =>
    keyboardOf(page).getByRole("button", { name, exact: true });
  await key("a").click();
  await expect(field(page)).toHaveValue("gate");
  await expect(field(page)).toBeFocused();
  await key("Space").click();
  await expect(field(page)).toHaveValue("ga te");
  expect(
    await field(page).evaluate((input: HTMLInputElement) => [
      input.selectionStart,
      input.selectionEnd,
    ]),
  ).toEqual([3, 3]);
  // Both, in the order they land, whichever is let go first.
  const at = async (name: string) => {
    const box = (await key(name).boundingBox())!;
    return [box.x + box.width / 2, box.y + box.height / 2] as const;
  };
  const [x, y] = await at("x");
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(field(page)).toHaveValue("ga xte");
  await page.mouse.up();
  await expect(field(page)).toHaveValue("ga xte");
});

test("every letter is as wide as every other, and the rows are one width", async ({
  mount,
  page,
}) => {
  for (const width of [320, 402, 760]) {
    for (const layout of ALL) {
      const mounted = await mount(
        <SearchWithKeyboard width={width} layouts={[layout, ...ALL]} />,
      );
      const drawn = await rows(keyboardOf(page));
      const where = `${layout.id} at ${width}`;
      const inner = width - 24;
      const letters = drawn.flat().filter(({ letter }) => letter);
      const widths = letters.map((letter) => letter.width);
      expect(
        Math.max(...widths) - Math.min(...widths),
        `${where}: one width`,
      ).toBeLessThan(0.1);
      for (const row of drawn) {
        const first = row[0];
        const last = row[row.length - 1];
        expect(first.left, `${where}: inside`).toBeGreaterThanOrEqual(-0.1);
        expect(
          last.left + last.width,
          `${where}: ends inside`,
        ).toBeLessThanOrEqual(inner + 0.1);
        for (const key of row) {
          expect(key.cut, `${where}: "${key.says}" is whole`).toBe(false);
          expect(key.height, `${where}: "${key.says}" is 48 tall`).toBe(48);
        }
        row
          .slice(1)
          .forEach((key, i) =>
            expect(
              key.left - (row[i].left + row[i].width),
              `${where}: 6 before "${key.says}"`,
            ).toBeCloseTo(6, 0),
          );
      }
      // The third and the last row reach both edges.
      for (const row of drawn.slice(2)) {
        expect(row[0].left).toBeCloseTo(0, 0);
        const last = row[row.length - 1];
        expect(last.left + last.width).toBeCloseTo(inner, 0);
      }
      await mounted.unmount();
    }
  }
});

test("a letter stays in its key with text at twice its size", async ({
  mount,
  page,
}) => {
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await mount(<SearchWithKeyboard layouts={[ON_SCREEN_KEYBOARD_TURKISH]} />);
  const drawn = (await rows(keyboardOf(page))).flat();
  expect(
    drawn.filter(({ letter, cut }) => letter && cut).map(({ says }) => says),
  ).toEqual([]);
});

test("no press falls between two keys", async ({ mount, page }) => {
  await mount(<SearchWithKeyboard />);
  const missed = await keyboardOf(page).evaluate((group) => {
    const keys = Array.from(group.querySelectorAll("button"));
    const at = (x: number, y: number) =>
      document.elementFromPoint(x, y)?.closest("button");
    return keys.flatMap((key) => {
      const { left, right, top, bottom } = key.getBoundingClientRect();
      const [x, y] = [(left + right) / 2, (top + bottom) / 2];
      const row = key.parentElement!;
      return [
        row.lastElementChild !== key && at(right + 2, y) !== key && "end",
        row.firstElementChild !== key && at(left - 2, y) !== key && "start",
        at(x, bottom + 2) !== key && "under",
        at(x, top - 2) !== key && "over",
      ]
        .filter(Boolean)
        .map((side) => `${key.ariaLabel ?? key.textContent}: ${side}`);
    });
  });
  expect(missed).toEqual([]);
});

test("nothing moves as it turns to numbers and signs", async ({
  mount,
  page,
}) => {
  await mount(
    <SearchWithKeyboard
      layouts={[ON_SCREEN_KEYBOARD_TURKISH, ON_SCREEN_KEYBOARD_ENGLISH]}
    />,
  );
  const places = async () =>
    (await rows(keyboardOf(page)))
      .slice(2)
      .flatMap((row) => [row[0], row[row.length - 1]])
      .map(({ left, top, width, height, cut }) => [
        ...[left, top, width, height].map(Math.round),
        cut,
      ]);
  const before = await places();
  await page.getByRole("button", { name: "Numbers and signs" }).click();
  await expect(page.getByRole("button", { name: "7" })).toBeVisible();
  expect(await places()).toEqual(before);
});

test("its keys keep their places and their touch in a right-to-left page", async ({
  mount,
  page,
}) => {
  await mount(
    <SearchWithKeyboard
      dir="rtl"
      density="compact"
      layouts={[ON_SCREEN_KEYBOARD_ENGLISH, ON_SCREEN_KEYBOARD_ARABIC]}
    />,
  );
  const [first, , third, last] = await rows(keyboardOf(page));
  expect(first.map(({ says }) => says).join("")).toBe("qwertyuiop");
  const lefts = first.map(({ left }) => left);
  expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
  expect(third[0].left).toBeLessThan(third[1].left);
  expect(last[0].height).toBe(48);
});

test("arrows go to the nearest key in the row over or under", async ({
  mount,
  page,
}) => {
  await mount(<SearchWithKeyboard />);
  await field(page).focus();
  await page.keyboard.press("Tab");
  const on = () =>
    page.evaluate(
      () =>
        document.activeElement!.getAttribute("aria-label") ??
        document.activeElement!.textContent,
    );
  // WebKit on a Mac goes past a button; the keys are what is asked about.
  if ((await on()) !== "q")
    await page.getByRole("button", { name: "q", exact: true }).focus();
  const visited = [];
  for (const key of ["Down", "Down", "Down", "End", "Up", "Up", "Up", "Up"]) {
    await page.keyboard.press(key === "End" ? "End" : `Arrow${key}`);
    visited.push(await on());
  }
  expect(visited).toEqual([
    "a",
    "Numbers and signs",
    "Space",
    "Search",
    "Delete",
    "l",
    "o",
    "o",
  ]);
  await page.keyboard.press("Enter");
  await expect(field(page)).toHaveValue("o");
  await page.keyboard.press("Space");
  await expect(field(page)).toHaveValue("oo");
});

test("a finger held on Delete goes on, and the page does not scroll or select", async ({
  mount,
  page,
}) => {
  await mount(<SearchWithKeyboard value="international departures" />);
  const remove = page.getByRole("button", { name: "Delete" });
  const box = (await remove.boundingBox())!;
  await page.mouse.move(box.x + 10, box.y + 10);
  await page.mouse.down();
  await expect
    .poll(() =>
      field(page)
        .inputValue()
        .then((value) => value.length),
    )
    .toBeLessThan(20);
  await page.mouse.move(box.x + 10, box.y + box.height + 40);
  const left = await field(page).inputValue();
  await page.waitForTimeout(300);
  await expect(field(page)).toHaveValue(left);
  await page.mouse.up();
  const style = await remove.evaluate((key) => {
    const { touchAction, userSelect, webkitUserSelect } = getComputedStyle(
      key.parentElement!.parentElement!,
    );
    return [touchAction, userSelect || webkitUserSelect];
  });
  expect(style).toEqual(["manipulation", "none"]);
});

for (const theme of ["light", "dark"] as const) {
  test(`its keys are told from the panel and say what is down, ${theme}`, async ({
    mount,
    page,
  }) => {
    await mount(<SearchWithKeyboard theme={theme} />);
    const fill = (name: string) =>
      page
        .getByRole("button", { name, exact: true })
        .evaluate((key) => getComputedStyle(key).backgroundColor);
    const [letter, side, enter] = [
      await fill("a"),
      await fill("Delete"),
      await fill("Search"),
    ];
    expect(new Set([letter, side, enter]).size).toBe(3);
    const box = (await page
      .getByRole("button", { name: "a", exact: true })
      .boundingBox())!;
    await page.mouse.move(box.x + 5, box.y + 5);
    await page.mouse.down();
    await expect.poll(() => fill("a")).not.toBe(letter);
    await page.mouse.up();
    await expect.poll(() => fill("a")).toBe(letter);
  });
}

test("every key has an edge in forced colours", async ({
  browserName,
  mount,
  page,
}) => {
  test.skip(
    browserName !== "chromium",
    "forced colours are emulated in Chromium",
  );
  await page.emulateMedia({ forcedColors: "active" });
  await mount(<SearchWithKeyboard />);
  const edges = await keyboardOf(page)
    .getByRole("button")
    .evaluateAll((keys) =>
      keys.map((key) => {
        const { outlineStyle, outlineWidth, outlineColor, borderTopWidth } =
          getComputedStyle(key);
        return (
          borderTopWidth !== "0px" ||
          (outlineStyle === "solid" &&
            outlineWidth === "1px" &&
            outlineColor !== "rgba(0, 0, 0, 0)")
        );
      }),
    );
  expect(edges).toHaveLength(30);
  expect(edges.filter((edge) => !edge)).toEqual([]);
});
