import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { SERIES_ORDER } from "../src/core";

/**
 * The order's promise, measured on the tokens as they are: neighbours differ
 * by 15 at least to full colour vision and by 8 to a reader who sees no red or
 * no green (OKLab ΔE × 100), and each is 3:1 on the page.
 */
type Rgb = [number, number, number];
type Matrix = [Rgb, Rgb, Rgb];

// Machado, Oliveira and Fernandes (2009), severity 1, on linear RGB.
const BLIND: Record<string, Matrix> = {
  "no red": [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  "no green": [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
};

const linear = (hex: string) =>
  [1, 3, 5].map((at) => {
    const share = parseInt(hex.slice(at, at + 2), 16) / 255;
    return share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as Rgb;
const through = (matrix: Matrix, rgb: Rgb) =>
  matrix.map((row) =>
    Math.min(
      1,
      Math.max(
        0,
        row.reduce((sum, by, at) => sum + by * rgb[at], 0),
      ),
    ),
  ) as Rgb;
function oklab([r, g, b]: Rgb): Rgb {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
const apart = (one: Rgb, other: Rgb) => {
  const [a, b] = [oklab(one), oklab(other)];
  return 100 * Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
};
const light = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const contrast = (one: Rgb, other: Rgb) => {
  const [a, b] = [light(one), light(other)].sort((x, y) => y - x);
  return (a + 0.05) / (b + 0.05);
};

const PAGE = { light: "#ffffff", dark: "#000000" };

describe.each(["light", "dark"] as const)(
  "the order of colours, %s",
  (theme) => {
    const tokens = JSON.parse(
      fs.readFileSync(
        new URL(`../../tokens/src/tokens-${theme}.json`, import.meta.url),
        "utf8",
      ),
    );
    const colour = (name: string) =>
      linear(
        tokens.Semantics.Data[name[0].toUpperCase() + name.slice(1)].$value,
      );
    const pairs = SERIES_ORDER.slice(1).map(
      (name, at) => [SERIES_ORDER[at], name] as const,
    );
    /** Where any may touch any other: the first three. */
    const three = [[SERIES_ORDER[0], SERIES_ORDER[2]] as const];

    it.each([...pairs, ...three])("tells %s from %s", (one, other) => {
      expect(apart(colour(one), colour(other))).toBeGreaterThanOrEqual(15);
      for (const matrix of Object.values(BLIND))
        expect(
          apart(through(matrix, colour(one)), through(matrix, colour(other))),
        ).toBeGreaterThanOrEqual(8);
    });

    it.each(SERIES_ORDER)("shows %s on the page", (name) => {
      expect(
        contrast(colour(name), linear(PAGE[theme])),
      ).toBeGreaterThanOrEqual(3);
    });

    it("would fail in the tokens' own order", () => {
      expect(
        Math.min(
          ...Object.values(BLIND).map((matrix) =>
            apart(
              through(matrix, colour("blue")),
              through(matrix, colour("purple")),
            ),
          ),
        ),
      ).toBeLessThan(8);
    });
  },
);
