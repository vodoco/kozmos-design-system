import type { BarChartProps, DonutChartProps, LineChartProps } from "../../src";
import * as sample from "./samples";

/** A chart of the page, told once and drawn by React or by Vue. */
export type Shown = { id: string } & (
  | { kind: "bar"; props: BarChartProps }
  | { kind: "line"; props: LineChartProps }
  | { kind: "donut"; props: Omit<DonutChartProps, "total"> }
);

export const charts: Shown[] = [
  {
    id: "donut",
    kind: "donut",
    props: {
      label: "Levels by status",
      parts: sample.levels,
      stepLabel: "Status",
      totalLabel: "levels",
    },
  },
  {
    id: "donut-order",
    kind: "donut",
    props: {
      label: "Devices",
      parts: sample.devices,
      stepLabel: "Kind",
      totalLabel: "devices",
      size: "lg",
    },
  },
  {
    id: "bars",
    kind: "bar",
    props: {
      label: "Visits a day",
      data: sample.week,
      series: sample.visits,
      stepLabel: "Day",
    },
  },
  {
    id: "bars-along",
    kind: "bar",
    props: {
      label: "People on each level",
      data: sample.floors,
      direction: "along",
      series: sample.people,
      stepLabel: "Level",
    },
  },
  {
    id: "lines",
    kind: "line",
    props: {
      label: "Visits a month",
      data: sample.months,
      formatValue: sample.thousands,
      series: sample.years,
      stepLabel: "Month",
    },
  },
  {
    id: "area",
    kind: "line",
    props: {
      area: true,
      label: "Visits this year",
      data: sample.months,
      formatValue: sample.thousands,
      series: sample.years.slice(0, 1),
      stepLabel: "Month",
    },
  },
  {
    id: "bars-parts",
    kind: "bar",
    props: {
      label: "Visits by who came",
      data: sample.floors,
      series: sample.people,
      stepLabel: "Level",
    },
  },
  {
    id: "bars-beside",
    kind: "bar",
    props: {
      label: "This year and last",
      data: sample.months.slice(6),
      formatValue: sample.thousands,
      layout: "beside",
      series: sample.years,
      stepLabel: "Month",
    },
  },
  {
    id: "states",
    kind: "bar",
    props: {
      label: "Jobs by gate",
      data: sample.jobs,
      direction: "along",
      series: sample.states,
      stepLabel: "Gate",
    },
  },
  {
    id: "under",
    kind: "bar",
    props: {
      label: "Change on last week",
      data: sample.change,
      series: sample.visits,
      stepLabel: "Day",
    },
  },
  {
    id: "under-along",
    kind: "bar",
    props: {
      label: "Change on last week, in rows",
      data: sample.change,
      direction: "along",
      series: sample.visits,
      stepLabel: "Day",
    },
  },
  {
    id: "gaps",
    kind: "line",
    props: {
      label: "Visits an hour, with gaps",
      data: sample.broken,
      series: sample.visits,
      stepLabel: "Hour",
    },
  },
  {
    id: "empty",
    kind: "bar",
    props: {
      label: "Nothing measured",
      data: sample.nothing,
      series: sample.visits,
    },
  },
  {
    id: "empty-donut",
    kind: "donut",
    props: { label: "No parts", parts: [] },
  },
];
