import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { chart, FRAMEWORKS, open, point } from "./open";

for (const framework of FRAMEWORKS)
  test.describe(framework, () => {
    for (const theme of ["light", "dark"])
      for (const view of ["chart", "table"])
        test(`axe finds nothing in ${theme}, as a ${view}`, async ({
          page,
        }) => {
          await open(page, framework, { theme, view });
          if (view === "chart") {
            await point(page, "states", 0.4);
            await expect(chart(page, "states").tip).toHaveCount(1);
          }
          const { violations } = await new AxeBuilder({ page })
            .include("#root")
            .analyze();
          expect(
            violations.map(({ id, nodes }) => [
              id,
              nodes.map(({ html }) => html.slice(0, 160)),
            ]),
          ).toEqual([]);
        });

    test("a chart is one Tab stop, with its name and its words", async ({
      page,
    }) => {
      await open(page, framework, { only: "bars,empty" });
      const { card, control } = chart(page, "bars");
      await expect(
        card.getByRole("figure", { name: "Visits a day" }),
      ).toBeVisible();
      await expect(control).toHaveAccessibleName("Visits a day");
      await expect(control).toHaveAccessibleDescription(
        "Mon to Sun. Highest 1,260, Fri; lowest 410, Sun.",
      );
      expect(
        await page.locator("figure [tabindex], figure button").count(),
      ).toBe(1);
      await expect(chart(page, "empty").card).toContainText("No data");
    });

    test("a screen reader has the numbers as a table in either view", async ({
      page,
    }) => {
      for (const view of ["chart", "table"]) {
        await open(page, framework, { only: "bars-parts", view });
        const table = page.getByRole("table", { name: "Visits by who came" });
        await expect(table.getByRole("columnheader")).toHaveText([
          "Level",
          "Visitors",
          "Staff",
          "Contractors",
          "Total",
        ]);
        await expect(
          table.getByRole("row", { name: /^Ground/ }).getByRole("cell"),
        ).toHaveText(["340", "180", "95", "615"]);
      }
    });

    test("a chart with no parts says so as a table too", async ({ page }) => {
      await open(page, framework, { only: "empty-donut", view: "table" });
      await expect(page.getByRole("figure")).toHaveText("No data");
      await expect(page.locator("table")).toHaveCount(0);
    });

    test("a table wider than its card scrolls with the arrows", async ({
      page,
    }) => {
      await page.setViewportSize({ width: 320, height: 900 });
      await page.addInitScript(() => {
        document.addEventListener("DOMContentLoaded", () => {
          document.documentElement.style.fontSize = "200%";
        });
      });
      await open(page, framework, { only: "bars-parts", view: "table" });
      const room = page.locator(".kozmos-chart-table-room");
      await room.focus();
      await page.keyboard.press("ArrowRight");
      await expect
        .poll(() => room.evaluate((one) => one.scrollLeft))
        .toBeGreaterThan(0);
    });
  });

test("forced colours keep each mark's own", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium emulates them");
  await page.emulateMedia({ forcedColors: "active" });
  await open(page, "react");
  const fills = await chart(page, "states")
    .card.locator("path.kozmos-chart-bar")
    .evaluateAll((bars) => [
      ...new Set(bars.map((bar) => getComputedStyle(bar).fill)),
    ]);
  expect(fills).toHaveLength(3);
});
