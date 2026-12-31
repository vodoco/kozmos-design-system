import type { Meta, StoryObj } from "@storybook/vue3";
import { KozmosLineChart } from "../../../../packages/charts/src/vue";
import * as sample from "../../../../packages/charts/fixtures/samples";

/**
 * Vue's LineChart: the stories React's has, with the same names and args.
 * packages/charts/e2e/same.spec.ts holds Vue's charts to React's.
 */
const meta: Meta<typeof KozmosLineChart> = {
  title: "Vue/Charts/LineChart",
  component: KozmosLineChart,
  args: {
    label: "Visits a month",
    data: sample.months,
    formatValue: sample.thousands,
    series: sample.years,
    stepLabel: "Month",
  },
  render: (args) => ({
    components: { KozmosLineChart },
    setup: () => ({ args }),
    template: `<KozmosLineChart v-bind="args" style="max-width: 35rem" />`,
  }),
};

export default meta;
type Story = StoryObj<typeof KozmosLineChart>;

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
