import * as React from "react";
import {
  chartSummary,
  numberFormat,
  placesSummary,
  type BarDirection,
  type BarLayout,
  type ChartPoint,
  type ChartSeries,
  type DonutPart,
  type FormatValue,
} from "../core";
import {
  boxOf,
  donutChart,
  mapLegend,
  partUnder,
  plotChart,
  scrollTable,
  stepUnder,
  widthsOf,
  type DonutSize,
  type PlotModel,
} from "../draw";
import type { MapChart } from "../map";
import { useLocale, useReader, useSizes, useWidth } from "./hooks";
import { toReact } from "./render";

export interface ChartProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "children" | "aria-label"
> {
  /** What the chart is of, for a screen reader. A title beside it is the app's own. */
  label: string;
  /**
   * The chart in a sentence or two, said with its name. Written in English
   * when it is left out, from the chart's numbers.
   */
  summary?: string;
  /**
   * The drawing, or the same numbers as a table. A screen reader always has
   * the table too. "chart" by default.
   */
  view?: "chart" | "table";
  /** What a step is, such as "Day": the table's first column. */
  stepLabel?: string;
  /** Said in place of a chart with nothing measured. "No data" by default. */
  emptyLabel?: string;
  /** The language numbers are written in, the page's own by default. */
  locale?: string;
  /** Writes a value everywhere the chart shows one. Whole numbers in the locale by default. */
  formatValue?: FormatValue;
}

interface PlotProps extends ChartProps {
  /** The steps, in order: a day, a floor, a month. */
  data: readonly ChartPoint[];
  /** What is measured at each step, in the order it is drawn. */
  series: readonly ChartSeries[];
  /** The plot's height in px, its axis's names not counted. */
  height?: number;
}

export interface BarChartProps extends PlotProps {
  /** `up` from a baseline at the foot, or `along`, a row a step, for long names. "up" by default. */
  direction?: BarDirection;
  /** Several series as parts of one bar, or bars side by side. "parts" by default. */
  layout?: BarLayout;
  /** What a bar's parts come to, in the tooltip and the table. "Total" by default. */
  totalLabel?: string;
}

export interface LineChartProps extends PlotProps {
  /** Tints the room between each line and its baseline. */
  area?: boolean;
  /** Where the axis starts and ends, in place of zero and a round number. */
  domain?: readonly [number, number];
}

const table = { onKeyDown: scrollTable };

const figureClass = (className: string | undefined) =>
  className ? `kozmos-chart ${className}` : "kozmos-chart";

const PlotChart = /* @__PURE__ */ React.forwardRef<
  HTMLElement,
  PlotProps &
    Pick<PlotModel, "kind" | "layout" | "area" | "domain" | "totalLabel">
>(function PlotChart(
  {
    kind,
    layout,
    area,
    domain,
    totalLabel,
    label,
    summary,
    view = "chart",
    stepLabel,
    emptyLabel = "No data",
    locale: asked,
    formatValue,
    data,
    series,
    height,
    className,
    ...figure
  },
  ref,
) {
  const id = React.useId();
  const locale = useLocale(asked);
  const format = React.useMemo(
    () => formatValue ?? numberFormat(locale),
    [formatValue, locale],
  );
  const [width, plotRef] = useWidth();
  const [numbersWidth, numbersRef] = useWidth();
  const [nameWidths, namesRef] = useSizes(
    widthsOf,
    data.map((point) => point.label).join("\n"),
  );
  const [totalSize, totalRef] = useSizes(boxOf);
  const { step, open, reading, control } = useReader();
  const drawn = plotChart({
    kind,
    layout,
    area,
    domain,
    totalLabel,
    label,
    view,
    stepLabel,
    emptyLabel,
    data,
    series,
    height,
    format,
    id,
    summary: summary ?? chartSummary(data, series, format),
    width,
    nameWidths,
    numbersWidth,
    totalSize,
    at: step,
    open,
  });
  React.useEffect(() => {
    reading.current = {
      count: drawn.count,
      along: drawn.along,
      at: Math.min(step, drawn.count - 1),
      under: (event, plot) => stepUnder(drawn, event, plot),
    };
  });
  const tied = React.useCallback(
    (element: HTMLElement | null) => {
      control.ref.current = element;
      plotRef(element);
    },
    [control.ref, plotRef],
  );
  return (
    <figure
      {...figure}
      ref={ref}
      aria-label={label}
      className={figureClass(className)}
    >
      {drawn.children.map((child, at) => (
        <React.Fragment key={at}>
          {toReact(child, {
            control: { ...control, ref: tied },
            numbers: { ref: numbersRef },
            names: { ref: namesRef },
            total: { ref: totalRef },
            table,
          })}
        </React.Fragment>
      ))}
    </figure>
  );
});

/**
 * Bars, for amounts side by side: one series, several as parts of one bar, or
 * several bars at each step. Its axis always starts at zero.
 */
export const BarChart = /* @__PURE__ */ React.forwardRef<
  HTMLElement,
  BarChartProps
>(function BarChart(
  { direction = "up", layout = "parts", totalLabel = "Total", ...props },
  ref,
) {
  return (
    <PlotChart
      {...props}
      ref={ref}
      kind={direction}
      layout={layout}
      totalLabel={totalLabel}
      area={false}
      domain={undefined}
    />
  );
});

/** Lines, for what changes over time. A value that is missing breaks its line. */
export const LineChart = /* @__PURE__ */ React.forwardRef<
  HTMLElement,
  LineChartProps
>(function LineChart({ area = false, domain, ...props }, ref) {
  return (
    <PlotChart
      {...props}
      ref={ref}
      kind="line"
      layout="parts"
      totalLabel=""
      area={area}
      domain={domain}
    />
  );
});

export interface DonutChartProps extends ChartProps {
  /** The parts of the whole, clockwise from the top. */
  parts: readonly DonutPart[];
  /** What stands in the middle, in place of all the parts together. */
  total?: React.ReactNode;
  /** What the middle's number counts, such as "levels". */
  totalLabel?: string;
  /** 144 across, or 192. "md" by default. */
  size?: DonutSize;
  /** The table's column of amounts. "Value" by default. */
  valueLabel?: string;
  /** The table's column of shares. "Share" by default. */
  shareLabel?: string;
}

/** The parts of one whole, six at most. */
export const DonutChart = /* @__PURE__ */ React.forwardRef<
  HTMLElement,
  DonutChartProps
>(function DonutChart(
  {
    parts,
    total,
    totalLabel = "",
    size = "md",
    valueLabel = "Value",
    shareLabel = "Share",
    label,
    summary,
    view = "chart",
    stepLabel,
    emptyLabel = "No data",
    locale: asked,
    formatValue,
    className,
    ...figure
  },
  ref,
) {
  const id = React.useId();
  const locale = useLocale(asked);
  const format = React.useMemo(
    () => formatValue ?? numberFormat(locale),
    [formatValue, locale],
  );
  const { step, open, reading, control } = useReader();
  const drawn = donutChart({
    parts,
    size,
    ownTotal: total !== undefined,
    totalLabel,
    label,
    summary,
    view,
    id,
    stepLabel,
    valueLabel,
    shareLabel,
    emptyLabel,
    format,
    locale,
    at: step,
    open,
  });
  React.useEffect(() => {
    reading.current = {
      count: drawn.count,
      along: drawn.along,
      at: Math.min(step, drawn.count - 1),
      under: (event, donut) => partUnder(parts, size, event, donut),
    };
  });
  return (
    <figure
      {...figure}
      ref={ref}
      aria-label={label}
      className={figureClass(className)}
    >
      {drawn.children.map((child, at) => (
        <React.Fragment key={at}>
          {toReact(child, { control, table }, { total })}
        </React.Fragment>
      ))}
    </figure>
  );
});

export interface MapChartLegendProps extends ChartProps {
  /** What `spacesByValue`, `heatmap`, `placesByValue` or `flows` answered. */
  chart: Pick<MapChart, "legend" | "rows">;
  /** The table's column of values. "Value" by default. */
  valueLabel?: string;
  /** The cool end of a heatmap's colours. "Less" by default. */
  lessLabel?: string;
  /** The warm end. "More" by default. */
  moreLabel?: string;
}

/** What the colours or the sizes of a chart on a map stand for, and its places as a table. */
export const MapChartLegend = /* @__PURE__ */ React.forwardRef<
  HTMLElement,
  MapChartLegendProps
>(function MapChartLegend(
  {
    chart,
    valueLabel = "Value",
    lessLabel = "Less",
    moreLabel = "More",
    label,
    summary,
    view = "chart",
    stepLabel,
    emptyLabel = "No data",
    locale: asked,
    formatValue,
    className,
    ...figure
  },
  ref,
) {
  const id = React.useId();
  const locale = useLocale(asked);
  const format = React.useMemo(
    () => formatValue ?? numberFormat(locale),
    [formatValue, locale],
  );
  return (
    <figure
      {...figure}
      ref={ref}
      aria-label={label}
      className={figureClass(className)}
    >
      {mapLegend({
        chart,
        valueLabel,
        lessLabel,
        moreLabel,
        label,
        summary: summary ?? placesSummary(chart.rows, format),
        view,
        stepLabel,
        emptyLabel,
        format,
        id,
      }).map((child, at) => (
        <React.Fragment key={at}>{toReact(child, { table })}</React.Fragment>
      ))}
    </figure>
  );
});
