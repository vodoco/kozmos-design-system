import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { Card } from "./ScanCard.fixture";

// Decision 354: where a scan card's code and words stand, and that nothing of
// them is cut on a narrow screen or in large text.

const card = (page: Page) => page.getByTestId("card");
const code = (page: Page) => page.getByRole("img");
const title = (page: Page) => page.getByText("Take it with you");
const words = (page: Page) => page.getByText("Scan to open the route");
const styleOf = (page: Page, name: string) =>
  card(page).evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    name,
  );

for (const dir of ["ltr", "rtl"] as const)
  test(`stands the code at the line's start with the words beside it, ${dir}`, async ({
    mount,
    page,
  }) => {
    await mount(<Card dir={dir} width={360} />);
    const [box, tile, name, line] = await Promise.all(
      [card, code, title, words].map((part) => boxOf(part(page))),
    );
    const [start, end, way] =
      dir === "ltr"
        ? (["left", "right", 1] as const)
        : (["right", "left", -1] as const);
    expect((tile[start] - box[start]) * way).toBeCloseTo(16, 1);
    expect((name[start] - tile[end]) * way).toBeCloseTo(12, 1);
    expect(line[start]).toBeCloseTo(name[start], 1);
    expect(line.top).toBeCloseTo(name.bottom, 1);
    expect(tile.top - box.top).toBeCloseTo(16, 1);
    expect(box.height).toBeCloseTo(16 + 96 + 16, 1);
    // The words are in the middle of the code's height.
    expect((name.top + line.bottom) / 2).toBeCloseTo(
      (tile.top + tile.bottom) / 2,
      1,
    );
  });

test("stands the code over its words, both in the middle", async ({
  mount,
  page,
}) => {
  await mount(<Card code={132} orientation="vertical" width={220} />);
  const [box, tile, name, line] = await Promise.all(
    [card, code, title, words].map((part) => boxOf(part(page))),
  );
  const middle = (box.left + box.right) / 2;
  for (const part of [tile, name, line])
    expect((part.left + part.right) / 2).toBeCloseTo(middle, 1);
  expect(tile.top - box.top).toBeCloseTo(16, 1);
  expect(name.top - tile.bottom).toBeCloseTo(12, 1);
  expect(box.bottom - line.bottom).toBeCloseTo(16, 1);
  await expect(words(page)).toHaveCSS("text-align", "center");
});

test("puts the words under the code where they have no room beside it", async ({
  mount,
  page,
}) => {
  const component = await mount(<Card width={270} />);
  const beside = async () =>
    (await boxOf(title(page))).left > (await boxOf(code(page))).right;
  // 270 less the code, the padding and the room between leaves 130.
  expect(await beside()).toBe(true);
  await component.update(<Card width={260} />);
  expect(await beside()).toBe(false);
  expect((await boxOf(title(page))).left).toBeCloseTo(
    (await boxOf(code(page))).left,
    1,
  );
  await component.update(<Card width={320} />);
  expect(await beside()).toBe(true);
  await page.evaluate(() => (document.documentElement.style.fontSize = "200%"));
  expect(await beside(), "at twice the text").toBe(false);
});

for (const theme of ["light", "dark"] as const)
  test(`is the pale grey with no edge and no shadow, its corner round the tile's, ${theme}`, async ({
    mount,
    page,
  }) => {
    await mount(<Card theme={theme} />);
    await expect(card(page)).toHaveCSS(
      "background-color",
      theme === "light" ? "rgb(241, 242, 244)" : "rgb(12, 13, 14)",
    );
    await expect(card(page)).toHaveCSS("box-shadow", "none");
    await expect(card(page)).toHaveCSS("border-top-width", "0px");
    const corner = parseFloat(await styleOf(page, "border-top-left-radius"));
    const padding = parseFloat(await styleOf(page, "padding-top"));
    expect(corner).toBe(24);
    // Decision 313: the inner corner is the outer one less the room between.
    await expect(code(page)).toHaveCSS(
      "border-top-left-radius",
      `${corner - padding}px`,
    );
  });

for (const orientation of ["horizontal", "vertical"] as const)
  for (const [size, text] of [
    ["at the reader's own size", "100%"],
    ["at twice the text", "200%"],
  ])
    for (const say of ["en", "de"] as const)
      test(`cuts nothing 320 wide, ${orientation}, ${size}, ${say}`, async ({
        mount,
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await mount(
          <Card
            code={orientation === "vertical" ? 132 : 96}
            orientation={orientation}
            {...(say === "de" && {
              title: "Zum Mitnehmen auf Ihr Smartphone",
              description:
                "Scannen, um die Wegbeschreibung zur Notaufnahmeanmeldung zu öffnen.",
            })}
          />,
        );
        await page.evaluate(
          (text) => (document.documentElement.style.fontSize = text),
          text,
        );
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(320);
        const box = await boxOf(card(page));
        const inner = await card(page).evaluate((card) =>
          [...card.querySelectorAll("svg, p")].map((part) => {
            const range = document.createRange();
            range.selectNodeContents(part);
            const { left, right, top, bottom } =
              part.tagName === "P"
                ? range.getBoundingClientRect()
                : part.getBoundingClientRect();
            return { left, right, top, bottom };
          }),
        );
        expect(inner).toHaveLength(3);
        const edge = text === "200%" ? 32 : 16;
        for (const part of inner) {
          expect(part.left).toBeGreaterThanOrEqual(box.left + edge - 0.5);
          expect(part.right).toBeLessThanOrEqual(box.right - edge + 0.5);
          expect(part.top).toBeGreaterThanOrEqual(box.top + edge - 0.5);
          expect(part.bottom).toBeLessThanOrEqual(box.bottom - edge + 0.5);
        }
        // Nothing meets the code.
        const [tile, name, line] = inner;
        for (const part of [name, line])
          expect(part.left >= tile.right || part.top >= tile.bottom).toBe(true);
        expect((await boxOf(code(page))).width).toBeCloseTo(
          orientation === "vertical" ? 132 : 96,
          1,
        );
      });

test("is read as an image and its words", async ({ mount, page }) => {
  await mount(<Card titleLevel={3} />);
  await expect(page.locator("#root")).toMatchAriaSnapshot(`
    - img "Opens the route on your phone"
    - heading "Take it with you" [level=3]
    - paragraph: Scan to open the route on your phone.
  `);
});
