import * as React from "react";
import { createRoot } from "react-dom/client";
import { BarChart, DonutChart, LineChart, MapChartLegend } from "../../src";
import type { Shown } from "./charts";

function Chart({ shown, view }: { shown: Shown; view: "chart" | "table" }) {
  if (shown.kind === "donut")
    return <DonutChart {...shown.props} view={view} />;
  if (shown.kind === "line") return <LineChart {...shown.props} view={view} />;
  if (shown.kind === "map")
    return <MapChartLegend {...shown.props} view={view} />;
  return <BarChart {...shown.props} view={view} />;
}

export function mount(
  root: HTMLElement,
  charts: readonly Shown[],
  view: "chart" | "table",
) {
  createRoot(root).render(
    <React.StrictMode>
      {charts.map((shown) => (
        <section key={shown.id} data-testid={shown.id}>
          <h2>{shown.props.label}</h2>
          <Chart shown={shown} view={view} />
        </section>
      ))}
    </React.StrictMode>,
  );
}
