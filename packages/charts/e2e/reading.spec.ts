import { expect, test } from "@playwright/test";
import { chart, FRAMEWORKS, open, point } from "./open";

for (const framework of FRAMEWORKS)
  test.describe(framework, () => {
    test("a mouse reads the step it is over, and stops as it leaves", async ({
      page,
    }) => {
      await open(page, framework);
      const { control, tip } = chart(page, "bars");
      await expect(tip).toHaveCount(0);
      // The fourth of seven days.
      await point(page, "bars", 0.5);
      await expect(tip).toHaveText("Thu980Visits");
      await expect(control).toHaveAttribute("aria-valuetext", "Thu: 980");
      await expect(control).toHaveAttribute("aria-valuenow", "4");
      await point(page, "bars", 0.97);
      await expect(tip).toHaveText("Sun410Visits");
      await page.mouse.move(1, 1);
      await expect(tip).toHaveCount(0);
    });

    test("a line's step says every line's value, with a dot on each", async ({
      page,
    }) => {
      await open(page, framework);
      const { card, control, tip } = chart(page, "lines");
      await point(page, "lines", 0.99);
      await expect(tip).toHaveText("December78KThis year45KLast year");
      await expect(control).toHaveAttribute(
        "aria-valuetext",
        "December: This year 78K, Last year 45K",
      );
      await expect(card.locator("circle.kozmos-chart-dot")).toHaveCount(2);
    });

    test("a gap in a line is said, and has no dot", async ({ page }) => {
      await open(page, framework);
      const { card, tip } = chart(page, "gaps");
      await point(page, "gaps", 0.29);
      await expect(tip).toHaveText("10–Visits");
      await expect(card.locator("circle.kozmos-chart-dot")).toHaveCount(0);
    });

    test("a bar's parts are read with what they come to", async ({ page }) => {
      await open(page, framework);
      const { control, tip } = chart(page, "bars-along");
      await point(page, "bars-along", 0.3, 0.9);
      await expect(tip).toHaveText(
        "Ground340Visitors180Staff95Contractors615Total",
      );
      await expect(control).toHaveAttribute(
        "aria-valuetext",
        "Ground: Visitors 340, Staff 180, Contractors 95, Total 615",
      );
    });

    test("the arrows, Home and End read a plot from one Tab stop", async ({
      page,
    }) => {
      await open(page, framework, { only: "bars" });
      const { control, tip } = chart(page, "bars");
      await control.focus();
      await page.keyboard.press("ArrowRight");
      await expect(tip).toContainText("Tue");
      await page.keyboard.press("ArrowRight");
      await expect(tip).toContainText("Wed");
      await page.keyboard.press("ArrowLeft");
      await expect(tip).toContainText("Tue");
      await page.keyboard.press("End");
      await expect(tip).toContainText("Sun");
      await page.keyboard.press("ArrowRight");
      await expect(tip).toContainText("Sun");
      await page.keyboard.press("Home");
      await expect(tip).toContainText("Mon");
      await page.keyboard.press("Escape");
      await expect(tip).toHaveCount(0);
      await expect(control).toBeFocused();
      await page.keyboard.press("ArrowRight");
      await expect(tip).toContainText("Tue");
    });

    test("right to left, the arrow points where the step is", async ({
      page,
    }) => {
      await open(page, framework, { dir: "rtl", only: "bars" });
      const { control, tip } = chart(page, "bars");
      await control.focus();
      await page.keyboard.press("ArrowLeft");
      await expect(tip).toContainText("Tue");
      await page.keyboard.press("ArrowRight");
      await expect(tip).toContainText("Mon");
      // The first day is at the right.
      await point(page, "bars", 0.97);
      await expect(tip).toContainText("Mon");
      await point(page, "bars", 0.03);
      await expect(tip).toContainText("Sun");
    });

    test("rows are read down with the arrow down", async ({ page }) => {
      await open(page, framework, { only: "bars-along" });
      const { control, tip } = chart(page, "bars-along");
      await expect(control).toHaveAttribute("aria-orientation", "vertical");
      await control.focus();
      await page.keyboard.press("ArrowDown");
      await expect(tip).toContainText("Level 2");
      await page.keyboard.press("ArrowUp");
      await expect(tip).toContainText("Level 3");
    });

    test("a donut's part is read on its ring, by its name and with the arrows", async ({
      page,
    }) => {
      await open(page, framework, { only: "donut" });
      const { card, control } = chart(page, "donut");
      const middle = card.locator(".kozmos-chart-middle");
      const read = card.locator(".kozmos-chart-part[data-read]");
      await expect(middle).toHaveText("20levels");
      const ring = await card.locator(".kozmos-chart-ring").boundingBox();
      if (!ring) throw new Error("no ring");
      // The right of the ring, then its middle, where there is no part.
      await page.mouse.move(ring.x + ring.width - 10, ring.y + ring.height / 2);
      await expect(middle).toHaveText("11Published");
      await expect(read).toHaveText("Published11");
      await page.mouse.move(ring.x + ring.width / 2, ring.y + ring.height / 2);
      await expect(middle).toHaveText("20levels");
      await card
        .locator(".kozmos-chart-part")
        .filter({ hasText: "Failed" })
        .hover();
      await expect(middle).toHaveText("2Failed");
      await expect(control).toHaveAttribute("aria-valuetext", "Failed: 2, 10%");
      await page.mouse.move(1, 1);
      await expect(middle).toHaveText("20levels");
      await control.focus();
      await page.keyboard.press("Home");
      await expect(middle).toHaveText("11Published");
      await page.keyboard.press("ArrowDown");
      await expect(middle).toHaveText("4In review");
    });

    test("Escape closes what is read before the dialog the chart is in", async ({
      page,
    }) => {
      await open(page, framework, { only: "bars" });
      const { control, tip } = chart(page, "bars");
      await page.evaluate(() => {
        document.body.dataset.escapes = "0";
        document.addEventListener("keydown", (event) => {
          if (event.key === "Escape")
            document.body.dataset.escapes = String(
              Number(document.body.dataset.escapes) + 1,
            );
        });
      });
      await control.focus();
      await page.keyboard.press("ArrowRight");
      await expect(tip).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(tip).toHaveCount(0);
      await expect(page.locator("body")).toHaveAttribute("data-escapes", "0");
      await page.keyboard.press("Escape");
      await expect(page.locator("body")).toHaveAttribute("data-escapes", "1");
    });
  });

test.describe("by touch", () => {
  test.use({ hasTouch: true });
  for (const framework of FRAMEWORKS)
    test(`${framework}: what a finger read stays until a press elsewhere`, async ({
      page,
    }) => {
      await open(page, framework, { only: "bars" });
      const { card, control, tip } = chart(page, "bars");
      const box = await control.boundingBox();
      if (!box) throw new Error("not drawn");
      await page.touchscreen.tap(
        box.x + box.width * 0.5,
        box.y + box.height * 0.5,
      );
      await expect(tip).toHaveText("Thu980Visits");
      await card.getByRole("heading").tap();
      await expect(tip).toHaveCount(0);
    });
});
