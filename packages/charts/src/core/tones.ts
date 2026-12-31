import type { ChartTone, SeriesInk } from "./series";

/**
 * A state's glyph, on a 16 square: a tone's colour is never its only sign.
 * Kozmos's own `check`, `x-close`, `alert-circle` and `info-circle` without
 * their rings, and `minus`. The theme's colour is no state, and has none.
 */
export const TONE_GLYPHS: Readonly<Partial<Record<ChartTone, string>>> = {
  success: "M4.75 8.25L7 10.5L11.25 5.75",
  alert: "M8 4.5V8.25M8 11.25H8.01",
  danger: "M10.75 5.25L5.25 10.75M5.25 5.25L10.75 10.75",
  informative: "M8 11.5V7.75M8 4.75H8.01",
  neutral: "M5 8H11",
};

/** What a mark is drawn in, as the stylesheet names it. */
export const inkName = (ink: SeriesInk): string =>
  ink.kind === "tone" ? ink.tone : ink.kind === "order" ? ink.colour : "rest";
