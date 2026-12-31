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
    const known = data.filter((point) => stepTotal(point, [one]) !== null);
    if (known.length === 0) return [];
    const value = (point: ChartPoint) => point.values[one.id] as number;
    const high = known.reduce((a, b) => (value(b) > value(a) ? b : a));
    const low = known.reduce((a, b) => (value(b) < value(a) ? b : a));
    const name = series.length > 1 ? `${one.label}: ` : "";
    const words =
      value(high) === value(low)
        ? `${format(value(high))} throughout.`
        : `highest ${format(value(high))}, ${high.label}; lowest ${format(value(low))}, ${low.label}.`;
    return [name + (name ? words : words[0].toUpperCase() + words.slice(1))];
  });
  return [range, ...lines].join(" ");
}
