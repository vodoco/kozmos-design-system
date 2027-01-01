import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { Matches } from "./SearchMatchList.fixture";

// The matches between a kiosk's search and its keyboard: what stands under
// them stays where it is, as many side by side as fit, and a name of up to
// three lines (decisions 352 to 354).

/** Each match's box in the card, and what it holds. */
const read = (card: Locator) =>
  card.evaluate((root) => {
    const at = root.getBoundingClientRect();
    const round = (value: number) => Math.round(value * 10) / 10;
    return [...root.querySelectorAll("button")].map((row) => {
      const box = row.getBoundingClientRect();
      const name = row.querySelector<HTMLElement>(".kozmos-match-name")!;
      const far = row
        .querySelector(".kozmos-option-trailing")!
        .getBoundingClientRect();
      const words = document.createRange();
      words.selectNodeContents(name);
      const text = words.getBoundingClientRect();
      return {
        left: round(box.left - at.left),
        top: round(box.top - at.top),
        width: round(box.width),
        height: round(box.height),
        lines: name.getBoundingClientRect().height / 24,
        nameLeft: round(text.left - at.left),
        nameRight: round(at.right - text.right),
        farRight: round(at.right - far.right),
      };
    });
  });
const under = (card: Locator) =>
  card.evaluate(
    (root) =>
      root.querySelector('[data-testid="under"]')!.getBoundingClientRect().top -
      root.getBoundingClientRect().top,
  );

test("what stands under it stays, whatever it holds", async ({ mount }) => {
  const list = await mount(<Matches width={402} query="ca" />);
  const card = list.getByTestId("card");
  const room = 16 + 3 * 56;
  expect(await under(card), "while the search runs").toBe(room);
  for (const names of [
    [],
    ["Cafe"],
    ["Cafe", "Car park"],
    ["Cafe", "Car park", "Cash desk"],
    ["Cafe", "Car park", "Cash desk", "Candy"],
  ]) {
    await list.update(<Matches width={402} query="ca" names={names} />);
    expect(await under(card), `${names.length} matches`).toBe(room);
  }
  // Each is 56 tall, whatever line is between them, and its fill goes 8 past
  // the words on both sides.
  const rows = await read(card);
  expect(rows.map(({ top, height }) => [top, height])).toEqual([
    [16, 56],
    [72, 56],
    [128, 56],
  ]);
  for (const { left, width, farRight, lines } of rows) {
    expect([left, width, farRight, lines]).toEqual([8, 386, 16, 1]);
  }
});

for (const width of [760, 727.3])
  test(`three side by side in a card of ${width}, and one alone as wide`, async ({
    mount,
  }) => {
    const names = ["Cafe", "Car park", "Cash desk"];
    const list = await mount(
      <Matches width={width} columns={3} names={names} query="ca" />,
    );
    const card = list.getByTestId("card");
    const rows = await read(card);
    const column = (width - 32 - 48) / 3;
    rows.forEach(({ top, left, width: wide }, index) => {
      expect(top).toBe(16);
      expect(Math.abs(wide - column - 16)).toBeLessThan(0.5);
      expect(Math.abs(left - 8 - index * (column + 24))).toBeLessThan(0.5);
    });
    expect(await under(card)).toBe(16 + 56);
    await list.update(
      <Matches width={width} columns={3} names={["Cafe"]} query="ca" />,
    );
    expect((await read(card))[0].width).toBe(rows[0].width);
    await list.update(
      <Matches width={width} columns={3} names={[]} query="cafq" />,
    );
    expect(await under(card)).toBe(16 + 56);
  });

test("a narrow card, or large text, takes fewer side by side", async ({
  mount,
  page,
}) => {
  const names = ["Cafe", "Car park", "Cash desk"];
  const list = await mount(
    <Matches width={440} columns={3} names={names} query="ca" />,
  );
  const card = list.getByTestId("card");
  const columns = async () =>
    new Set((await read(card)).map(({ left }) => left)).size;
  expect(await columns()).toBe(2);
  expect(await under(card)).toBe(16 + 2 * 56);
  await list.update(
    <Matches width={320} columns={3} names={names} query="ca" />,
  );
  expect(await columns()).toBe(1);
  expect(await under(card)).toBe(16 + 3 * 56);

  await list.update(
    <Matches width={760} columns={3} names={names} query="ca" />,
  );
  expect(await columns()).toBe(3);
  await page.evaluate(() => {
    document.documentElement.style.fontSize = "32px";
  });
  expect(await columns()).toBe(1);
  expect(
    await card.evaluate((root) => root.scrollWidth <= root.clientWidth),
  ).toBe(true);
});

test("a long name goes on for three lines and the time stays at the end", async ({
  mount,
}) => {
  const list = await mount(
    <Matches
      width={402}
      query="car"
      names={[
        "Outpatients cardiology and X-ray",
        "Outpatients cardiology, X-ray, blood tests, dermatology and the eye clinic on the upper level",
        "Hauptbahnhofsvorplatzunterführungseingang Ost",
      ]}
    />,
  );
  const rows = await read(list.getByTestId("card"));
  expect(rows.map(({ lines }) => lines)).toEqual([2, 3, 2]);
  expect(rows.map(({ farRight }) => farRight)).toEqual([16, 16, 16]);
  // Which has a word wider than its line, and which has lines past three. The
  // first is told a frame after the row is drawn.
  await expect
    .poll(() =>
      list
        .locator(".kozmos-match-name")
        .evaluateAll((all) =>
          all.map((name) => [
            name.hasAttribute("data-long-word"),
            name.scrollHeight > name.clientHeight + 1,
          ]),
        ),
    )
    .toEqual([
      [false, false],
      [false, true],
      [true, false],
    ]);
  // That word ends in its ellipsis, and the row no wider for it.
  expect(rows[2].width).toBe(rows[0].width);
});

test("a name starts where its page does, whatever its own direction", async ({
  mount,
}) => {
  const names = ["Starbucks", "مقهى المستشفى"];
  const list = await mount(<Matches width={402} names={names} />);
  const card = list.getByTestId("card");
  const starts = (await read(card)).map(({ nameLeft }) => nameLeft);
  expect(Math.abs(starts[0] - 48)).toBeLessThan(1);
  expect(Math.abs(starts[1] - 48)).toBeLessThan(1);
  await list.update(<Matches width={402} names={names} dir="rtl" />);
  const ends = (await read(card)).map(({ nameRight }) => nameRight);
  expect(Math.abs(ends[0] - 48)).toBeLessThan(1);
  expect(Math.abs(ends[1] - 48)).toBeLessThan(1);
});

test("a match is filled while it is pressed, and all of it is the target", async ({
  mount,
  page,
}) => {
  const pressed: string[] = [];
  const list = await mount(
    <Matches
      width={402}
      names={["Cafe", "Car park"]}
      query="ca"
      onPress={(id) => pressed.push(id)}
    />,
  );
  const row = list.getByRole("button").nth(1);
  const fill = () =>
    row.evaluate((button) => getComputedStyle(button).backgroundColor);
  await page.mouse.move(0, 0);
  expect(await fill()).toBe("rgba(0, 0, 0, 0)");
  const box = (await row.boundingBox())!;
  await page.mouse.move(box.x + 1, box.y + box.height / 2);
  await page.mouse.down();
  expect(await fill()).toBe("rgb(227, 228, 232)");
  await page.mouse.up();
  expect(pressed).toEqual(["1"]);
});

test("forced colours leave no highlighter on the typed letters", async ({
  mount,
  page,
  browserName,
}) => {
  test.skip(browserName !== "chromium", "Only Chromium emulates them.");
  await page.emulateMedia({ forcedColors: "active" });
  const list = await mount(<Matches width={402} names={["Cafe"]} query="ca" />);
  const read = (selector: string) =>
    list.locator(selector).evaluate((node) => {
      const { color, backgroundColor } = getComputedStyle(node);
      return { color, clear: /, 0\)$/.test(backgroundColor) };
    });
  const letters = await read("mark");
  expect(letters).toEqual(await read(".kozmos-match-name"));
  expect(letters.clear).toBe(true);
});
