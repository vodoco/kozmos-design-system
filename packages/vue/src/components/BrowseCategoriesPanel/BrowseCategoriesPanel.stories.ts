import type { Meta, StoryObj } from "@storybook/vue3";
import { h, type Component } from "vue";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import {
  Accessibility,
  Heart,
  InfoCircle,
  SearchMd,
  ShoppingBag01,
  Utensils,
} from "@kozmos-ds/icons/vue";
import {
  KozmosBrowseCategoriesPanel,
  KozmosSearchBar,
  type KozmosCategoryTint,
} from "../../index";

/**
 * Vue's BrowseCategoriesPanel: the stories React's has, with the same names
 * and args, each drawn as React's story draws it, inside the
 * KozmosThemeProvider the Storybook's decorator gives every story.
 * test/parity draws each of React's in both and holds Vue's render to
 * React's. React's `renderIcon` is the scoped slot of that name, given
 * `{ category }`, and its `search` node the `search` slot.
 */
type Args = Record<string, unknown>;
type RenderIcon = (props: {
  category: CategoryPresentation;
}) => ReturnType<typeof h> | null;

const iconByName: Record<string, Component> = {
  accessibility: Accessibility,
  favourite: Heart,
  information: InfoCircle,
  search: SearchMd,
  shopping: ShoppingBag01,
  dining: Utensils,
};

/** React's renderIcon: the category's icon by its name. */
const namedIcon: RenderIcon = ({ category }) =>
  h(iconByName[category.iconName ?? ""] ?? iconByName.search, {
    class: "h-8 w-8",
  });

/** The panel from a story's args, the search field above its tiles. */
const panel = (args: Args, renderIcon: RenderIcon) => ({
  setup: () => () => {
    const { categories, ...rest } = args;
    return h(
      KozmosBrowseCategoriesPanel,
      { ...rest, categories: categories as CategoryPresentation[] },
      {
        renderIcon,
        search: () => h(KozmosSearchBar, { "aria-label": "Search places" }),
      },
    );
  },
});

const meta: Meta<Args> = {
  title: "Vue/SDK/Search and browse/BrowseCategoriesPanel",
  component: KozmosBrowseCategoriesPanel,
  parameters: { layout: "fullscreen" },
  decorators: [
    () => ({
      template: `<div class="flex min-h-screen w-full items-center justify-center p-4"><story /></div>`,
    }),
  ],
  args: {
    categories: [
      {
        id: "favourites",
        label: "Favourites",
        iconName: "favourite",
        selected: false,
      },
      {
        id: "shopping",
        label: "Shopping",
        iconName: "shopping",
        selected: true,
      },
      { id: "dining", label: "Dining", iconName: "dining", selected: false },
      {
        id: "accessible",
        label: "Accessible places",
        iconName: "accessibility",
        selected: false,
      },
      {
        id: "information",
        label: "Information and help",
        iconName: "information",
        selected: false,
      },
    ],
    class: "h-[34rem] w-full max-w-[25rem]",
    onSelect: () => {},
  },
  render: (args) => panel(args, namedIcon),
};

export default meta;
type Story = StoryObj<Args>;

export const Default: Story = {};

const categoryPalette = [
  "yellow",
  "orange",
  "turquoise",
  "red",
  "blue",
  "navy",
  "green",
  "pink",
];

/** A colour of the taxonomy's palette, as the category tokens draw it. */
const tintOf = (colour: string): KozmosCategoryTint => ({
  accent: `var(--semantics-category-accent-${colour})`,
  fill: `var(--semantics-category-fill-${colour})`,
  onFill: `var(--semantics-category-on-fill-${colour})`,
});

/**
 * The aviation quick access as the taxonomy publishes it, read from
 * quick-access/aviation_customer.json at 10.12.0, as React's story does: the
 * artwork is the taxonomy's own, fetched from its CDN at that release, and
 * never bundled in @kozmos-ds/icons, because a category's symbol belongs to
 * the venue's taxonomy and changes with it.
 */
const TAXONOMY_RELEASE = "10.12.0";
const quickAccessIcon = (file: string) =>
  `https://pointrmapstorage.blob.core.windows.net/taxonomy/${TAXONOMY_RELEASE}/quick-access/icons/png/2x/${file}.png`;

const aviationQuickAccess = [
  {
    id: "entrances-exits",
    label: "Entrances & Exits",
    colour: "green",
    icon: "entrance-exit-green",
    count: 6,
  },
  {
    id: "check-in-baggage",
    label: "Check-in & Baggage",
    colour: "turquoise",
    icon: "service-space_office-turquoise",
    count: 14,
  },
  {
    id: "security-immigration",
    label: "Security & Immigration",
    colour: "red",
    icon: "security-space-red",
    count: 5,
  },
  {
    id: "gates",
    label: "Gates",
    colour: "yellow",
    icon: "transportation-space_boarding-gate-yellow",
    count: 88,
  },
  {
    id: "customer-service",
    label: "Customer Service",
    colour: "blue",
    icon: "amenity-space_desk-blue",
    count: 9,
  },
  {
    id: "parking-ground-transport",
    label: "Parking & Ground Transport",
    colour: "navy",
    icon: "parking-space-navy",
    count: 22,
  },
  {
    id: "dining",
    label: "Dining",
    colour: "orange",
    icon: "food-beverage-space-orange",
    count: 37,
  },
  {
    id: "shopping",
    label: "Shopping",
    colour: "pink",
    icon: "retail-space-pink",
    count: 41,
  },
];
const entryOf = (category: CategoryPresentation) =>
  aviationQuickAccess.find(({ id }) => id === category.id);

export const AviationQuickAccess: Story = {
  args: {
    categories: aviationQuickAccess.map(({ id, label, count }) => ({
      id,
      label,
      resultCount: count,
      selected: false,
    })),
    tint: (category: CategoryPresentation) => {
      const entry = entryOf(category);
      return entry && tintOf(entry.colour);
    },
  },
  render: (args) =>
    panel(args, ({ category }) => {
      const entry = entryOf(category);
      return entry
        ? h("img", {
            src: quickAccessIcon(entry.icon),
            alt: "",
            "aria-hidden": "true",
            width: 24,
            height: 24,
          })
        : null;
    }),
};

/** Each tile in a category colour of its own, from the taxonomy's palette. */
export const Tinted: Story = {
  args: {
    tint: (category: CategoryPresentation) =>
      tintOf(
        categoryPalette[
          [...category.id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) %
            categoryPalette.length
        ],
      ),
  },
};
