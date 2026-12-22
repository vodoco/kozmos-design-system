import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosSaveLocationCard } from "../../index";

/**
 * Vue's SaveLocationCard: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. A saved card's route and note buttons are drawn while their
 * events are listened for, as React's while their callbacks are given.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Place details/SaveLocationCard",
  component: KozmosSaveLocationCard,
  parameters: { layout: "centered" },
  render: (args) => ({
    setup: () => () => h(KozmosSaveLocationCard, args),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Unsaved: Story = {
  args: {
    title: "Mark my car",
    description: "Remember where you parked",
    isSaved: false,
    class: "w-[360px]",
    onSaveToggle: () => {},
  },
};

export const Saved: Story = {
  args: {
    ...Unsaved.args,
    isSaved: true,
    description: "Level 2, Row C",
    onRouteToLocation: () => {},
    onEditNote: () => {},
  },
};
