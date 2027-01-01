import { createElement } from "react";
import { renderToString as renderReact } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString as renderVue } from "vue/server-renderer";
import { BarChart, DonutChart, LineChart, MapChartLegend } from "../src";
import { spacesByValue } from "../src/map";
import {
  KozmosBarChart,
  KozmosDonutChart,
  KozmosLineChart,
  KozmosMapChartLegend,
} from "../src/vue";

const data = [
  { id: "mon", label: "Mon", values: { visits: 820 } },
  { id: "tue", label: "Tue", values: { visits: null } },
];
const series = [{ id: "visits", label: "Visits" }];
const parts = [
  { id: "ok", label: "Published", value: 1500, tone: "success" as const },
  { id: "no", label: "Failed", value: 500, tone: "danger" as const },
];

/** A page made on a server has the chart's name, its words and every number. */
describe("on a server", () => {
  const plots = { label: "Visits a day", stepLabel: "Day", data, series };
  const donut = { label: "Levels", totalLabel: "levels", parts };
  const vue = (part: Parameters<typeof h>[0], props: object) =>
    renderVue(createSSRApp({ render: () => h(part as never, props) }));

  it.each([
    ["React's bars", async () => renderReact(createElement(BarChart, plots))],
    ["React's lines", async () => renderReact(createElement(LineChart, plots))],
    ["Vue's bars", () => vue(KozmosBarChart, plots)],
    ["Vue's lines", () => vue(KozmosLineChart, plots)],
  ])("%s", async (_, render) => {
    const page = await render();
    expect(page).toContain('aria-label="Visits a day"');
    expect(page).toContain("Mon to Tue. 820 throughout.");
    expect(page).toMatch(/<th scope="row">Tue<\/th><td><bdi>–<\/bdi><\/td>/);
    // Its width is the browser's to say, so its marks are drawn there.
    expect(page).not.toContain("<path");
  });

  it.each([
    ["React's", async () => renderReact(createElement(DonutChart, donut))],
    ["Vue's", () => vue(KozmosDonutChart, donut)],
  ])("%s donut, drawn whole", async (_, render) => {
    const page = await render();
    expect(page).toContain("2,000");
    expect(page.match(/kozmos-chart-segment/g)).toHaveLength(2);
    expect(page).toMatch(
      /<th scope="row">Failed<\/th><td><bdi>500<\/bdi><\/td><td><bdi>25%<\/bdi><\/td>/,
    );
  });

  const legend = {
    label: "Visits by space",
    stepLabel: "Space",
    valueLabel: "Visits",
    chart: spacesByValue({
      id: "visits",
      source: "map",
      idProperty: "fid",
      spaces: [
        { id: "cafe", label: "Café", value: 180 },
        { id: "gate", label: "Gate A", value: 460 },
      ],
      limits: [200],
      colours: {
        ramp: ["#cad9fc", "#7ea2f6", "#5887f3", "#1051e8", "#0b369c"],
        mark: "#2563eb",
        surface: "#ffffff",
        empty: "#e3e4e8",
      },
    }),
  };
  it.each([
    ["React's", async () => renderReact(createElement(MapChartLegend, legend))],
    ["Vue's", () => vue(KozmosMapChartLegend, legend)],
  ])("%s legend of a map, with its places", async (_, render) => {
    const page = await render();
    expect(page).toContain('aria-label="Visits by space"');
    expect(page).toContain("Highest 460, Gate A; lowest 180, Café.");
    expect(page).toMatch(
      /<th scope="row">Gate A<\/th><td><bdi>460<\/bdi><\/td>/,
    );
  });
});
