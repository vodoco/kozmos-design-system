// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import type * as React from "react";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { createCommentVNode, h, type VNode } from "vue";
import {
  KozmosBrowseCategoriesPanel,
  KozmosSearchBar,
  KozmosThemeProvider,
  type KozmosCategoryTint,
} from "../../src/index";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { stepsBoth } from "./steps-both";

/**
 * BrowseCategoriesPanel in both: its three stories, whose icons and search
 * field React's args give as functions and JSX (Vue's `render-icon` scoped
 * slot, given `{ category }`, and its `search` slot), and the panel with its
 * actions, neither, its empty state and an app's own attributes, on a
 * server; and, mounted, what React's tests cover
 * (BrowseCategoriesPanel.test.tsx): the controls in order, and a tile's
 * press emitting its category's id alone. Its first row and its fill inside
 * a map shell are owned CSS on classes compared here.
 */
const icons = {
  accessibility: "Accessibility",
  favourite: "Heart",
  information: "InfoCircle",
  search: "SearchMd",
  shopping: "ShoppingBag01",
  dining: "Utensils",
} as const;
const iconOf = (category: CategoryPresentation) =>
  icons[(category.iconName ?? "search") as keyof typeof icons];

interface Panel {
  props: Record<string, unknown> & {
    categories: readonly CategoryPresentation[];
    tint?: (category: CategoryPresentation) => KozmosCategoryTint | undefined;
  };
  icon?: {
    react: (category: CategoryPresentation) => React.ReactNode;
    vue: (category: CategoryPresentation) => VNode | null;
  };
  /** The nodes in its slots, by name. */
  slots?: Record<string, { react: React.ReactNode; vue: () => VNode | string }>;
}
const namedIcon: NonNullable<Panel["icon"]> = {
  react: (category) =>
    e(ReactIcons[iconOf(category)], { className: "h-8 w-8" }),
  vue: (category) => h(VueIcons[iconOf(category)], { class: "h-8 w-8" }),
};
const search = {
  react: e(KozmosReact.SearchBar, { "aria-label": "Search places" }),
  vue: () => h(KozmosSearchBar, { "aria-label": "Search places" }),
};

const reactPanel = (
  { props, icon = namedIcon, slots = {} }: Panel,
  onSelect: (id: string) => void = () => {},
) =>
  e(KozmosReact.BrowseCategoriesPanel, {
    ...props,
    ...Object.fromEntries(
      Object.entries(slots).map(([name, { react }]) => [name, react]),
    ),
    renderIcon: icon.react,
    onSelect,
  });
const vuePanel = (
  { props, icon = namedIcon, slots = {} }: Panel,
  onSelect: (id: string) => void = () => {},
) => {
  const { className, ...rest } = props;
  return h(
    KozmosBrowseCategoriesPanel,
    {
      ...rest,
      ...(className === undefined ? {} : { class: className }),
      onSelect: (id: string) => onSelect(id),
    },
    {
      renderIcon: ({ category }: { category: CategoryPresentation }) =>
        icon.vue(category),
      ...Object.fromEntries(
        Object.entries(slots).map(([name, { vue }]) => [name, vue]),
      ),
    },
  );
};
const both = (panel: Panel) => {
  const drawn: Drawn = {
    react: () => reactPanel(panel),
    vue: { setup: () => () => vuePanel(panel) },
  };
  return renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [drawn],
  });
};

const className = "h-[34rem] w-full max-w-[25rem]";
const venue: CategoryPresentation[] = [
  {
    id: "favourites",
    label: "Favourites",
    iconName: "favourite",
    selected: false,
  },
  { id: "shopping", label: "Shopping", iconName: "shopping", selected: true },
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
];
const tintOf = (colour: string): KozmosCategoryTint => ({
  accent: `var(--semantics-category-accent-${colour})`,
  fill: `var(--semantics-category-fill-${colour})`,
  onFill: `var(--semantics-category-on-fill-${colour})`,
});

useOverlayPage();

describe("KozmosBrowseCategoriesPanel draws what React's BrowseCategoriesPanel draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both({
      props: { className, categories: venue },
      slots: { search },
    });
    expect(react.match(/data-category-id=/g)).toHaveLength(5);
    expect(vue).toBe(react);
  });

  it("AviationQuickAccess: draws what React's story draws", async () => {
    // The taxonomy's own artwork by its address, an icon for none it lacks.
    const artwork: Record<string, string> = {
      gates: "transportation-space_boarding-gate-yellow",
      dining: "food-beverage-space-orange",
    };
    const image = (id: string) =>
      artwork[id] && {
        src: `https://pointrmapstorage.blob.core.windows.net/taxonomy/10.12.0/quick-access/icons/png/2x/${artwork[id]}.png`,
        alt: "",
        "aria-hidden": "true" as const,
        width: 24,
        height: 24,
      };
    const { react, vue } = await both({
      props: {
        className,
        categories: [
          { id: "gates", label: "Gates", resultCount: 88, selected: false },
          { id: "dining", label: "Dining", resultCount: 37, selected: false },
          { id: "none", label: "No artwork", resultCount: 1, selected: false },
        ],
        tint: ({ id }) =>
          id === "none"
            ? undefined
            : tintOf(id === "gates" ? "yellow" : "orange"),
      },
      icon: {
        react: ({ id }) => (image(id) ? e("img", image(id) as object) : null),
        vue: ({ id }) => (image(id) ? h("img", image(id) as object) : null),
      },
      slots: { search },
    });
    expect(react.match(/<img/g)).toHaveLength(2);
    expect(vue).toBe(react);
  });

  it.each([3, 8])(
    "asked for %i across, draws what React's draws",
    async (columns) => {
      const { react, vue } = await both({
        props: { categories: venue, columns },
      });
      expect(react.includes("kozmos-category-columns")).toBe(columns > 4);
      expect(vue).toBe(react);
    },
  );

  it("Tinted: draws what React's story draws", async () => {
    const palette = ["yellow", "orange", "turquoise", "red", "blue"];
    const { react, vue } = await both({
      props: {
        className,
        categories: venue,
        tint: ({ id }) =>
          tintOf(palette[venue.findIndex((category) => category.id === id)]),
      },
      slots: { search },
    });
    expect(react).toContain("--semantics-category-accent-turquoise");
    expect(vue).toBe(react);
  });

  const words = (text: string) => ({ react: text, vue: () => text });
  it.each<[string, Panel]>([
    [
      "its actions beside the search, and alone",
      {
        props: { categories: venue.slice(0, 1) },
        slots: { search, actions: words("Filters") },
      },
    ],
    [
      "its actions alone",
      {
        props: { categories: venue.slice(0, 1) },
        slots: { actions: words("Filters") },
      },
    ],
    [
      "neither: its tiles are its first row",
      { props: { categories: venue.slice(0, 1) } },
    ],
    [
      "no categories, and what it says",
      {
        props: { categories: [] },
        slots: { search, emptyState: words("No categories on this floor.") },
      },
    ],
    ["no categories and nothing said", { props: { categories: [] } }],
    [
      "its own name and an app's attributes",
      {
        props: {
          categories: venue.slice(0, 1),
          label: "Kategoriler",
          id: "categories",
          className: "m-2",
          "data-testid": "categories",
        },
      },
    ],
  ])("%s", async (_name, panel) => {
    const { react, vue } = await both(panel);
    expect(react).toContain("kozmos-browse-categories-first-row");
    expect(vue).toBe(react);
  });

  it("empty search and actions slots are no header, as React's null", async () => {
    const { react } = await both({ props: { categories: venue } });
    const none = { react: null, vue: () => createCommentVNode("v-if") };
    const { vue } = await both({
      props: { categories: venue },
      slots: { search: none, actions: none },
    });
    expect(react).not.toContain("<header");
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosBrowseCategoriesPanel's choice, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("its controls are in order, and a tile's press emits its category's id alone", async () => {
      const panel: Panel = {
        props: { categories: venue.slice(0, 2) },
        slots: {
          search,
          actions: {
            react: e("button", { type: "button" }, "Filters"),
            vue: () => h("button", { type: "button" }, "Filters"),
          },
        },
      };
      const orders: (string | null)[][] = [];
      const { react, vue } = await stepsBoth({
        react: (hear) => () => reactPanel(panel, hear),
        vue: (hear) => () => vuePanel(panel, hear),
        steps: [
          () =>
            void orders.push(
              [...document.querySelectorAll("input, button")].map(
                (control) =>
                  control.getAttribute("aria-label") ?? control.textContent,
              ),
            ),
          () => press(button("Favourites")!),
          () => press(button("Shopping")!),
        ],
      });
      expect(orders[0]).toEqual([
        "Search places",
        "Filters",
        "Favourites",
        "Shopping",
      ]);
      expect(orders[1]).toEqual(orders[0]);
      expect(react.heard).toEqual(["favourites", "shopping"]);
      expect(react.events).toEqual(
        ["favourites", "shopping"].map((categoryId) =>
          expect.objectContaining({
            eventName: "category_selected",
            properties: { categoryId },
          }),
        ),
      );
      expect(vue).toEqual(react);
    });
  },
);
