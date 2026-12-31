import { expect, test } from "@playwright/test";
import type { MapChartColours } from "../src/map";
import { FRAMEWORKS, open } from "./open";

const swatches = (id: string) => `[data-testid="${id}"] .kozmos-chart-swatch`;

for (const framework of FRAMEWORKS)
  test(`${framework}: a map's legend has the map's own colours and ranges`, async ({
    page,
  }) => {
    await open(page, framework);
    const steps = page.getByTestId("map-steps").locator(".kozmos-chart-keys");
    await expect(steps.locator("> span")).toHaveText([
      "0–49",
      "50–99",
      "100–199",
      "200–399",
      "400+",
      "No data",
    ]);
    // The theme's 100, 300, 400, 600 and 800, and the page's own grey.
    expect(
      await page
        .locator(swatches("map-steps"))
        .evaluateAll((all) =>
          all.map((one) => getComputedStyle(one).backgroundColor),
        ),
    ).toEqual([
      "rgb(202, 217, 252)",
      "rgb(126, 162, 246)",
      "rgb(88, 135, 243)",
      "rgb(16, 81, 232)",
      "rgb(11, 54, 156)",
      "rgb(227, 228, 232)",
    ]);
    await expect(
      page.getByTestId("map-ramp").locator(".kozmos-chart-keys"),
    ).toHaveText("LessMore");
    await expect(
      page.getByRole("figure", { name: "Visits by space" }),
    ).toContainText("Highest 460, Gate A; lowest 31, Atrium.");
    await expect(page.getByTestId("map-empty").locator("figure")).toHaveText(
      "No data",
    );
  });

test("a map's steps stand in one row, or one below another", async ({
  page,
}) => {
  const rows = async (width: number) => {
    await page.setViewportSize({ width, height: 900 });
    const tops = await page
      .getByTestId("map-steps")
      .locator(".kozmos-chart-keys > span")
      .evaluateAll((all) => all.map((one) => one.getBoundingClientRect().top));
    return new Set(tops.map(Math.round)).size;
  };
  await open(page, "react", { only: "map-steps" });
  // The five steps, and what has no value under them.
  expect(await rows(420)).toBe(2);
  expect(await rows(320)).toBe(6);
  // Every line's words start where the others' do, right to left as well.
  await open(page, "react", { only: "map-steps", dir: "rtl" });
  const starts = await page
    .getByTestId("map-steps")
    .locator(".kozmos-chart-keys > span > span:last-child")
    .evaluateAll((all) =>
      all.map((one) => {
        const words = document.createRange();
        words.selectNodeContents(one);
        return Math.round(words.getBoundingClientRect().right);
      }),
    );
  expect(new Set(starts).size).toBe(1);
});

test("a map's circles in the legend are as wide as on the map", async ({
  page,
}) => {
  await open(page, "react");
  expect(
    await page
      .locator(swatches("map-circles"))
      .evaluateAll((all) =>
        all.map((one) => [
          (one as HTMLElement).offsetWidth,
          (one as HTMLElement).offsetHeight,
        ]),
      ),
  ).toEqual([
    [32, 32],
    [45, 45],
  ]);
});

test("the page's colours are read as its theme and its client have them", async ({
  page,
}) => {
  await open(page, "react", { theme: "dark" });
  const read = () =>
    page.evaluate(() =>
      (
        window as unknown as {
          pageColours: (inside: Element) => MapChartColours;
        }
      ).pageColours(document.getElementById("root") as HTMLElement),
    );
  const dark = await read();
  expect(dark.surface).toBe("#000000");
  await page.evaluate(() => {
    document
      .getElementById("root")
      ?.style.setProperty(
        "--primitives-colors-theme-600",
        "color-mix(in oklab, red 50%, red)",
      );
  });
  expect((await read()).mark).toBe("#ff0000");
  expect(await page.locator("#root > span").count()).toBe(0);
});
