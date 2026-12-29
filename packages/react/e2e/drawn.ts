import type { Locator } from "@playwright/test";

export type Rgb = [red: number, green: number, blue: number];

/**
 * The colours drawn at points of an element, each point in CSS pixels from
 * the element's own top left corner. Read from its picture, so a rule that is
 * written and never painted does not pass.
 */
export async function coloursAt(
  target: Locator,
  points: readonly (readonly [x: number, y: number])[],
): Promise<Rgb[]> {
  const png = (await target.screenshot()).toString("base64");
  return target.evaluate(
    async (element, { png, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(image, 0, 0);
      const scale = image.width / element.getBoundingClientRect().width;
      return points.map(([x, y]) => {
        const [r, g, b] = context.getImageData(
          Math.floor(x * scale),
          Math.floor(y * scale),
          1,
          1,
        ).data;
        return [r, g, b] as [number, number, number];
      });
    },
    { png, points: points.map(([x, y]) => [x, y] as [number, number]) },
  );
}

/** How far two colours are apart, summed over red, green and blue. */
export const apart = (a: Rgb, b: Rgb) =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);

/**
 * How far apart two pictures of an element are where they differ most: the
 * greatest difference in red, green or blue at any pixel, from 0 to 255. Two
 * sizes are 255 apart.
 */
export async function furthestApart(
  target: Locator,
  one: Buffer,
  other: Buffer,
): Promise<number> {
  return target.evaluate(
    async (_, pictures) => {
      const [a, b] = await Promise.all(
        pictures.map(async (png) => {
          const image = new Image();
          image.src = `data:image/png;base64,${png}`;
          await image.decode();
          const canvas = document.createElement("canvas");
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext("2d")!;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height);
        }),
      );
      if (a.width !== b.width || a.height !== b.height) return 255;
      return a.data.reduce(
        (most, value, i) => Math.max(most, Math.abs(value - b.data[i])),
        0,
      );
    },
    [one.toString("base64"), other.toString("base64")],
  );
}

/**
 * The lines an element's words are drawn on, as boxes in the page: one per
 * line, whatever elements the words are in.
 */
export const wordLines = (target: Locator) =>
  target.evaluate((element) => {
    const text = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const rects: DOMRect[] = [];
    while (text.nextNode()) {
      const range = document.createRange();
      range.selectNodeContents(text.currentNode);
      rects.push(...range.getClientRects());
    }
    const lines: {
      left: number;
      right: number;
      top: number;
      bottom: number;
    }[] = [];
    for (const rect of rects) {
      if (!rect.width) continue;
      // One line's boxes share a middle, whatever their heights; two lines
      // set close overlap, so an overlap alone would join them.
      const middle = (rect.top + rect.bottom) / 2;
      const line = lines.find(
        (l) => Math.abs((l.top + l.bottom) / 2 - middle) < 6,
      );
      if (line) {
        line.left = Math.min(line.left, rect.left);
        line.right = Math.max(line.right, rect.right);
        line.top = Math.min(line.top, rect.top);
        line.bottom = Math.max(line.bottom, rect.bottom);
      } else
        lines.push({
          left: rect.left,
          right: rect.right,
          top: rect.top,
          bottom: rect.bottom,
        });
    }
    return lines;
  });

/** An element's box in the page. */
export const boxOf = (target: Locator) =>
  target.evaluate((element) => {
    const { left, right, top, bottom, width, height } =
      element.getBoundingClientRect();
    return { left, right, top, bottom, width, height };
  });
