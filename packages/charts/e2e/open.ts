import type { Page } from "@playwright/test";

export const FRAMEWORKS = ["react", "vue"] as const;
export type Framework = (typeof FRAMEWORKS)[number];

/** Opens the page of charts, drawn and measured. */
export async function open(
  page: Page,
  framework: Framework,
  asked: Record<string, string> = {},
) {
  await page.goto(`/?${new URLSearchParams({ framework, ...asked })}`);
  await page.locator("figure").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // A plot is measured as it is mounted, and drawn on the frame after.
  await page.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() => requestAnimationFrame(done)),
      ),
  );
}

export const chart = (page: Page, id: string) => {
  const card = page.getByTestId(id);
  return {
    card,
    control: card.getByRole("slider"),
    tip: card.locator(".kozmos-chart-tip"),
  };
};

/** Puts the mouse over a share of the chart: 0 is its left, 1 its right. */
export async function point(
  page: Page,
  id: string,
  across: number,
  down = 0.5,
) {
  const { card, control } = chart(page, id);
  await card.scrollIntoViewIfNeeded();
  const box = await control.boundingBox();
  if (!box) throw new Error(`${id} is not drawn`);
  await page.mouse.move(box.x + box.width * across, box.y + box.height * down);
}
