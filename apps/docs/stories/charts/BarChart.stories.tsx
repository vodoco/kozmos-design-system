import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  SegmentedControl,
} from "@kozmos-ds/react";
import { BarChart } from "../../../../packages/charts/src";
import * as sample from "../../../../packages/charts/fixtures/samples";

const meta: Meta<typeof BarChart> = {
  id: "charts-barchart",
  title: "Charts/BarChart",
  component: BarChart,
  args: {
    label: "Visits a day",
    data: sample.week,
    series: sample.visits,
    stepLabel: "Day",
    style: { maxWidth: "35rem" },
  },
};

export default meta;
type Story = StoryObj<typeof BarChart>;

/** One series takes the theme's colour. A pointer, a finger or the arrows read a bar. */
export const Default: Story = {};

/** Several series as the parts of one bar. */
export const Parts: Story = {
  args: {
    label: "Visits by who came",
    data: sample.floors,
    series: sample.people,
    stepLabel: "Level",
  },
};

/** The same as rows, for names too long to stand side by side. */
export const Along: Story = {
  args: {
    label: "People on each level",
    data: sample.floors,
    direction: "along",
    series: sample.people,
    stepLabel: "Level",
  },
};

/** Two years side by side at each month. `formatValue` writes the numbers. */
export const Beside: Story = {
  args: {
    label: "This year and last",
    data: sample.months.slice(6),
    formatValue: sample.thousands,
    layout: "beside",
    series: sample.years,
    stepLabel: "Month",
  },
};

/** A series with a `tone` takes that state's colour, and always its glyph too. */
export const States: Story = {
  args: {
    label: "Jobs by gate",
    data: sample.jobs,
    direction: "along",
    series: sample.states,
    stepLabel: "Gate",
  },
};

/** Values under zero stand on the other side of the baseline. */
export const BelowZero: Story = {
  args: { label: "Change on last week", data: sample.change },
};

/** Nothing measured yet. */
export const Empty: Story = {
  args: { label: "Visits a day", data: sample.nothing },
};

/** `view="table"` shows everyone the numbers a screen reader always has. */
export const AsATable: Story = {
  args: {
    label: "People on each level",
    data: sample.floors,
    series: sample.people,
    stepLabel: "Level",
    view: "table",
  },
};

/** In a card of its own, whose reader chooses the drawing or the table. */
export const InACard: Story = {
  args: { style: undefined },
  render: function ChartOrTable(args) {
    const [view, setView] = useState<"chart" | "table">("chart");
    return (
      <Card style={{ maxWidth: "35rem" }}>
        <CardHeader>
          <CardTitle>Visits a day</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <SegmentedControl
            aria-label="Show the visits as"
            items={[
              { value: "chart", label: "Chart" },
              { value: "table", label: "Table" },
            ]}
            onValueChange={(value) =>
              setView(value === "table" ? "table" : "chart")
            }
            value={view}
          />
          <BarChart {...args} view={view} />
        </CardContent>
      </Card>
    );
  },
};
