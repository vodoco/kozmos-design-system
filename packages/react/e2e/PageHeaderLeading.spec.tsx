import { test, expect } from "@playwright/experimental-ct-react";
import type { Page } from "@playwright/test";
import React from "react";
import { boxOf } from "./drawn";
import { LeadingHeader } from "./PageHeaderLeading.fixture";

// GAP-327: what stands before a page's title, its middle on the middle of the
// title's first line, with all that shares that line.

/** The middle of the title's first line, and of everything beside it. */
const middles = async (page: Page) => {
  const line = await page.getByRole("heading", { level: 1 }).evaluate((h1) => {
    const words = document.createRange();
    words.selectNodeContents(h1);
    const [first] = words.getClientRects();
    return (first.top + first.bottom) / 2;
  });
  const middle = async (name: string, target = page.getByTestId(name)) => {
    const { top, bottom } = await boxOf(target);
    return [name, (top + bottom) / 2 - line] as const;
  };
  return [
    await middle("mark"),
    await middle("addon"),
    await middle("info", page.getByRole("button", { name: "About" })),
    await middle("action", page.getByRole("button", { name: "New site" })),
  ];
};

for (const size of ["md", "lg"] as const)
  for (const mark of ["avatar", 20, 40, 64] as const)
    test(`${size}: a mark (${mark}) and all beside the title share its line's middle`, async ({
      mount,
      page,
    }) => {
      await mount(<LeadingHeader size={size} mark={mark} />);
      for (const [name, off] of await middles(page))
        expect(Math.abs(off), `${name} is ${off} off`).toBeLessThanOrEqual(1);

      // Clear of the title by 12, and of the description by at least the 4
      // the title keeps from it.
      const box = await boxOf(page.getByTestId("mark"));
      const title = await boxOf(page.getByRole("heading", { level: 1 }));
      const words = await boxOf(page.getByText("Three sites"));
      expect(title.left - box.right).toBeCloseTo(12, 0);
      expect(words.top - box.bottom).toBeGreaterThanOrEqual(4);
      expect(words.left).toBeCloseTo(box.left, 0);
    });

test("a title that wraps keeps the mark on its first line, and beside it", async ({
  mount,
  page,
}) => {
  await mount(
    <LeadingHeader
      width={320}
      title="Northgate International Health Partnership"
    />,
  );
  const mark = await boxOf(page.getByTestId("mark"));
  const title = await boxOf(page.getByRole("heading", { level: 1 }));
  expect(title.bottom - title.top).toBeGreaterThan(40);
  expect(title.left - mark.right).toBeCloseTo(12, 0);
  const [[, off]] = await middles(page);
  expect(Math.abs(off)).toBeLessThanOrEqual(1);
  // Nothing leaves a phone's page.
  expect(
    await page
      .getByTestId("page")
      .evaluate((node) => node.scrollWidth - node.clientWidth),
  ).toBeLessThanOrEqual(0);
});

test("right to left, the mark is at the title's right", async ({
  mount,
  page,
}) => {
  await mount(<LeadingHeader dir="rtl" />);
  const mark = await boxOf(page.getByTestId("mark"));
  const title = await boxOf(page.getByRole("heading", { level: 1 }));
  expect(mark.left - title.right).toBeCloseTo(12, 0);
});

test("an Avatar's initials keep the type they have anywhere", async ({
  mount,
  page,
}) => {
  await mount(<LeadingHeader size="lg" />);
  const type = await page.getByText("NH").evaluate((node) => {
    const { fontSize, fontWeight, lineHeight } = getComputedStyle(node);
    return { fontSize, fontWeight, lineHeight };
  });
  expect(type).toEqual({
    fontSize: "14px",
    fontWeight: "500",
    lineHeight: "20px",
  });
});

test("with no mark, the header is as it was", async ({ mount, page }) => {
  await mount(<LeadingHeader mark="none" />);
  const header = page.locator('[data-slot="page-header"]');
  expect(
    await header.locator('[data-slot="page-header-leading"]').count(),
  ).toBe(0);
  const title = await boxOf(page.getByRole("heading", { level: 1 }));
  const action = await boxOf(page.getByRole("button", { name: "New site" }));
  const { top } = await boxOf(header);
  // The title's line is 32, under the band's 32, whatever stands on it.
  expect(title.top - top).toBeCloseTo(32, 0);
  expect((action.top + action.bottom) / 2 - title.top).toBeCloseTo(16, 0);
});
