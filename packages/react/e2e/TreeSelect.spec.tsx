import { expect, test } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import { BesideASelect, InOtherLayouts } from "./TreeSelect.fixture";

// GAP-322: what only a browser shows of TreeSelect.
const field = (page: Page) =>
  page.locator('button[role="combobox"][aria-haspopup="tree"]');
const panel = (page: Page) => page.locator(".kozmos-popover");
const row = (page: Page, id: string) => page.locator(`[data-tree-id="${id}"]`);
const settled = (page: Page) =>
  panel(page).evaluate((box) =>
    Promise.all(box.getAnimations().map((animation) => animation.finished)),
  );

test("the closed field is Select's, to the pixel", async ({ mount, page }) => {
  await mount(<BesideASelect value="healthcare" />);
  const look = (selector: string) =>
    page.locator(selector).evaluate((element) => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const words = element.querySelector("svg")!.previousElementSibling!;
      const range = document.createRange();
      range.selectNodeContents(
        document.createTreeWalker(words, NodeFilter.SHOW_TEXT).nextNode()!,
      );
      const text = range.getBoundingClientRect();
      const mark = element.querySelector("svg")!.getBoundingClientRect();
      return {
        width: box.width,
        height: box.height,
        border: style.border,
        radius: style.borderRadius,
        fill: style.backgroundColor,
        colour: getComputedStyle(words).color,
        font: getComputedStyle(words).font,
        // To a tenth: WebKit places a box inside a box a hundredth off.
        textLeft: Math.round((text.left - box.left) * 10) / 10,
        textTop: Math.round((text.top - box.top) * 10) / 10,
        mark: [mark.left - box.left, mark.top - box.top, mark.width],
      };
    });
  expect(await look('[aria-label="Client type"]')).toEqual(
    await look('[aria-label="Plain"]'),
  );
});

for (const dir of ["ltr", "rtl"] as const)
  test(`a long path is cut at its start, ${dir}`, async ({ mount, page }) => {
    await mount(<BesideASelect value="c" long dir={dir} />);
    const cut = await field(page).evaluate((button) => {
      const box = button.querySelector("bdi bdi")!.getBoundingClientRect();
      const arrow = button.querySelector("svg")!.getBoundingClientRect();
      const words = document.createTreeWalker(
        button.querySelector("bdi")!,
        NodeFilter.SHOW_TEXT,
      );
      const place = (find: string) => {
        words.currentNode = words.root;
        while (words.nextNode())
          if (words.currentNode.textContent!.includes(find)) {
            const range = document.createRange();
            range.selectNodeContents(words.currentNode);
            return range.getBoundingClientRect();
          }
        throw new Error(find);
      };
      const [first, last] = [place("Harbour"), place("Eye clinic")];
      return {
        height: button.getBoundingClientRect().height,
        arrow: arrow.width,
        // Between the words and the arrow.
        gap: Math.max(arrow.left - box.right, box.left - arrow.right),
        // How far each end is past the box, on its own side.
        left: box.left - Math.min(first.left, last.left),
        right: Math.max(first.right, last.right) - box.right,
      };
    });
    expect(cut.height).toBe(
      await page
        .locator('[aria-label="Plain"]')
        .evaluate((element) => element.getBoundingClientRect().height),
    );
    expect(cut.arrow).toBe(16);
    expect(cut.gap).toBeCloseTo(8, 0);
    // The path's end stays: at the right, or at the left right to left.
    const [start, end] =
      dir === "ltr" ? [cut.left, cut.right] : [cut.right, cut.left];
    expect(start).toBeGreaterThan(40);
    expect(end).toBeLessThan(1);
  });

test("a long path never widens what holds it, and a short one is given its room", async ({
  mount,
  page,
}) => {
  await mount(<InOtherLayouts />);
  const width = (name: string) =>
    page
      .locator(`button[aria-label="${name}"]`)
      .evaluate((element) => element.getBoundingClientRect().width);
  expect(await width("Long")).toBe(280);
  // In a row that gives each what it asks for, as wide as a Select's.
  expect(await width("Short")).toBeCloseTo(await width("Plain"), 0);
});

test("the list has 12 round its rows, and is as wide as the field", async ({
  mount,
  page,
}) => {
  await mount(<BesideASelect />);
  await field(page).click();
  await settled(page);
  const box = (await panel(page).boundingBox())!;
  const first = (await row(page, "aviation").boundingBox())!;
  const at = (await field(page).boundingBox())!;
  expect(box.width).toBe(280);
  expect(box.x).toBe(at.x);
  expect(box.y).toBeCloseTo(at.y + at.height + 4, 0);
  // Its edge is 1.
  expect(first.x - box.x).toBeCloseTo(13, 0);
  expect(first.y - box.y).toBeCloseTo(13, 0);
  expect(first.height).toBe(32);
  expect(box.height).toBeLessThanOrEqual(384);
});

test("a narrow field's list is 256 wide", async ({ mount, page }) => {
  await mount(<BesideASelect width={160} />);
  await field(page).click();
  await settled(page);
  expect((await panel(page).boundingBox())!.width).toBe(256);
});

for (const bottom of [false, true])
  test(`opens at the choice, in view with 12 past it${bottom ? ", above the field" : ""}`, async ({
    mount,
    page,
  }) => {
    await mount(<BesideASelect value="kind-20" bottom={bottom} />);
    const before = await page.evaluate(() => window.scrollY);
    await field(page).focus();
    await page.keyboard.press("ArrowDown");
    await settled(page);
    await expect(row(page, "kind-20")).toBeFocused();
    await expect
      .poll(async () => {
        const box = (await panel(page).boundingBox())!;
        const at = (await row(page, "kind-20").boundingBox())!;
        return (
          at.y >= box.y + 12 && at.y + at.height <= box.y + box.height - 12
        );
      })
      .toBe(true);
    expect(await page.evaluate(() => window.scrollY)).toBe(before);
    await page.keyboard.press("End");
    await expect(row(page, "sector-23")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panel(page)).toHaveCount(0);
    await expect(field(page)).toBeFocused();
    await expect(page.getByTestId("chosen")).toHaveText("sector-23");
  });

test("Escape and a press outside close it, and choose nothing", async ({
  mount,
  page,
}) => {
  await mount(<BesideASelect value="clinic" />);
  await field(page).click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Escape");
  await expect(panel(page)).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  await field(page).click();
  await expect(row(page, "clinic")).toBeFocused();
  // Drawn, first: Radix hears a press outside a moment after it opens.
  await settled(page);
  await page.mouse.click(700, 500);
  await expect(panel(page)).toHaveCount(0);
  await expect(page.getByTestId("chosen")).toHaveText("clinic");
});

test("fits a phone 320 wide, and scrolls nothing sideways", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await mount(<BesideASelect value="c" long width={400} />);
  await field(page).click();
  await settled(page);
  const box = (await panel(page).boundingBox())!;
  expect(box.x).toBeGreaterThanOrEqual(8);
  expect(box.x + box.width).toBeLessThanOrEqual(312);
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    ),
  ).toBe(0);
  expect(
    await panel(page).evaluate((list) => list.scrollWidth - list.clientWidth),
  ).toBe(0);
});

test.describe("on a touch screen", () => {
  test.use({ hasTouch: true });
  test("a row is 44 tall", async ({ mount, page, browserName }) => {
    test.skip(browserName !== "chromium", "only Chromium's touch is coarse");
    await mount(<BesideASelect leavesOnly />);
    await field(page).tap();
    await settled(page);
    const coarse = await page.evaluate(
      () => matchMedia("(any-pointer: coarse)").matches,
    );
    test.skip(!coarse, "no coarse pointer here");
    expect(
      (await row(page, "healthcare").boundingBox())!.height,
    ).toBeGreaterThanOrEqual(44);
    await row(page, "healthcare").tap();
    await expect(row(page, "clinic")).toBeVisible();
  });
});
