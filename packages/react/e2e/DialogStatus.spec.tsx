import React from "react";
import type { Page } from "@playwright/test";
import { expect, test } from "@playwright/experimental-ct-react";
import { StatusDialog } from "./DialogStatus.fixture";

/**
 * What only a browser shows of a dialog about a status (GAP-531, decision
 * 323): today's dialog with a mark and a tint, in the title's area alone.
 */

const TONES = [
  ["warning", "Warning"],
  ["critical", "Critical"],
  ["success", "Success"],
  ["info", "Information"],
] as const;

// Wide enough for the short title on one line beside the mark and the close.
test.use({ viewport: { width: 480, height: 640 } });
test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: "reduce" }));

/** Each part's edges from the dialog's own, inside its 1 edge, at rest. */
const read = (page: Page) =>
  page.getByRole("dialog").evaluate(async (dialog) => {
    // It zooms in as it opens, and a zooming dialog measures small.
    await Promise.all(dialog.getAnimations().map(({ finished }) => finished));
    const own = dialog.getBoundingClientRect();
    const from = (r: { x: number; y: number; right: number; bottom: number }) =>
      ({
        left: r.x - own.x - 1,
        right: own.right - 1 - r.right,
        top: r.y - own.y - 1,
        bottom: r.bottom - own.y - 1,
      }) as const;
    const box = (selector: string) => {
      const element = dialog.querySelector(selector);
      return element && from(element.getBoundingClientRect());
    };
    const title = dialog.querySelector<HTMLElement>("[data-testid=title]")!;
    const words = document.createRange();
    words.selectNodeContents(title.lastChild!);
    // Its first line, whole: right to left the question mark is a box apart.
    const boxes = [...words.getClientRects()];
    const line = boxes.filter(({ y }) => Math.abs(y - boxes[0]!.y) < 2);
    const first = {
      x: Math.min(...line.map(({ x }) => x)),
      y: boxes[0]!.y,
      right: Math.max(...line.map(({ right }) => right)),
      bottom: boxes[0]!.bottom,
    };
    const tint = getComputedStyle(title, "::before");
    const at = title.getBoundingClientRect();
    const px = (side: string) => Number.parseFloat(side);
    return {
      title: from(at),
      line: from(first),
      mark: box(".kozmos-dialog-mark"),
      close: box(".kozmos-dialog-close")!,
      description: box("[data-testid=description]")!,
      tint:
        tint.content === "none"
          ? null
          : from({
              x: at.x + px(tint.left),
              y: at.y + px(tint.top),
              right: at.right - px(tint.right),
              bottom: at.bottom - px(tint.bottom),
            }),
      image: tint.backgroundImage,
      opacity: tint.opacity,
      overflow: dialog.scrollWidth - dialog.clientWidth,
    };
  });

const middle = (box: { top: number; bottom: number }) =>
  (box.top + box.bottom) / 2;

for (const density of ["touch", "compact"] as const) {
  for (const dir of ["ltr", "rtl"] as const) {
    test(`the tint fills the title's area and ends there, nothing moved, ${density} ${dir} (decision 323)`, async ({
      mount,
      page,
    }) => {
      const component = await mount(
        <StatusDialog density={density} dir={dir} tone="default" />,
      );
      const plain = await read(page);
      expect(plain.tint).toBeNull();
      expect(plain.mark).toBeNull();

      await component.update(<StatusDialog density={density} dir={dir} />);
      const status = await read(page);
      // The dialog is the plain one: the title, the words and the close are
      // where they were.
      for (const part of ["title", "close", "description"] as const)
        for (const side of ["left", "right", "top", "bottom"] as const)
          expect(status[part][side], `${part} ${side}`).toBeCloseTo(
            plain[part][side],
            0,
          );
      // The words belong to the title: 8 under it, as in a plain dialog
      // (decision 325), and the tint goes no further.
      expect(status.description.top - status.title.bottom).toBeCloseTo(8, 0);
      expect(status.tint!.bottom).toBeCloseTo(status.description.top, 0);
      // To the dialog's three edges.
      expect(status.tint!.left).toBeCloseTo(0, 0);
      expect(status.tint!.right).toBeCloseTo(0, 0);
      expect(status.tint!.top).toBeCloseTo(0, 0);
      expect(status.overflow).toBe(0);
      // The mark and the words level with the close, the mark 8 before them.
      expect(middle(status.mark!)).toBeCloseTo(middle(status.close), 0);
      // The words' own box is 21 tall, so its middle falls on a half.
      expect(
        Math.abs(middle(status.line) - middle(status.close)),
      ).toBeLessThanOrEqual(0.5);
      const [near, far] =
        dir === "ltr"
          ? (["left", "right"] as const)
          : (["right", "left"] as const);
      expect(status.mark![near]).toBeCloseTo(16, 0);
      expect(status.line[near]).toBeCloseTo(16 + 20 + 8, 0);
      // The close is in the other corner, right to left too.
      expect(status.close[far]).toBeLessThan(15);
    });
  }
}

test("the tint grows with a long title, and to 16 under it when the description is a section of its own (decision 323)", async ({
  mount,
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const title = "Leave the building editor without saving what you changed?";
  const component = await mount(<StatusDialog title={title} />);
  const within = await read(page);
  expect(within.title.bottom - within.title.top).toBeGreaterThan(50);
  expect(within.tint!.bottom).toBeCloseTo(within.description.top, 0);
  expect(within.description.left).toBeCloseTo(16, 0);
  await component.update(<StatusDialog title={title} described="after" />);
  const after = await read(page);
  expect(after.tint!.bottom - after.title.bottom).toBeCloseTo(16, 0);
  expect(after.tint!.bottom).toBeLessThan(after.description.top);
});

test("under a picture the mark and the word say it, with no tint (decision 323)", async ({
  mount,
  page,
}) => {
  await mount(<StatusDialog media />);
  await expect(page.getByRole("dialog", { name: /^Warning, / })).toBeVisible();
  const { mark, tint } = await read(page);
  expect(mark).not.toBeNull();
  expect(tint).toBeNull();
});

for (const theme of ["light", "dark"] as const) {
  test(`each status has its own tint at 35%, and all on it reads, ${theme} (decision 323)`, async ({
    mount,
    page,
  }) => {
    const component = await mount(<StatusDialog theme={theme} />);
    const seen = new Set<string>();
    for (const [tone, word] of TONES) {
      await component.update(<StatusDialog theme={theme} tone={tone} />);
      await expect(
        page.getByRole("dialog", { name: new RegExp(`^${word}, ?Leave`) }),
      ).toBeVisible();
      const { image, opacity } = await read(page);
      expect(Number(opacity)).toBeCloseTo(0.35, 2);
      expect(image).toMatch(
        /^linear-gradient\(.*(rgba\(0, 0, 0, 0\)|transparent)\)$/,
      );
      // The first colour, at the top, is the strongest the words ever meet.
      const colour = /(?:rgba?|color|oklab|oklch)\([^()]*\)/.exec(image)![0];
      seen.add(colour);
      const contrast = await page.getByRole("dialog").evaluate(
        (dialog, { colour, opacity }) => {
          const canvas = document.createElement("canvas");
          canvas.width = canvas.height = 1;
          const context = canvas.getContext("2d", {
            willReadFrequently: true,
          })!;
          const luminance = (ink?: string) => {
            context.globalAlpha = 1;
            context.fillStyle = getComputedStyle(dialog).backgroundColor;
            context.fillRect(0, 0, 1, 1);
            context.globalAlpha = opacity;
            context.fillStyle = colour;
            context.fillRect(0, 0, 1, 1);
            if (ink) {
              context.globalAlpha = 1;
              context.fillStyle = ink;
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
          const ground = luminance();
          const on = (selector: string) => {
            const ink = luminance(
              getComputedStyle(dialog.querySelector(selector)!).color,
            );
            return (
              (Math.max(ink, ground) + 0.05) / (Math.min(ink, ground) + 0.05)
            );
          };
          return {
            title: on("[data-testid=title]"),
            mark: on(".kozmos-dialog-mark"),
            close: on(".kozmos-dialog-close"),
          };
        },
        { colour, opacity: Number(opacity) },
      );
      for (const part of ["title", "mark", "close"] as const)
        expect(contrast[part], `${tone} ${part}`).toBeGreaterThanOrEqual(4.5);
    }
    expect(seen.size).toBe(TONES.length);
  });
}

test("forced colours drop the tint and keep the mark (decision 323)", async ({
  browserName,
  mount,
  page,
}) => {
  test.skip(
    browserName !== "chromium",
    "only Chromium emulates forced colours",
  );
  await page.emulateMedia({ forcedColors: "active", reducedMotion: "reduce" });
  await mount(<StatusDialog />);
  const { image, mark } = await read(page);
  expect(image).toBe("none");
  expect(mark!.right - mark!.left).not.toBe(0);
  await expect(page.locator(".kozmos-dialog-mark")).toBeVisible();
});
