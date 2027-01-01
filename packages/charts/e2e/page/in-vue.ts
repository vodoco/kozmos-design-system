import { createApp, h, type Component } from "vue";
import {
  KozmosBarChart,
  KozmosDonutChart,
  KozmosLineChart,
  KozmosMapChartLegend,
} from "../../src/vue";
import type { Shown } from "./charts";

const PARTS: Record<Shown["kind"], Component> = {
  bar: KozmosBarChart,
  donut: KozmosDonutChart,
  line: KozmosLineChart,
  map: KozmosMapChartLegend,
};

export function mount(
  root: HTMLElement,
  charts: readonly Shown[],
  view: "chart" | "table",
) {
  createApp({
    render: () =>
      charts.map(({ id, kind, props }) =>
        h("section", { key: id, "data-testid": id }, [
          h("h2", props.label),
          h(PARTS[kind], { ...props, view }),
        ]),
      ),
  }).mount(root);
}
