import type { Meta, StoryObj } from "@storybook/react";
import { LineChart } from "../../../../packages/charts/src";
import * as sample from "../../../../packages/charts/fixtures/samples";

const meta: Meta<typeof LineChart> = {
  id: "charts-linechart",
  title: "Charts/LineChart",
  component: LineChart,
  args: {
    label: "Visits a month",
    data: sample.months,
    formatValue: sample.thousands,
    series: sample.years,
    stepLabel: "Month",
    style: { maxWidth: "35rem" },
  },
};

export default meta;
type Story = StoryObj<typeof LineChart>;

/** Two years. A pointer, a finger or the arrows read both at a month. */
export const Default: Story = {};

/** One line, with the room under it tinted. */
export const Area: Story = {
  args: {
    area: true,
    label: "Visits this year",
    series: sample.years.slice(0, 1),
  },
};

/** An hour with no value breaks the line: it is not drawn as nothing. */
export const Gaps: Story = {
  args: {
    label: "Visits an hour",
    data: sample.broken,
    formatValue: undefined,
    series: sample.visits,
    stepLabel: "Hour",
  },
};

/** `domain` gives the axis its ends, where zero says nothing. */
export const Domain: Story = {
  args: { domain: [20, 80] },
};

/** The same numbers as a table. */
export const AsATable: Story = {
  args: { view: "table" },
};
