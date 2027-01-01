import type { Locator, Page } from "@playwright/test";
import { boxOf, type Rgb } from "./drawn";

/** The clear square's box, and the boxes of what stands round it. */
export async function standing(part: Locator) {
  const [close, title, square, card] = await Promise.all(
    [
      part.getByRole("button").first(),
      part.getByRole("heading"),
      part.getByRole("img", { name: /square/ }),
      part.locator(".kozmos-card"),
    ].map(boxOf),
  );
  return { close, title, square, card };
}

/** Scrolls nothing, sideways or down. */
export const stands = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("*")].every(
      (element) =>
        getComputedStyle(element).overflowY === "visible" ||
        (element.scrollWidth <= element.clientWidth &&
          element.scrollHeight <= element.clientHeight),
    ),
  );

const channel = (value: number) =>
  value / 255 <= 0.04045
    ? value / 255 / 12.92
    : ((value / 255 + 0.055) / 1.055) ** 2.4;
export const contrastWithWhite = ([r, g, b]: Rgb) =>
  1.05 /
  (0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b) + 0.05);

/**
 * The least contrast white words have with what is drawn behind their own
 * letters: the letters are found in one picture and what is behind them read
 * from another, drawn without them.
 */
export async function leastBehind(words: Locator): Promise<number> {
  const shown = (await words.screenshot()).toString("base64");
  await words.evaluate((element) => {
    (element as HTMLElement).style.setProperty(
      "color",
      "transparent",
      "important",
    );
  });
  const without = (await words.screenshot()).toString("base64");
  await words.evaluate((element) => {
    (element as HTMLElement).style.removeProperty("color");
  });
  const lightest = await words.evaluate(
    async (_, pictures) => {
      const [letters, ground] = await Promise.all(
        pictures.map(async (png) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        }),
      );
      let found = 0;
      let most: [number, number, number] = [0, 0, 0];
      for (let i = 0; i < letters.length; i += 4) {
        if (Math.min(letters[i], letters[i + 1], letters[i + 2]) < 230)
          continue;
        found += 1;
        if (
          ground[i] + ground[i + 1] + ground[i + 2] >
          most[0] + most[1] + most[2]
        )
          most = [ground[i], ground[i + 1], ground[i + 2]];
      }
      if (found < 20) throw new Error(`no white words: ${found} pixels`);
      return most;
    },
    [shown, without],
  );
  return contrastWithWhite(lightest);
}
