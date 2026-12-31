import {
  donutPlot,
  inkName,
  seriesInks,
  shareFormat,
  written,
  type DonutPart,
  type FormatValue,
} from "../core";
import { control, frame, mark, type FrameModel } from "./frame";
import type { Drawn } from "./plot";
import { amount, type Child, type Element } from "./tree";

export type DonutSize = "md" | "lg";

/** A donut's width and its ring's, in px at the usual text size. */
export const DONUT_SIZE = { md: [144, 20], lg: [192, 24] } as const;

export interface DonutModel extends Omit<FrameModel, "summary"> {
  parts: readonly DonutPart[];
  size: DonutSize;
  /** The app put something in the middle itself. */
  ownTotal: boolean;
  totalLabel: string;
  summary: string | undefined;
  stepLabel: string | undefined;
  valueLabel: string;
  shareLabel: string;
  emptyLabel: string;
  format: FormatValue;
  locale: string;
  at: number;
  open: boolean;
}

/** Long numbers are set smaller, so they stay inside the ring. */
const lengthOf = (words: string) =>
  words.length > 8 ? "long" : words.length > 5 ? "medium" : undefined;

/** The ring, what is in its middle, and its parts by name. */
export function donutChart(model: DonutModel): Drawn {
  const { parts, size, format, totalLabel } = model;
  const [across, thickness] = DONUT_SIZE[size];
  const { segments } = donutPlot(parts, { size: across, thickness });
  const shares = shareFormat(model.locale);
  const inks = seriesInks(parts);
  const count = segments.length ? parts.length : 0;
  const at = Math.min(model.at, parts.length - 1);
  const read = model.open && count ? parts[at] : undefined;
  const whole = format(
    parts.reduce((sum, { value }) => (value > 0 ? sum + value : sum), 0),
  );
  const share = (id: string) =>
    shares(segments.find((segment) => segment.id === id)?.share ?? 0);

  const middle = (value: Child, name: string): Element => ({
    tag: "span",
    class: "kozmos-chart-middle",
    children: [
      {
        tag: "span",
        class: "kozmos-chart-whole",
        attrs: {
          "data-length":
            typeof value === "string" ? lengthOf(value) : undefined,
        },
        children: [typeof value === "string" ? amount(value) : value],
      },
      name
        ? { tag: "span", class: "kozmos-chart-whole-name", children: [name] }
        : undefined,
    ],
  });
  const ring: Element = {
    tag: "span",
    class: "kozmos-chart-ring",
    attrs: { "data-size": size, "data-reading": read ? "" : undefined },
    children: [
      {
        tag: "svg",
        attrs: {
          viewBox: `0 0 ${across} ${across}`,
          "aria-hidden": "true",
          focusable: "false",
        },
        children: count
          ? segments.map(({ id, ink, path }) => ({
              tag: "path",
              class: "kozmos-chart-segment",
              attrs: {
                "data-ink": inkName(ink),
                "data-read": id === read?.id ? "" : undefined,
                "stroke-width": thickness,
                d: path,
              },
            }))
          : [
              {
                tag: "circle",
                class: "kozmos-chart-track",
                attrs: {
                  cx: across / 2,
                  cy: across / 2,
                  r: (across - thickness) / 2,
                  "stroke-width": thickness,
                },
              },
            ],
      },
      !count
        ? {
            tag: "span",
            class: "kozmos-chart-middle",
            children: [
              {
                tag: "span",
                class: "kozmos-chart-whole-name",
                children: [model.emptyLabel],
              },
            ],
          }
        : read
          ? middle(written(read.value, format), read.label)
          : middle(model.ownTotal ? { slot: "total" } : whole, totalLabel),
    ],
  };
  const list: Element = {
    tag: "span",
    class: "kozmos-chart-parts",
    children: parts.map(({ id, label, value }, one) => ({
      tag: "span",
      class: "kozmos-chart-part",
      attrs: { "data-read": id === read?.id ? "" : undefined },
      children: [
        mark(inks[one], "box"),
        { tag: "span", children: [label] },
        amount(written(value, format), "kozmos-chart-amount"),
      ],
    })),
  };
  return {
    children: frame(
      {
        ...model,
        summary: model.summary ?? `${whole} ${totalLabel}`.trim(),
      },
      {
        stepLabel: model.stepLabel,
        columns: [model.valueLabel, model.shareLabel],
        rows: parts.map(({ id, label, value }) => ({
          name: label,
          values: [written(value, format), share(id)],
        })),
      },
      [
        {
          tag: "div",
          class: "kozmos-chart-donut",
          ...(count
            ? {
                part: "control" as const,
                attrs: control(
                  { ...model, summary: "" },
                  {
                    count,
                    at,
                    words: `${parts[at].label}: ${written(parts[at].value, format)}, ${share(parts[at].id)}`,
                  },
                ),
              }
            : {}),
          children: [ring, parts.length ? list : undefined],
        },
      ],
    ),
    count,
    along: "both",
    centres: [],
  };
}
