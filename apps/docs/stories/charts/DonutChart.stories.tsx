import type { Meta, StoryObj } from "@storybook/react";
import { DonutChart, foldSmall } from "../../../../packages/charts/src";
import * as sample from "../../../../packages/charts/fixtures/samples";

const meta: Meta<typeof DonutChart> = {
  id: "charts-donutchart",
  title: "Charts/DonutChart",
  component: DonutChart,
  args: {
    label: "Levels by status",
    parts: sample.levels,
    stepLabel: "Status",
    totalLabel: "levels",
    style: { maxWidth: "35rem" },
  },
};

export default meta;
type Story = StoryObj<typeof DonutChart>;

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

/** `total` says something else in the middle. */
export const OwnTotal: Story = {
  args: { total: "55%", totalLabel: "published" },
};

/** No parts yet. */
export const Empty: Story = {
  args: { parts: [] },
};

/** The same numbers as a table, with each part's share. */
export const AsATable: Story = {
  args: { view: "table" },
};
