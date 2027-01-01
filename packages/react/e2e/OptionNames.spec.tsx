import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator, Page } from "@playwright/test";
import React from "react";
import { OptionNames, OptionNamesPopup } from "./OptionNames.fixture";

// A name in a list goes on under itself for up to three lines and then ends
// in "…", with the detail where it was, at the row's end (decision 352,
// GAP-669). A word wider than its line cannot go on under itself: it ends in
// "…" on its own line, and the words after it follow.

/** What the page is told of: a ResizeObserver's loop is an error there. */
async function pageErrors(page: Page) {
  const errors: string[] = [];
  await page.exposeFunction("told", (message: string) => errors.push(message));
  await page.evaluate(() =>
    window.addEventListener("error", (event) =>
      (window as unknown as { told: (m: string) => void }).told(event.message),
    ),
  );
  return errors;
}

const read = (rows: Locator) =>
  rows.evaluateAll((options) =>
    options.map((option) => {
      const name = option.querySelector(".kozmos-option-label")!;
      const detail = option.querySelector(".kozmos-option-trailing")!;
      const style = getComputedStyle(name);
      const row = option.getBoundingClientRect();
      const end = detail.getBoundingClientRect();
      const box = name.getBoundingClientRect();
      const line = parseFloat(style.lineHeight);
      const rtl = style.direction === "rtl";
      return {
        lines: Math.round((box.height / line) * 100) / 100,
        // Lines the name has and the row does not show.
        cut: Math.round((name.scrollHeight - name.clientHeight) / line),
        wide: name.scrollWidth > name.clientWidth,
        ellipsis: style.display === "block" && style.textOverflow,
        detailLines: Math.round(end.height / parseFloat(style.lineHeight)),
        detailFromEnd: Math.round(
          rtl ? end.left - row.left : row.right - end.right,
        ),
        between: Math.round(rtl ? box.left - end.right : end.left - box.right),
        room: Math.round(Math.min(box.top - row.top, row.bottom - box.bottom)),
      };
    }),
  );

for (const dir of ["ltr", "rtl"] as const) {
  test(`a name takes up to three lines and its detail stays at the end, ${dir}`, async ({
    mount,
  }) => {
    const list = await mount(
      <OptionNames
        dir={dir}
        width={280}
        names={[
          "Pharmacy",
          "International departures",
          "International departures and passport control",
          "International departures and passport control on the upper level by gate 4",
        ]}
      />,
    );
    const rows = await read(list.getByRole("option"));
    expect(rows.map(({ lines, cut }) => [lines, cut])).toEqual([
      [1, 0],
      [2, 0],
      [3, 0],
      [3, expect.any(Number)],
    ]);
    expect(rows[3].cut, "the longest name goes on past three").toBeGreaterThan(
      0,
    );
    for (const row of rows) {
      expect(row.wide, "every word fits its line").toBe(false);
      expect(row.detailLines).toBe(1);
      expect(row.detailFromEnd, "the detail is 12 from the row's end").toBe(12);
      expect(row.between, "and 8 from the name").toBe(8);
      expect(row.room, "a name keeps 8 above and below").toBeGreaterThanOrEqual(
        8,
      );
    }
  });
}

test("a word wider than its line ends in an ellipsis, and the rest follows", async ({
  mount,
  page,
}) => {
  const errors = await pageErrors(page);
  const names = ["Otorhinolaryngology department", "Gate 4"];
  const list = await mount(<OptionNames width={220} names={names} />);
  const rows = list.getByRole("option");
  await expect
    .poll(async () => (await read(rows))[0])
    .toMatchObject({ wide: true, ellipsis: "ellipsis", lines: 2, cut: 0 });
  expect((await read(rows))[1]).toMatchObject({ wide: false, ellipsis: false });

  // With room for the word it is whole, on lines as any other name's.
  await list.update(<OptionNames width={320} names={names} />);
  await expect
    .poll(async () => (await read(rows))[0])
    .toMatchObject({ wide: false, ellipsis: false, lines: 2, cut: 0 });

  // One with more lines than three ends in its last line's ellipsis instead.
  await list.update(
    <OptionNames
      width={220}
      names={["Otorhinolaryngology department on the upper level by gate 4"]}
    />,
  );
  await expect
    .poll(async () => (await read(rows)).map((row) => row.cut > 0))
    .toEqual([true]);
  expect((await read(rows))[0]).toMatchObject({
    wide: true,
    ellipsis: false,
    lines: 3,
  });

  // Another name in the same row is read again.
  await list.update(
    <OptionNames width={220} names={["Gate 3", "Otorhinolaryngology"]} />,
  );
  await expect
    .poll(async () => (await read(rows)).map(({ ellipsis }) => ellipsis))
    .toEqual([false, "ellipsis"]);
  expect(errors, "the page is told of no error").toEqual([]);
});

test("a list as wide as its field is read again as the field resizes", async ({
  mount,
  page,
}) => {
  const errors = await pageErrors(page);
  const field = await mount(<OptionNamesPopup width={320} />);
  await field.getByRole("combobox").click();
  const names = page.locator("[role=option] .kozmos-option-label");
  await expect(names).toHaveCount(2);
  const marked = () =>
    names.evaluateAll((all) =>
      all.map((name) => name.hasAttribute("data-long-word")),
    );
  // The popup is resized from the field's own observer, in one delivery.
  for (const [width, long] of [
    [320, false],
    [180, true],
    [150, true],
    [320, false],
  ] as const) {
    await field.update(<OptionNamesPopup width={width} />);
    await expect
      .poll(async () =>
        names
          .first()
          .evaluate((name) => name.closest("[role=listbox]")!.clientWidth),
      )
      .toBeLessThanOrEqual(width);
    await expect.poll(marked).toEqual([long, false]);
  }
  expect(errors, "the page is told of no error").toEqual([]);
});
