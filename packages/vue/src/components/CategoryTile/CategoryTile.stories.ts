import type { Meta, StoryObj } from "@storybook/vue3";
import { h } from "vue";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import { Accessibility } from "@kozmos-ds/icons/vue";
import { KozmosCategoryTile } from "../../index";

/**
 * Vue's CategoryTile: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. The icon React's args give as JSX is the `icon` slot.
 */
type Args = Record<string, unknown>;

const meta: Meta<Args> = {
  title: "Vue/SDK/Search and browse/CategoryTile",
  component: KozmosCategoryTile,
  parameters: { layout: "centered" },
  args: {
    category: {
      id: "accessible-places",
      label: "Accessible places",
      selected: false,
      resultCount: 12,
      resultCountLabel: "12 places",
    },
    class: "w-32",
    onSelect: () => {},
  },
  render: ({ category, ...args }) => ({
    setup: () => () =>
      h(
        KozmosCategoryTile,
        { ...args, category: category as CategoryPresentation },
        { icon: () => h(Accessibility, { class: "h-8 w-8" }) },
      ),
  }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

export const Selected: Story = {
  args: {
    category: {
      id: "accessible-places",
      label: "Accessible places",
      selected: true,
    },
  },
};

/** A tile in its category's colours: the accent on the icon, the inked fill
 *  on the counter. The taxonomy's palette lives in the category tokens. */
export const Tinted: Story = {
  args: {
    tint: {
      accent: "var(--semantics-category-accent-red)",
      fill: "var(--semantics-category-fill-red)",
      onFill: "var(--semantics-category-on-fill-red)",
    },
  },
};
