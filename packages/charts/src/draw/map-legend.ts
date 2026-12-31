import { stepRange, written, type FormatValue } from "../core";
import type { MapChart } from "../map";
import { frame, nothing, type FrameModel } from "./frame";
import { amount, px, type Child, type Element } from "./tree";

export interface MapLegendModel extends FrameModel {
  chart: Pick<MapChart, "legend" | "rows">;
  stepLabel: string | undefined;
  valueLabel: string;
  lessLabel: string;
  moreLabel: string;
  format: FormatValue;
}

/** A colour of the map's own: given as it is, not by a token's name. */
const swatch = (style: Record<string, string>, shape: string): Element => ({
  tag: "span",
  class: "kozmos-chart-swatch",
  attrs: { "data-shape": shape },
  style,
});

const key = (sign: Element, words: Child): Element => ({
  tag: "span",
  // Spaced in the page's direction; a number is written in its own.
  children: [sign, { tag: "span", children: [words] }],
});

/** What a map's colours or sizes stand for, and its places as a table. */
export function mapLegend(model: MapLegendModel): Child[] {
  const { chart, format, emptyLabel } = model;
  const { legend, rows } = chart;
  const values = rows.flatMap(({ value }) => (value === null ? [] : [value]));
  const named = (of: Child[], kind: string): Element => ({
    tag: "div",
    // Its own width decides how the steps stand: a scale, or a list.
    class: "kozmos-chart-keys-room",
    attrs: { "aria-hidden": "true" },
    children: [
      {
        tag: "div",
        class: "kozmos-chart-keys",
        attrs: { "data-kind": kind },
        children: of,
      },
    ],
  });
  const keys = (): Element => {
    if (legend.kind === "ramp")
      return named(
        [
          swatch(
            {
              "background-image": `linear-gradient(calc(90deg + 180deg * var(--kozmos-rtl, 0)), ${legend.colours.join(", ")})`,
            },
            "bar",
          ),
          { tag: "span", children: [model.lessLabel] },
          { tag: "span", children: [model.moreLabel] },
        ],
        "ramp",
      );
    if (legend.kind === "sizes")
      return named(
        legend.sizes.map(({ value, size }) =>
          key(
            swatch(
              legend.shape === "circle"
                ? {
                    width: px(size),
                    height: px(size),
                    "background-color": legend.colour,
                  }
                : { height: px(size), "background-color": legend.colour },
              legend.shape,
            ),
            amount(format(value)),
          ),
        ),
        "sizes",
      );
    const whole = [
      ...values,
      ...legend.steps.flatMap(({ from }) => from ?? []),
    ].every(Number.isInteger);
    const colour = (of: string) => swatch({ "background-color": of }, "bar");
    return named(
      [
        ...legend.steps.map((step) =>
          key(
            colour(step.colour),
            amount(
              legend.steps.length > 1
                ? stepRange(step, format, whole)
                : [...new Set([Math.min(...values), Math.max(...values)])]
                    .map(format)
                    .join("–"),
            ),
          ),
        ),
        // Not a step of the scale: a key of its own, under it.
        legend.empty
          ? {
              ...key(
                swatch({ "background-color": legend.empty }, "box"),
                emptyLabel,
              ),
              class: "kozmos-chart-unmeasured",
            }
          : undefined,
      ],
      "steps",
    );
  };
  return frame(
    model,
    {
      stepLabel: model.stepLabel,
      columns: [model.valueLabel],
      rows: rows.map(({ label, value }) => ({
        name: label,
        values: [written(value, format)],
      })),
    },
    [values.length ? keys() : nothing(emptyLabel)],
  );
}
