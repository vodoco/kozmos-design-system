import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosRouteOptionCard } from "../../index";

/**
 * Not in the SDK yet, so use it only when it is asked for by name.
 *
 * Vue's RouteOptionCard: the stories React's has, with the same names and
 * args, each inside the KozmosThemeProvider the Storybook's decorator gives
 * every story. test/parity holds each to React's story of its name.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Navigation/RouteOptionCard",
  component: KozmosRouteOptionCard,
  parameters: { layout: "centered" },
  args: {
    onSelect: () => {},
    option: {
      id: "quickest",
      label: "Quickest",
      durationSeconds: 240,
      durationLabel: "4 min",
      distanceMetres: 150,
      distanceLabel: "150 m",
      preference: "quickest",
      selected: true,
      available: true,
    },
  },
  render: (args) => ({
    setup: () => () => h(KozmosRouteOptionCard, args as never),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Selected: Story = {};

export const Unavailable: Story = {
  args: {
    option: {
      id: "step-free",
      label: "Step-free",
      durationSeconds: 360,
      durationLabel: "6 min",
      distanceMetres: 173,
      distanceLabel: "173 m",
      preference: "step-free",
      selected: false,
      available: false,
      warning: "Lift access is temporarily unavailable.",
    },
  },
};
