import {
  barPlot,
  DOT_REACH,
  inkName,
  linePlot,
  lineRuns,
  placedNames,
  seriesInks,
  standingNumber,
  stepTotal,
  stepValues,
  stepWords,
  written,
  type BarLayout,
  type ChartPoint,
  type ChartSeries,
  type FormatValue,
  type Plot,
  type PlotTotal,
  type SeriesInk,
  type StandingNumber,
} from "../core";
import {
  control,
  frame,
  legend,
  mark,
  nothing,
  unmarked,
  type FrameModel,
} from "./frame";
import { amount, px, type Child, type Element } from "./tree";

/** The plot's height, unless the app says. */
export const PLOT_HEIGHT = 160;
/** A lying bar's row, with one bar in it. */
const ROW = 34;
/** Between a bar's end and its number. */
const NUMBER_GAP = 6;

export interface PlotModel extends FrameModel {
  kind: "up" | "along" | "line";
  data: readonly ChartPoint[];
  series: readonly ChartSeries[];
  height: number | undefined;
  layout: BarLayout;
  area: boolean;
  domain: readonly [number, number] | undefined;
  stepLabel: string | undefined;
  totalLabel: string;
  format: FormatValue;
  /** The plot's width, 0 until it is measured. */
  width: number;
  /** The names' own widths, empty until they are measured. */
  nameWidths: readonly number[];
  /** The width of the axis's numbers. */
  numbersWidth: number;
  /** A standing bar's number, its width and height. Empty until it is measured. */
  totalSize: readonly number[];
  /** The step being read, and whether it is. */
  at: number;
  open: boolean;
}

export interface Drawn {
  children: Child[];
  /** What a person can read: how many steps, and which one a point is on. */
  count: number;
  along: "across" | "down" | "both";
  centres: readonly number[];
}

/** Bars or lines, with their axis, legend, words and table. */
export function plotChart(model: PlotModel): Drawn {
  const { kind, data, series, layout, format, totalLabel } = model;
  const rows = kind === "along";
  const parts = kind !== "line" && layout === "parts" && series.length > 1;
  const inks = seriesInks(series);
  const beside = layout === "beside" ? Math.max(1, series.length) : 1;
  const height =
    model.height ??
    (rows
      ? data.length * (beside === 1 ? ROW : beside * 18 + 12)
      : PLOT_HEIGHT);
  const size = { data, series, width: Math.max(1, model.width), height };
  const bars =
    kind === "line"
      ? undefined
      : barPlot({ ...size, direction: rows ? "along" : "up", layout });
  const line =
    kind === "line"
      ? linePlot({ ...size, area: model.area, domain: model.domain })
      : undefined;
  const plot = (bars ?? line) as Plot;
  const count = data.length;
  const empty = data.every((point) => stepTotal(point, series) === null);
  const at = Math.min(model.at, count - 1);
  const numbers = {
    stepLabel: model.stepLabel,
    columns: [
      ...series.map(({ label }) => label),
      ...(parts ? [totalLabel] : []),
    ],
    rows: data.map((point) => ({
      name: point.label,
      values: [
        ...stepValues(point, series, format).map(({ value }) => value),
        ...(parts ? [written(stepTotal(point, series), format)] : []),
      ],
    })),
  };
  if (empty)
    return {
      children: frame(model, numbers, [
        nothing(model.emptyLabel, px(Math.max(height, ROW))),
      ]),
      count: 0,
      along: "across",
      centres: [],
    };

  const reading = model.open && model.width > 0;
  const centre = plot.centres[at];
  const totals = bars?.totals ?? [];
  const under = rows && totals.some((total) => total.under);
  // One bar's number stands in the plot, a quarter of its line off the bar.
  const [wide, tall] = model.totalSize;
  const number =
    totals.length && tall && !rows
      ? standingNumber(totals[0], { width: wide, height: tall }, model.width, {
          gap: tall / 4,
          before: model.numbersWidth,
        })
      : undefined;
  const sizer: Element = {
    tag: "span",
    class: "kozmos-chart-room",
    attrs: { "aria-hidden": "true" },
    children: totals.map(({ value }) => amount(written(value, format))),
  };

  const drawing: Element = {
    tag: "div",
    class: "kozmos-chart-plot",
    part: "control",
    style: { height: px(height) },
    attrs: control(model, {
      count,
      at,
      vertical: rows,
      words: stepWords(
        data[at],
        series,
        format,
        parts ? totalLabel : undefined,
      ),
    }),
    children: [
      reading && kind === "up"
        ? {
            tag: "span",
            class: "kozmos-chart-band",
            style: {
              "inset-inline-start": px(centre - plot.band / 2),
              width: px(plot.band),
            },
          }
        : undefined,
      model.width > 0
        ? marks(
            model,
            plot,
            line?.points,
            height,
            number,
            reading ? at : undefined,
          )
        : undefined,
      ...(model.width > 0
        ? totals.map((total) => totalNumber(total, rows, model, number?.centre))
        : []),
      reading && !rows ? tip(model, plot, inks, at, height, parts) : undefined,
    ],
  };

  const grid: Element = {
    tag: "div",
    class: "kozmos-chart-grid",
    attrs: {
      "data-kind": kind,
      "data-under":
        !rows && totals.some((total) => total.under) ? "" : undefined,
    },
    children: rows
      ? [
          reading
            ? {
                tag: "span",
                class: "kozmos-chart-band",
                style: {
                  top: px(centre - plot.slot / 2),
                  height: px(plot.slot),
                },
              }
            : undefined,
          {
            tag: "div",
            class: "kozmos-chart-rows",
            attrs: { "aria-hidden": "true" },
            children: data.map(({ label }) => ({
              tag: "span",
              style: { height: px(plot.slot) },
              children: [{ tag: "span", children: [label] }],
            })),
          },
          under ? sizer : undefined,
          drawing,
          totals.length ? sizer : undefined,
          reading ? tip(model, plot, inks, at, height, parts) : undefined,
        ]
      : [
          {
            tag: "div",
            class: "kozmos-chart-numbers",
            part: "numbers",
            attrs: { "aria-hidden": "true" },
            children: plot.ticks.map((tick) => ({
              ...amount(format(tick.value)),
              style: { top: px(tick.at) },
            })),
          },
          drawing,
          names(model, plot),
        ],
  };
  const many = series.length > 1 || series.some(({ tone }) => tone);
  return {
    children: frame(model, numbers, [
      grid,
      many
        ? legend(
            series.map(({ label }, one) => ({ label, ink: inks[one] })),
            kind === "line" ? "line" : "box",
          )
        : undefined,
    ]),
    count,
    along: rows ? "down" : "across",
    centres: plot.centres,
  };
}

/** The gridlines, the marks and what the step being read adds, one drawing. */
function marks(
  { kind, width, series }: PlotModel,
  plot: Plot,
  points:
    | readonly (readonly (readonly [number, number] | null)[])[]
    | undefined,
  height: number,
  number: StandingNumber | undefined,
  read: number | undefined,
): Element {
  const rows = kind === "along";
  const line = (attrs: Element["attrs"]): Element => ({
    tag: "line",
    class: "kozmos-chart-gridline",
    attrs,
  });
  const inks = seriesInks(series);
  const across = read === undefined ? 0 : plot.centres[read];
  return {
    tag: "svg",
    class: "kozmos-chart-marks",
    attrs: { width, height, "aria-hidden": "true", focusable: "false" },
    children: [
      ...(rows
        ? []
        : plot.ticks.flatMap(({ value, at }) =>
            lineRuns(at, width, number, number && number.height / 4).map(
              ([x1, x2]) =>
                line({
                  x1,
                  x2,
                  y1: at,
                  y2: at,
                  "data-zero": value ? undefined : "",
                }),
            ),
          )),
      kind === "line" && read !== undefined
        ? {
            tag: "line",
            class: "kozmos-chart-reading",
            attrs: { x1: across, x2: across, y1: 0, y2: height },
          }
        : undefined,
      ...plot.marks.map(
        ({ kind: drawn, ink, path }): Element => ({
          tag: "path",
          class: `kozmos-chart-${drawn}`,
          attrs: { "data-ink": inkName(ink), d: path },
        }),
      ),
      // The line bars stand on lies over their square ends.
      rows
        ? line({ x1: plot.baseline, x2: plot.baseline, y1: 0, y2: height })
        : undefined,
      ...(kind === "line" && read !== undefined && points
        ? points.flatMap((run, one): Element[] => {
            const point = run[read];
            if (!point) return [];
            const dot = (name: string, r: number): Element => ({
              tag: "circle",
              class: name,
              attrs: {
                "data-ink": inkName(inks[one]),
                cx: point[0],
                cy: point[1],
                r,
              },
            });
            return [
              dot("kozmos-chart-dot-ring", DOT_REACH),
              dot("kozmos-chart-dot", DOT_REACH - 2),
            ];
          })
        : []),
    ],
  };
}

/** A bar's number: over its end when it stands, past it when it lies. */
function totalNumber(
  { value, centre, end, under }: PlotTotal,
  rows: boolean,
  { width, format }: PlotModel,
  middle = centre,
): Element {
  return {
    // Placed in the page's direction, and written in its own.
    tag: "span",
    class: "kozmos-chart-total",
    part: rows ? undefined : "total",
    attrs: { "aria-hidden": "true", "data-under": under ? "" : undefined },
    style: rows
      ? {
          top: px(centre),
          ...(under
            ? { "inset-inline-end": px(width - end + NUMBER_GAP) }
            : { "inset-inline-start": px(end + NUMBER_GAP) }),
        }
      : { "inset-inline-start": px(middle), top: px(end) },
    children: [amount(written(value, format))],
  };
}

/** The names under the plot that fit, and the row they are measured in. */
function names(
  { data, nameWidths, width, numbersWidth }: PlotModel,
  plot: Plot,
): Element {
  const known = nameWidths.length === data.length && width > 0;
  return {
    tag: "div",
    class: "kozmos-chart-names",
    attrs: { "aria-hidden": "true" },
    children: [
      {
        tag: "span",
        class: "kozmos-chart-measure",
        part: "names",
        children: data.map(({ label }) => ({ tag: "span", children: [label] })),
      },
      ...(known
        ? placedNames(nameWidths, plot.centres, width, {
            before: numbersWidth,
          }).map(({ step, centre }) => ({
            tag: "span",
            class: "kozmos-chart-name",
            style: { "inset-inline-start": px(centre) },
            children: [data[step].label],
          }))
        : []),
    ],
  };
}

/** What the step being read says, beside it, or under a lying bar's row. */
function tip(
  { kind, data, series, width, numbersWidth, format, totalLabel }: PlotModel,
  plot: Plot,
  inks: readonly SeriesInk[],
  at: number,
  height: number,
  parts: boolean,
): Element {
  const centre = plot.centres[at];
  const rows = kind === "along";
  const before = !rows && centre > width / 2;
  // It may stand over the axis's numbers, and a little past the plot's end.
  const spare = 8;
  const away =
    (before ? width - centre + spare : centre + numbersWidth) +
    (plot.band / 2 || 4) +
    8;
  // A lower row's stands over it, inside the card the chart is in.
  const over = rows && at > 0 && centre > height / 2;
  const reach = plot.slot / 2 + 4;
  const point = data[at];
  const value = (words: string, name: string, sign?: Element): Element => ({
    tag: "span",
    class: "kozmos-chart-tip-row",
    children: [sign, amount(words, "kozmos-chart-amount"), name],
  });
  return {
    tag: "div",
    class: "kozmos-chart-tip-room",
    attrs: { "data-side": before ? "before" : "after", "aria-hidden": "true" },
    style: rows
      ? {
          // Past most names, and nearer the start when it needs the room.
          "--kozmos-chart-away": "25%",
          ...(over
            ? { bottom: px(height - centre + reach) }
            : { top: px(centre + reach) }),
        }
      : {
          "--kozmos-chart-away": px(away),
          top: "0px",
          "inset-inline-start": px(-numbersWidth),
          "inset-inline-end": px(-spare),
        },
    children: [
      {
        tag: "div",
        class: "kozmos-chart-tip",
        children: [
          { tag: "span", children: [point.label] },
          ...stepValues(point, series, format).map(
            ({ series: { label, tone }, value: words }, one) =>
              value(
                words,
                label,
                series.length > 1 || tone
                  ? mark(inks[one], kind === "line" ? "line" : "box")
                  : undefined,
              ),
          ),
          parts
            ? value(
                written(stepTotal(point, series), format),
                totalLabel,
                unmarked(inks[0], "box"),
              )
            : undefined,
        ],
      },
    ],
  };
}
