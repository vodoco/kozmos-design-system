import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import { KozmosAISearchButton, KozmosSearchBar } from "../../index";

/**
 * Vue's AISearchButton: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Assistant/AISearchButton",
  component: KozmosAISearchButton,
  parameters: { layout: "padded" },
  render: (args) => ({
    setup: () => () => h(KozmosAISearchButton, args),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { args: {} };

/** The pair in one row: KozmosSearchBar's `trailing` slot owns it. */
const row = (width: string) => ({
  setup: () => () =>
    h("div", { class: width }, [
      h(
        KozmosSearchBar,
        { placeholder: "Search this building" },
        { trailing: () => h(KozmosAISearchButton) },
      ),
    ]),
});

/**
 * Beside the search field, as the prototype's search sheet places it,
 * through KozmosSearchBar's `trailing` slot, which owns the row.
 */
export const BesideTheSearchField: Story = {
  render: () => row("max-w-[402px]"),
};

/** Narrow enough to have wrapped: the row holds at 320. */
export const OnANarrowScreen: Story = {
  render: () => row("w-[320px]"),
};
