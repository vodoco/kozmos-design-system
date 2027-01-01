import type { Meta, StoryObj } from "@storybook/vue3";
import {
  foldSmall,
  KozmosDonutChart,
} from "../../../../packages/charts/src/vue";
import * as sample from "../../../../packages/charts/fixtures/samples";

/**
 * Vue's DonutChart: the stories React's has, with the same names and args.
 * React's `total` is Vue's slot of that name.
 * packages/charts/e2e/same.spec.ts holds Vue's charts to React's.
 */
const meta: Meta<typeof KozmosDonutChart> = {
  title: "Vue/Charts/DonutChart",
  component: KozmosDonutChart,
  args: {
    label: "Levels by status",
    parts: sample.levels,
    stepLabel: "Status",
    totalLabel: "levels",
  },
  render: (args) => ({
    components: { KozmosDonutChart },
    setup: () => ({ args }),
    template: `<KozmosDonutChart v-bind="args" style="max-width: 35rem" />`,
  }),
};

export default meta;
type Story = StoryObj<typeof KozmosDonutChart>;

/** States: each part has its tone's colour, and its glyph beside its name. */
export const Default: Story = {};

/** Kinds take their colours in order. `size="lg"` is 192 across. */
export const Kinds: Story = {
  args: {
    label: "Devices",
    parts: sample.devices,
    size: "lg",
    stepLabel: "Kind",
    totalLabel: "devices",
  },
};

/** Six parts at most: `foldSmall` folds the smallest of more into one. */
export const Folded: Story = {
  args: {
    label: "Why devices went quiet",
    parts: foldSmall(sample.causes, { id: "other", label: "Other causes" }),
    stepLabel: "Cause",
    totalLabel: "devices",
  },
};

/** The `total` slot says something else in the middle. */
export const OwnTotal: Story = {
  args: { totalLabel: "published" },
  render: (args) => ({
    components: { KozmosDonutChart },
    setup: () => ({ args }),
    template: `
      <KozmosDonutChart v-bind="args" style="max-width: 35rem">
        <template #total>55%</template>
      </KozmosDonutChart>`,
  }),
};

/** No parts yet. */
export const Empty: Story = {
  args: { parts: [] },
};

/** The same numbers as a table, with each part's share. */
export const AsATable: Story = {
  args: { view: "table" },
};
