import type { Meta, StoryObj } from "@storybook/vue3";
import { h, type Component } from "vue";
import { Bookmark, Plane, Sliders01, Utensils } from "@kozmos-ds/icons/vue";
import {
  KozmosAISearchButton,
  KozmosCategoryField,
  KozmosIconButton,
} from "../../index";

/**
 * Vue's CategoryField: the stories React's has, with the same names and
 * args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. The icon React's args give as JSX is the `icon` slot.
 */
type Args = Record<string, unknown>;

/** The field from a story's args, its icon and what trails it as slots. */
const field = (args: Args, trailing?: () => ReturnType<typeof h>[]) => {
  const { icon, label, ...rest } = args;
  return h(
    KozmosCategoryField,
    { ...rest, label: String(label) },
    { icon: () => h(icon as Component), ...(trailing ? { trailing } : {}) },
  );
};

const meta: Meta<Args> = {
  title: "Vue/SDK/Search and browse/CategoryField",
  component: KozmosCategoryField,
  parameters: { layout: "padded" },
  args: {
    label: "Gates",
    count: 2,
    tint: {
      accent: "var(--semantics-category-accent-yellow)",
      fill: "var(--semantics-category-fill-yellow)",
      onFill: "var(--semantics-category-on-fill-yellow)",
    },
    icon: Plane,
    onClear: () => undefined,
  },
  render: (args) => ({ setup: () => () => field(args) }),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

/**
 * In the search row, as the prototype places it: the field's place, Filters
 * and the AI search beside, in the `trailing` slot, which owns the row.
 */
export const InTheSearchRow: Story = {
  render: (args) => ({
    setup: () => () =>
      h("div", { class: "max-w-[402px]" }, [
        field(args, () => [
          h(
            KozmosIconButton,
            { variant: "outline", size: "lg", "aria-label": "Filters" },
            () => h(Sliders01),
          ),
          h(KozmosAISearchButton),
        ]),
      ]),
  }),
};

export const Dining: Story = {
  args: {
    label: "Dining",
    count: 19,
    tint: {
      accent: "var(--semantics-category-accent-orange)",
      fill: "var(--semantics-category-fill-orange)",
      onFill: "var(--semantics-category-on-fill-orange)",
    },
    icon: Utensils,
  },
};

/** A personal tile in the theme's colour, no Filters beside it. */
export const Bookmarks: Story = {
  args: {
    label: "Bookmarks",
    count: 1,
    tint: {
      accent: "var(--primitives-colors-theme-600)",
      fill: "var(--components-primary-buttons-themed-button-background-idle)",
      onFill:
        "var(--components-primary-buttons-themed-button-foreground-content-idle)",
    },
    icon: Bookmark,
  },
};
