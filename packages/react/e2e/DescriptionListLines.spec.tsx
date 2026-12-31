import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf, wordLines } from "./drawn";
import { LongValue } from "./DescriptionListLines.fixture";

// GAP-331: a long value shows its first lines and a link that shows the rest.

const LINE = 20;
const words = (page: Page) => page.getByText(/^Merged on 12 March/);
const link = (page: Page, name: string) => page.getByRole("button", { name });
const heightOf = async (page: Page) => (await boxOf(words(page))).height;

for (const maxLines of [1, 2, 3])
  test(`${maxLines} lines, then all of them, then ${maxLines} again`, async ({
    mount,
    page,
  }) => {
    await mount(<LongValue maxLines={maxLines} />);
    expect(await heightOf(page)).toBeCloseTo(maxLines * LINE, 0);
    const more = link(page, "Read more");
    await expect(more).toHaveAttribute("aria-expanded", "false");
    await expect(more).toHaveAttribute(
      "aria-controls",
      (await words(page).getAttribute("id"))!,
    );

    // By keyboard: the focus stays on the link as its words change.
    await more.focus();
    await page.keyboard.press("Enter");
    const less = link(page, "Read less");
    await expect(less).toBeFocused();
    await expect(less).toHaveAttribute("aria-expanded", "true");
    expect(await heightOf(page)).toBeGreaterThan(6 * LINE);

    await less.click();
    await expect(link(page, "Read more")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(await heightOf(page)).toBeCloseTo(maxLines * LINE, 0);
  });

for (const dir of ["ltr", "rtl"] as const)
  test(`${dir}: the link starts where the value does`, async ({
    mount,
    page,
  }) => {
    await mount(<LongValue dir={dir} />);
    const [label] = await wordLines(link(page, "Read more"));
    const value = await boxOf(words(page));
    expect(
      Math.abs(
        dir === "ltr" ? label.left - value.left : value.right - label.right,
      ),
    ).toBeLessThanOrEqual(1);
    expect((await boxOf(link(page, "Read more"))).height).toBe(44);
  });

test("a value that fits has no link, and gets one when its room shrinks", async ({
  mount,
  page,
}) => {
  await mount(<LongValue width={1200} />);
  await expect(words(page)).toBeVisible();
  await expect(link(page, "Read more")).toHaveCount(0);
  await expect(words(page)).not.toHaveAttribute("data-clamped");

  await page.getByRole("button", { name: "Narrow" }).click();
  await expect(link(page, "Read more")).toBeVisible();
  expect(await heightOf(page)).toBeCloseTo(3 * LINE, 0);

  await page.getByRole("button", { name: "Widen" }).click();
  await expect(link(page, "Read more")).toHaveCount(0);
});

test("exactly as many lines as it may show is not a long value", async ({
  mount,
  page,
}) => {
  let list = await mount(<LongValue maxLines={40} />);
  const lines = Math.round((await heightOf(page)) / LINE);
  await expect(link(page, "Read more")).toHaveCount(0);

  await list.unmount();
  list = await mount(<LongValue maxLines={lines} />);
  await expect(link(page, "Read more")).toHaveCount(0);
  await list.unmount();
  await mount(<LongValue maxLines={lines - 1} />);
  await expect(link(page, "Read more")).toHaveCount(1);
});

test("tags that fit keep the room between them", async ({ mount, page }) => {
  await mount(<LongValue />);
  const first = await boxOf(page.getByTestId("first"));
  const second = await boxOf(page.getByTestId("second"));
  expect(second.left - first.right).toBeCloseTo(4, 0);
});
