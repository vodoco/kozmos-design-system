import { test, expect } from "@playwright/experimental-ct-react";
import type { Locator } from "@playwright/test";
import React from "react";
import { boxOf, wordLines } from "./drawn";
import { Description, EditedDay, Tour } from "./LinkUnderText.fixture";

// A link-style button under text starts where the text starts (Olcay,
// 2026-12-24): its side padding pushed its words 12 or 16 in from the line
// above. Read from the words themselves, in both directions.

type Dir = "ltr" | "rtl";

/** How far a link's words start in from the text's, in reading order. */
async function startsIn(link: Locator, text: Locator, dir: Dir) {
  const [words] = await wordLines(link);
  const lines = await wordLines(text);
  return dir === "ltr"
    ? words.left - Math.min(...lines.map((line) => line.left))
    : Math.max(...lines.map((line) => line.right)) - words.right;
}

for (const dir of ["ltr", "rtl"] as const) {
  for (const presentation of ["inline", "panel", "sheet"] as const)
    test(`${dir}, ${presentation}: a place's Read more starts where its description does`, async ({
      mount,
    }) => {
      const component = await mount(
        <Description
          dir={dir}
          presentation={presentation}
          more="Read more"
          less="Read less"
        />,
      );
      const text = component.locator(".kozmos-poi-description");
      const more = component.getByRole("button", { name: "Read more" });
      expect
        .soft(Math.abs(await startsIn(more, text, dir)))
        .toBeLessThanOrEqual(1);
      await more.click();
      const less = component.getByRole("button", { name: "Read less" });
      expect
        .soft(Math.abs(await startsIn(less, text, dir)))
        .toBeLessThanOrEqual(1);
      // Its focus ring reaches 4 out of its box, inside the panel's edge.
      const card = await boxOf(component.getByTestId("card"));
      const box = await boxOf(less);
      expect(box.left - card.left).toBeGreaterThanOrEqual(4);
      expect(card.right - box.right).toBeGreaterThanOrEqual(4);
    });

  test(`${dir}: a short Read more is still 44 by 44`, async ({ mount }) => {
    const component = await mount(
      <Description dir={dir} presentation="panel" more="Plus" less="Moins" />,
    );
    const more = component.getByRole("button", { name: "Plus" });
    const [words] = await wordLines(more);
    expect(words.right - words.left).toBeLessThan(44);
    const box = await boxOf(more);
    expect([box.width, box.height]).toEqual([44, 44]);
    expect(
      Math.abs(
        await startsIn(more, component.locator(".kozmos-poi-description"), dir),
      ),
    ).toBeLessThanOrEqual(1);
  });

  for (const actions of [false, true])
    test(`${dir}: a tour's dismiss link starts where its text does, ${actions ? "beside its actions" : "alone"}`, async ({
      mount,
      page,
    }) => {
      await mount(<Tour dir={dir} dismiss="Skip" actions={actions} />);
      const card = page.getByRole("dialog");
      const link = card.getByRole("button", { name: "Skip" });
      const body = card.getByText("Three short tours of the map.");
      await expect(link).toBeVisible();
      await card.evaluate((element) =>
        Promise.all(element.getAnimations().map((a) => a.finished)),
      );
      expect
        .soft(Math.abs(await startsIn(link, body, dir)))
        .toBeLessThanOrEqual(1);
      const box = await boxOf(link);
      expect.soft(box.width).toBeGreaterThanOrEqual(44);
      expect.soft(box.height).toBeGreaterThanOrEqual(44);
      const edge = await boxOf(card);
      expect(box.left - edge.left).toBeGreaterThanOrEqual(4);
      expect(edge.right - box.right).toBeGreaterThanOrEqual(4);
    });

  test(`${dir}: an edited day's way back starts where its name does`, async ({
    mount,
  }) => {
    const component = await mount(<EditedDay dir={dir} />);
    const links = component.getByRole("button", {
      name: "Reset to multiple values",
    });
    await expect(links).toHaveCount(2);
    for (const [index, day] of ["Monday", "Tuesday"].entries()) {
      const link = links.nth(index);
      expect
        .soft(
          Math.abs(
            await startsIn(
              link,
              component.getByText(day, { exact: true }),
              dir,
            ),
          ),
          day,
        )
        .toBeLessThanOrEqual(1);
      const box = await boxOf(link);
      expect.soft(box.width, day).toBeGreaterThanOrEqual(44);
      expect.soft(box.height, day).toBeGreaterThanOrEqual(44);
    }
  });
}
