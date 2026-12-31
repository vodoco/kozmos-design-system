import { stepTotal, type ChartPoint, type ChartSeries } from "./plot";

/** What stands for a value that was not measured. */
export const NO_VALUE = "–";
/** The locale a server's render and the first in the browser share. */
export const RENDER_LOCALE = "en-US";

export type FormatValue = (value: number) => string;

/** A number as the app's language writes it: 1,260 in en-US, 1.260 in de-DE. */
export function numberFormat(locale: string | undefined): FormatValue {
  let format: Intl.NumberFormat;
  try {
    format = new Intl.NumberFormat(locale);
  } catch {
    format = new Intl.NumberFormat(RENDER_LOCALE);
  }
  return (value) => format.format(value);
}

/** A share of the whole as a whole per cent, and never 0 % or 100 % for a part that is neither. */
export function shareFormat(locale: string | undefined): FormatValue {
  let format: Intl.NumberFormat;
  try {
    format = new Intl.NumberFormat(locale, { style: "percent" });
  } catch {
    format = new Intl.NumberFormat(RENDER_LOCALE, { style: "percent" });
  }
  return (share) =>
    share > 0 && share < 1
      ? format.format(Math.min(0.99, Math.max(0.01, share)))
      : format.format(share);
}

export const written = (
  value: number | null | undefined,
  format: FormatValue,
) =>
  typeof value === "number" && Number.isFinite(value)
    ? format(value)
    : NO_VALUE;

/** Each series's value at a step, written: the tooltip's lines and the table's row. */
export const stepValues = (
  point: ChartPoint,
  series: readonly ChartSeries[],
  format: FormatValue,
) =>
  series.map((one) => ({
    series: one,
    value: written(point.values[one.id], format),
  }));

/** A step in words, as the chart says it: "August: This year 61K, Last year 39K". */
export function stepWords(
  point: ChartPoint,
  series: readonly ChartSeries[],
  format: FormatValue,
  totalLabel?: string,
): string {
  const values = stepValues(point, series, format).map(
    ({ series: { label }, value }) => ({ label, value }),
  );
  if (totalLabel)
    values.push({
      label: totalLabel,
      value: written(stepTotal(point, series), format),
    });
  return `${point.label}: ${
    values.length === 1
      ? values[0].value
      : values.map(({ label, value }) => `${label} ${value}`).join(", ")
  }`;
}

/** The highest and the lowest of what was measured, in English. */
function extremes(
  known: readonly { label: string; value: number }[],
  format: FormatValue,
): string {
  const high = known.reduce((a, b) => (b.value > a.value ? b : a));
  const low = known.reduce((a, b) => (b.value < a.value ? b : a));
  return high.value === low.value
    ? `${format(high.value)} throughout.`
    : `Highest ${format(high.value)}, ${high.label}; lowest ${format(low.value)}, ${low.label}.`;
}

/**
 * The chart in a sentence, in English: its ends and, for each series, its
 * highest and lowest. An app in another language gives its own `summary`.
 */
export function chartSummary(
  data: readonly ChartPoint[],
  series: readonly ChartSeries[],
  format: FormatValue,
): string {
  if (data.length === 0) return "";
  const range =
    data.length === 1
      ? `${data[0].label} only.`
      : `${data[0].label} to ${data[data.length - 1].label}.`;
  const lines = series.flatMap((one) => {
    const known = data
      .filter((point) => stepTotal(point, [one]) !== null)
      .map(({ label, values }) => ({ label, value: values[one.id] as number }));
    if (known.length === 0) return [];
    const words = extremes(known, format);
    return [
      series.length > 1
        ? `${one.label}: ${words[0].toLowerCase()}${words.slice(1)}`
        : words,
    ];
  });
  return [range, ...lines].join(" ");
}

/** What a map's places have, in the same words: they stand in no order. */
export function placesSummary(
  rows: readonly { label: string; value: number | null }[],
  format: FormatValue,
): string {
  const known = rows.filter(
    (row): row is { label: string; value: number } => row.value !== null,
  );
  return known.length === 0 ? "" : extremes(known, format);
}

/**
 * One step of a map's colours, as its legend writes it: 0–49, 50–99, 400+ when
 * everything counted is whole; <0.5, 0.5–1, 1+ when it is not.
 */
export function stepRange(
  { from, to }: { from: number | null; to: number | null },
  format: FormatValue,
  whole: boolean,
): string {
  if (to === null) return from === null ? "" : `${format(from)}+`;
  const last = whole ? to - 1 : to;
  if (from === null)
    return whole && to > 0
      ? last === 0
        ? format(0)
        : `${format(0)}–${format(last)}`
      : `<${format(to)}`;
  return last <= from ? format(from) : `${format(from)}–${format(last)}`;
}
