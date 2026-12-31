import { expect, test, type Page } from "@playwright/test";
import { charts } from "./page/charts";
import { chart, FRAMEWORKS, open } from "./open";

const colours = { ramp: ["#cad9fc"], mark: "#1051e8", surface: "#ffffff" };
const read = charts({ ...colours, empty: "#e3e4e8" }).flatMap((shown) =>
  shown.kind === "map" || shown.id.startsWith("empty") ? [] : [shown],
);

/** What stands out of its card, or lies over another of its kind. */
const faults = (page: Page) =>
  page.evaluate(() => {
    const found: string[] = [];
    const page = document.documentElement;
    if (page.scrollWidth > page.clientWidth)
      found.push(`the page is ${page.scrollWidth} in ${page.clientWidth}`);
    for (const card of document.querySelectorAll<HTMLElement>("section")) {
      const { left, right } = card.getBoundingClientRect();
      const boxes = (of: string) =>
        [...card.querySelectorAll<HTMLElement>(of)].map((one) => ({
          words: one.textContent ?? "",
          box: one.getBoundingClientRect(),
        }));
      for (const { words, box } of boxes(
        ".kozmos-chart-total, .kozmos-chart-name, .kozmos-chart-numbers > bdi, .kozmos-chart-rows > span > span, .kozmos-chart-legend > li, .kozmos-chart-part, .kozmos-chart-tip, .kozmos-chart-middle > span, .kozmos-chart-keys > span",
      ))
        if (box.left < left - 0.5 || box.right > right + 0.5)
          found.push(`${card.dataset.testid}: "${words}" stands out`);
      for (const kind of [
        ".kozmos-chart-name",
        ".kozmos-chart-total",
        ".kozmos-chart-numbers > bdi",
      ]) {
        const all = boxes(kind);
        all.forEach(({ words, box }, at) => {
          for (const other of all.slice(at + 1))
            if (
              box.left < other.box.right - 0.5 &&
              other.box.left < box.right - 0.5 &&
              box.top < other.box.bottom - 0.5 &&
              other.box.top < box.bottom - 0.5
            )
              found.push(
                `${card.dataset.testid}: "${words}" over "${other.words}"`,
              );
        });
      }
    }
    return found;
  });

for (const framework of FRAMEWORKS)
  for (const dir of ["ltr", "rtl"])
    test.describe(`${framework} ${dir}`, () => {
      for (const width of [320, 768, 1280])
        test(`at ${width} wide everything stays in its card`, async ({
          page,
        }) => {
          await page.setViewportSize({ width, height: 900 });
          await open(page, framework, { dir });
          expect(await faults(page)).toEqual([]);
        });

      test("at 320 wide and twice the text size too", async ({ page }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await page.addInitScript(() => {
          document.addEventListener("DOMContentLoaded", () => {
            document.documentElement.style.fontSize = "200%";
          });
        });
        await open(page, framework, { dir });
        expect(await faults(page)).toEqual([]);
      });

      test("what any step says stays in its card at 320 wide", async ({
        page,
      }) => {
        await page.setViewportSize({ width: 320, height: 900 });
        await open(page, framework, { dir });
        const found: string[] = [];
        for (const { id, kind, props } of read) {
          const { control, tip } = chart(page, id);
          const names =
            "data" in props
              ? props.data.map(({ label }) => label)
              : props.parts.map(({ label }) => label);
          const down =
            (await control.getAttribute("aria-orientation")) === "vertical";
          await control.focus();
          await page.keyboard.press("Home");
          for (const name of names) {
            await expect(control).toHaveAttribute(
              "aria-valuetext",
              new RegExp(`^${name}: `),
            );
            if (kind !== "donut") await expect(tip).toContainText(name);
            found.push(...(await faults(page)).map((one) => `${name}, ${one}`));
            await page.keyboard.press(
              down ? "ArrowDown" : dir === "rtl" ? "ArrowLeft" : "ArrowRight",
            );
          }
        }
        expect(found).toEqual([]);
      });
    });
