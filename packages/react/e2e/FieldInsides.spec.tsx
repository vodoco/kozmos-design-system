import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import {
  ChipFields,
  LabelledSliders,
  OpenColorPicker,
} from "./FieldInsides.fixture";

// What stands inside a field stands evenly in it (the owner, 29 Dec 2026):
// each platform's test holds the same four rules.

for (const touch of [false, true])
  test.describe(touch ? "on touch" : "under a mouse", () => {
    test.use({
      hasTouch: touch,
      isMobile: async ({ browserName }, use) =>
        use(touch && browserName !== "firefox"),
    });

    for (const [density, inset] of [
      ["touch", 8],
      ["compact", 6],
    ] as const)
      test(`a field's chips stand ${inset} in on every side, ${density}`, async ({
        mount,
        page,
      }) => {
        await mount(<ChipFields density={density} />);
        const fields = await page.getByTestId("fields").evaluate((root) =>
          [
            ...root.querySelectorAll(
              ".kozmos-multiselect-field, .kozmos-chip-input",
            ),
          ].map((field) => {
            const box = field.getBoundingClientRect();
            const chips = [
              ...field.querySelectorAll(".kozmos-chip-group > span"),
            ].map((chip) => chip.getBoundingClientRect());
            const input = field.querySelector("input")!.getBoundingClientRect();
            const last = chips.at(-1)!;
            return {
              name: field.querySelector("input")!.getAttribute("aria-label"),
              chips: chips.length,
              start: chips[0].left - box.left,
              top: chips[0].top - box.top,
              // Under the last row, whichever of the two is on it.
              end: box.bottom - Math.max(last.bottom, input.bottom),
              tall: chips[0].height,
            };
          }),
        );
        expect(fields).toHaveLength(9);
        for (const field of fields)
          expect(field).toEqual({
            ...field,
            chips: 2,
            start: inset,
            top: inset,
            end: inset,
            tall: 28,
          });
      });

    test("a chip's cross stands 12 from its words, as in Figma", async ({
      mount,
      page,
    }) => {
      await mount(<ChipFields />);
      const gaps = await page.getByTestId("fields").evaluate((root) =>
        [...root.querySelectorAll(".kozmos-chip-remove")].map((remove) => {
          const words = document.createRange();
          words.selectNodeContents(
            remove.parentElement!.querySelector(".truncate")!,
          );
          return (
            Math.round(
              (remove.querySelector("svg")!.getBoundingClientRect().left -
                words.getBoundingClientRect().right) *
                2,
            ) / 2
          );
        }),
      );
      expect(gaps).toHaveLength(18);
      expect([...new Set(gaps)]).toEqual([12]);
    });

    test("a slider's label is as far from its thumb as a field's from its field", async ({
      mount,
      page,
    }) => {
      const drawn = await mount(<LabelledSliders />);
      const gaps = await drawn.evaluate((root) => {
        const words = [...root.querySelectorAll("label")];
        return words.map((label) => {
          const line = label.getBoundingClientRect();
          const next = [
            ...root.querySelectorAll('[role="slider"], input:not([hidden])'),
          ]
            .map((at) => at.getBoundingClientRect())
            .find((box) => box.height > 0 && box.top >= line.top)!;
          return Math.round((next.top - line.bottom) * 10) / 10;
        });
      });
      expect(gaps).toHaveLength(4);
      expect(new Set(gaps).size).toBe(1);
      expect(gaps[0]).toBeGreaterThan(4);
    });

    test("a slider keeps its 44 on touch, over its label", async ({
      mount,
      page,
    }) => {
      test.skip(!touch, "a finger's target");
      await mount(<LabelledSliders />);
      const thumb = page.getByRole("slider", { name: "Volume", exact: true });
      const box = (await thumb.boundingBox())!;
      for (const away of [-21, 21]) {
        const x = box.x + (away < 0 ? 100 : -40);
        const before = await thumb.getAttribute("aria-valuenow");
        await page.touchscreen.tap(x, box.y + box.height / 2 + away);
        await expect(thumb).not.toHaveAttribute("aria-valuenow", before!);
      }
    });

    for (const width of [320, 366])
      test(`the colour picker's swatches are rounded squares from edge to edge, ${width}`, async ({
        mount,
        page,
      }) => {
        await mount(<OpenColorPicker width={width} />);
        await page.locator(".kozmos-color-picker-range").first().waitFor();
        const drawn = await page.evaluate(() => {
          const area = document
            .querySelector(".kozmos-color-picker-range")!
            .getBoundingClientRect();
          return {
            area: [area.left, area.right],
            swatches: [
              ...document.querySelectorAll(
                ".kozmos-color-picker-presets > button",
              ),
            ].map((swatch) => {
              const box = swatch.getBoundingClientRect();
              return {
                left: box.left,
                right: box.right,
                width: box.width,
                height: box.height,
                corner: getComputedStyle(swatch).borderTopLeftRadius,
              };
            }),
          };
        });
        expect(drawn.swatches).toHaveLength(24);
        for (const swatch of drawn.swatches)
          expect([swatch.width, swatch.height, swatch.corner]).toEqual([
            32,
            32,
            "8px",
          ]);
        const near = (a: number, b: number) =>
          expect(Math.abs(a - b)).toBeLessThan(0.1);
        near(Math.min(...drawn.swatches.map((s) => s.left)), drawn.area[0]);
        near(Math.max(...drawn.swatches.map((s) => s.right)), drawn.area[1]);
      });

    test("the colour picker's numbers are in the middle of their boxes", async ({
      mount,
      page,
    }) => {
      await mount(<OpenColorPicker />);
      const boxes = page.locator("input.kozmos-color-picker-control");
      await expect(boxes).toHaveCount(4);
      for (const box of await boxes.all()) {
        await expect(box).toHaveCSS("text-align", "center");
        // No stepper takes room at the end, which moves the middle.
        await expect(box).toHaveCSS("appearance", "textfield");
        await expect(box).toHaveCSS("height", "36px");
      }
    });

    test("the colour picker's sliders stand as far from their words", async ({
      mount,
      page,
    }) => {
      await mount(<OpenColorPicker />);
      await page.locator(".kozmos-color-picker-range").first().waitFor();
      const gaps = await page.evaluate(() =>
        [...document.querySelectorAll(".kozmos-color-picker-range")].map(
          (range) => {
            const label = range.closest("label")!;
            const line = parseFloat(getComputedStyle(label).lineHeight);
            return (
              range.getBoundingClientRect().top -
              label.getBoundingClientRect().top -
              line
            );
          },
        ),
      );
      expect(gaps).toEqual([6, 6]);
    });
  });
