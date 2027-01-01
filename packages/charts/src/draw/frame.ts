import { inkName, TONE_GLYPHS, type SeriesInk } from "../core";
import { amount, type Child, type Element } from "./tree";

/** What every chart is told, with its measured and its read state. */
export interface FrameModel {
  label: string;
  view: "chart" | "table";
  /** The chart in words, said with its name. */
  summary: string;
  /** Tells this chart's elements from another's. */
  id: string;
  /** Said where there is nothing to draw or to list. */
  emptyLabel: string;
}

export interface TableModel {
  /** The first column's name. */
  stepLabel: string | undefined;
  columns: readonly string[];
  rows: readonly { name: string; values: readonly string[] }[];
}

export type MarkShape = "box" | "line";

/** A series's sign in the legend and the tooltip: its colour, and a state's glyph on it. */
export function mark(ink: SeriesInk, shape: MarkShape): Element {
  const glyph = ink.kind === "tone" ? TONE_GLYPHS[ink.tone] : undefined;
  return {
    tag: "span",
    class: "kozmos-chart-mark",
    attrs: {
      "data-ink": inkName(ink),
      "data-shape": glyph ? "state" : shape,
      "aria-hidden": "true",
    },
    children: glyph
      ? [
          {
            tag: "svg",
            attrs: { viewBox: "0 0 16 16" },
            children: [{ tag: "path", attrs: { d: glyph } }],
          },
        ]
      : [],
  };
}

/** The room of a mark, for a line without one to start where the others do. */
export const unmarked = (ink: SeriesInk, shape: MarkShape): Element => ({
  ...mark(ink, shape),
  class: "kozmos-chart-mark kozmos-chart-unmarked",
  children: [],
});

export function legend(
  items: readonly { label: string; ink: SeriesInk }[],
  shape: MarkShape,
): Element {
  return {
    tag: "ul",
    class: "kozmos-chart-legend",
    // Safari drops a list's role with its dots.
    attrs: { role: "list" },
    children: items.map(({ label, ink }) => ({
      tag: "li",
      children: [mark(ink, shape), label],
    })),
  };
}

function table(
  { label }: FrameModel,
  { stepLabel, columns, rows }: TableModel,
) {
  const cell = (tag: string, scope: string | undefined, words: Child) => ({
    tag,
    attrs: { scope },
    children: [words],
  });
  return {
    tag: "table",
    class: "kozmos-chart-table",
    children: [
      {
        tag: "caption",
        class: "kozmos-chart-hidden",
        children: [label],
      },
      {
        tag: "thead",
        children: [
          {
            tag: "tr",
            children: [
              stepLabel ? cell("th", "col", stepLabel) : { tag: "td" },
              ...columns.map((name) => cell("th", "col", name)),
            ],
          },
        ],
      },
      {
        tag: "tbody",
        children: rows.map(({ name, values }) => ({
          tag: "tr",
          children: [
            cell("th", "row", name),
            ...values.map((value) => cell("td", undefined, amount(value))),
          ],
        })),
      },
    ],
  } satisfies Element;
}

/** What stands in place of a chart, or of its table, with nothing in it. */
export const nothing = (words: string, height?: string): Element => ({
  tag: "p",
  class: "kozmos-chart-empty",
  style: height ? { "min-height": height } : undefined,
  children: [words],
});

export const summaryId = (id: string) => `${id}-summary`;

/**
 * What stands in a chart's figure: its drawing, its legend and its words, and
 * the same numbers as a table, which only a screen reader meets until `view`
 * is "table".
 */
export function frame(
  model: FrameModel,
  numbers: TableModel,
  drawing: readonly Child[],
): Child[] {
  if (model.view === "table" && !numbers.rows.length)
    return [nothing(model.emptyLabel)];
  if (model.view === "table")
    return [
      {
        tag: "div",
        class: "kozmos-chart-table-room",
        // It scrolls when it is narrow, so the keyboard has to reach it.
        attrs: { tabindex: 0 },
        part: "table",
        children: [table(model, numbers)],
      },
    ];
  return [
    ...drawing,
    {
      tag: "p",
      class: "kozmos-chart-hidden",
      attrs: { id: summaryId(model.id) },
      children: [model.summary],
    },
    numbers.rows.length
      ? {
          tag: "div",
          class: "kozmos-chart-hidden",
          children: [table(model, numbers)],
        }
      : undefined,
  ];
}

/** The slider a person reads the chart's steps with. */
export function control(
  model: FrameModel,
  {
    count,
    at,
    vertical = false,
    words,
  }: { count: number; at: number; vertical?: boolean; words: string },
): Record<string, string | number> {
  return {
    role: "slider",
    tabindex: 0,
    "aria-label": model.label,
    "aria-describedby": summaryId(model.id),
    "aria-orientation": vertical ? "vertical" : "horizontal",
    "aria-valuemin": 1,
    "aria-valuemax": count,
    // Up is more on a slider, and the first row is at the top.
    "aria-valuenow": vertical ? count - at : at + 1,
    "aria-valuetext": words,
  };
}
