import type { Meta, StoryObj } from "@storybook/vue3";
import { ref } from "vue";
import { KozmosBarChart } from "../../../../packages/charts/src/vue";
import * as sample from "../../../../packages/charts/fixtures/samples";
import {
  KozmosCard,
  KozmosCardContent,
  KozmosCardHeader,
  KozmosCardTitle,
  KozmosSegmentedControl,
} from "../../../../packages/vue/src/index";

/**
 * Vue's BarChart: the stories React's has, with the same names and args.
 * packages/charts/e2e/same.spec.ts holds Vue's charts to React's.
 */
const meta: Meta<typeof KozmosBarChart> = {
  title: "Vue/Charts/BarChart",
  component: KozmosBarChart,
  args: {
    label: "Visits a day",
    data: sample.week,
    series: sample.visits,
    stepLabel: "Day",
  },
  render: (args) => ({
    components: { KozmosBarChart },
    setup: () => ({ args }),
    template: `<KozmosBarChart v-bind="args" style="max-width: 35rem" />`,
  }),
};

export default meta;
type Story = StoryObj<typeof KozmosBarChart>;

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

/** Two years side by side at each month. `format-value` writes the numbers. */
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
  render: (args) => ({
    components: {
      KozmosBarChart,
      KozmosCard,
      KozmosCardContent,
      KozmosCardHeader,
      KozmosCardTitle,
      KozmosSegmentedControl,
    },
    setup: () => ({
      args,
      view: ref("chart"),
      views: [
        { value: "chart", label: "Chart" },
        { value: "table", label: "Table" },
      ],
    }),
    template: `
      <KozmosCard style="max-width: 35rem">
        <KozmosCardHeader>
          <KozmosCardTitle>Visits a day</KozmosCardTitle>
        </KozmosCardHeader>
        <KozmosCardContent class="flex flex-col gap-4">
          <KozmosSegmentedControl v-model="view" aria-label="Show the visits as" :items="views" />
          <KozmosBarChart v-bind="args" :view="view" />
        </KozmosCardContent>
      </KozmosCard>`,
  }),
};
