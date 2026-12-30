import React from "react";
import { expect, test } from "@playwright/experimental-ct-react";
import { WarningDialog } from "./DialogWarning.fixture";

/** What only a browser shows of a warning's dialog (GAP-531). */

const middle = (box: { y: number; height: number }) => box.y + box.height / 2;

test.use({ viewport: { width: 320, height: 640 } });

for (const density of ["touch", "compact"] as const) {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`the band reaches the dialog's edges and its first line stays level with the close, ${density} ${dir} (GAP-531)`, async ({
      mount,
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await mount(<WarningDialog density={density} dir={dir} />);
      const dialog = page.getByRole("dialog", { name: /^Warning, Leave/ });
      await expect(dialog).toBeVisible();
      const read = await dialog.evaluate((element) => {
        const rect = (selector: string) => {
          const { x, y, width, height } = element
            .querySelector(selector)!
            .getBoundingClientRect();
          return { x, y, width, height };
        };
        const { x, y, width } = element.getBoundingClientRect();
        const words = document.createRange();
        words.selectNodeContents(
          element.querySelector("[data-testid=title]")!.lastChild!,
        );
        const line = words.getClientRects()[0]!;
        return {
          dialog: { x, y, width },
          band: rect(".kozmos-dialog-band"),
          mark: rect(".kozmos-dialog-mark"),
          close: rect(".kozmos-dialog-close"),
          description: rect("[data-testid=description]"),
          line: {
            x: line.x,
            y: line.y,
            width: line.width,
            height: line.height,
          },
          overflow: element.scrollWidth - element.clientWidth,
        };
      });
      // Inside the dialog's 1 edge, on the three sides.
      expect(read.band.x).toBeCloseTo(read.dialog.x + 1, 0);
      expect(read.band.y).toBeCloseTo(read.dialog.y + 1, 0);
      expect(read.band.width).toBeCloseTo(read.dialog.width - 2, 0);
      expect(read.overflow).toBe(0);
      expect(middle(read.mark)).toBeCloseTo(middle(read.close), 0);
      expect(middle(read.line)).toBeCloseTo(middle(read.close), 0);
      // The mark, 8, the words; the description in line with the words.
      if (dir === "ltr") {
        expect(read.line.x - (read.mark.x + read.mark.width)).toBeCloseTo(8, 0);
        expect(read.description.x).toBeCloseTo(read.line.x, 0);
      } else {
        const start = read.line.x + read.line.width;
        expect(read.mark.x - start).toBeCloseTo(8, 0);
        expect(read.description.x + read.description.width).toBeCloseTo(
          start,
          0,
        );
      }
    });
  }
}

for (const theme of ["light", "dark"] as const) {
  test(`the title, the description and the mark read on the band, ${theme} (GAP-531)`, async ({
    mount,
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await mount(<WarningDialog theme={theme} />);
    const contrast = await page.getByRole("dialog").evaluate((dialog) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const context = canvas.getContext("2d", { willReadFrequently: true })!;
      const band = dialog.querySelector(".kozmos-dialog-band")!;
      const luminance = (...colours: string[]) => {
        for (const colour of colours) {
          context.fillStyle = colour;
          context.fillRect(0, 0, 1, 1);
        }
        const [r, g, b] = [...context.getImageData(0, 0, 1, 1).data]
          .slice(0, 3)
          .map((value) => {
            const c = value / 255;
            return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
          }) as [number, number, number];
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      const under = [
        getComputedStyle(dialog).backgroundColor,
        getComputedStyle(band).backgroundColor,
      ];
      const on = (selector: string) => {
        const ink = luminance(
          ...under,
          getComputedStyle(dialog.querySelector(selector)!).color,
        );
        const ground = luminance(...under);
        return (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05);
      };
      return {
        tinted: luminance(...under) !== luminance(under[0]!),
        title: on("[data-testid=title]"),
        description: on("[data-testid=description]"),
        mark: on(".kozmos-dialog-mark"),
        close: on(".kozmos-dialog-close"),
      };
    });
    expect(contrast.tinted).toBe(true);
    for (const part of ["title", "description", "mark", "close"] as const)
      expect(contrast[part], part).toBeGreaterThanOrEqual(4.5);
  });
}

test("the band's edge and the mark are drawn in forced colours (GAP-531)", async ({
  browserName,
  mount,
  page,
}) => {
  test.skip(
    browserName !== "chromium",
    "only Chromium emulates forced colours",
  );
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await mount(<WarningDialog />);
  const drawn = await page.getByRole("dialog").evaluate((dialog) => {
    const band = getComputedStyle(dialog.querySelector(".kozmos-dialog-band")!);
    return {
      edge: `${band.borderBottomWidth} ${band.borderBottomStyle}`,
      seen: band.borderBottomColor !== band.backgroundColor,
      mark: dialog.querySelector(".kozmos-dialog-mark")!.clientWidth,
    };
  });
  expect(drawn).toEqual({ edge: "1px solid", seen: true, mark: 20 });
});

test("a plain dialog's header has no band (GAP-531)", async ({
  mount,
  page,
}) => {
  await mount(<WarningDialog tone="default" />);
  await expect(page.getByRole("dialog", { name: /^Leave/ })).toBeVisible();
  await expect(page.locator(".kozmos-dialog-band")).toHaveCount(0);
});
