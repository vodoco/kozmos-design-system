/**
 * The order several series take their colours in. The tokens' own order puts
 * blue beside purple, which a colour-blind reader can't tell apart (ΔE 1.3);
 * in this one every neighbour can be, in light and in dark
 * (`tests/colour-order.test.ts` measures it). Where any colour can touch any
 * other, as on a map, only the first three can be told apart.
 */
export const SERIES_ORDER = [
  "blue",
  "orange",
  "teal",
  "yellow",
  "purple",
  "red",
] as const;

export type SeriesColour = (typeof SERIES_ORDER)[number];

export type ChartTone =
  | "themed"
  | "success"
  | "alert"
  | "danger"
  | "informative"
  | "neutral";

export interface ColouredSeries {
  id: string;
  /** A state's colour, in place of one from the order. Its name and glyph go with it. */
  tone?: ChartTone;
  /**
   * The series's own place in the order, 1 to 6, for an app that shows some of
   * its series at a time: without it a series takes the next free place, so
   * leaving one out would repaint those after it.
   */
  place?: 1 | 2 | 3 | 4 | 5 | 6;
}

/** A tone, a colour from the order, or `rest`: the grey of a series past the sixth. */
export type SeriesInk =
  | { kind: "tone"; tone: ChartTone }
  | { kind: "order"; colour: SeriesColour }
  | { kind: "rest" };

/**
 * Each series's colour. One series alone takes the theme's, the client's own.
 * Six colours can be told apart: a seventh series is grey, so fold the small
 * ones together first (`foldSmall`).
 */
export function seriesInks(series: readonly ColouredSeries[]): SeriesInk[] {
  if (series.length === 1 && !series[0].tone && !series[0].place)
    return [{ kind: "tone", tone: "themed" }];
  const taken = new Set(series.map(({ place }) => place).filter(Boolean));
  let next = 1;
  return series.map(({ tone, place }) => {
    if (tone) return { kind: "tone", tone };
    let at: number | undefined = place;
    if (at === undefined) {
      while (taken.has(next as 1)) next += 1;
      at = next;
      next += 1;
    }
    const colour = SERIES_ORDER[at - 1];
    return colour ? { kind: "order", colour } : { kind: "rest" };
  });
}

/**
 * At most `most` parts, the smallest folded into one last part. The others
 * keep the order they came in.
 */
export function foldSmall<Part extends { id: string; value: number }>(
  parts: readonly Part[],
  other: Omit<Part, "value">,
  most = 6,
): Part[] {
  if (parts.length <= most) return [...parts];
  const kept = new Set(
    parts
      .map((part, at) => ({ part, at }))
      .sort((a, b) => b.part.value - a.part.value || a.at - b.at)
      .slice(0, most - 1)
      .map(({ part }) => part.id),
  );
  const value = parts.reduce(
    (sum, part) => (kept.has(part.id) ? sum : sum + part.value),
    0,
  );
  return [
    ...parts.filter(({ id }) => kept.has(id)),
    { ...other, value } as Part,
  ];
}
