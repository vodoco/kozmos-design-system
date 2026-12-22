import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import {
  BROWSE_CATEGORIES_ACTIONS_CLASS,
  BROWSE_CATEGORIES_CLASS,
  BROWSE_CATEGORIES_GRID_CLASS,
  BROWSE_CATEGORIES_HEADER_CLASS,
  BROWSE_CATEGORIES_ITEM_CLASS,
  BROWSE_CATEGORIES_SEARCH_CLASS,
  browseCategoriesContentClass,
  cn,
  PANEL_STATUS_BOX_CLASS,
} from "#kozmos-recipes";
import { KozmosCategoryTile } from "../CategoryTile/CategoryTile";
import type { KozmosCategoryTint } from "../CategoryTile/types";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawn } from "../drawn";

/**
 * Vue's counterpart of React's BrowseCategoriesPanel: a venue's categories,
 * four KozmosCategoryTiles across in a list, in a `<section>` named by
 * `label`, drawn from the same recipe (`recipes/browse-categories-panel.ts`)
 * under a touch KozmosDensityScope (decision 89). The `search` slot
 * (KozmosSearchBar) and the `actions` slot make a row above them; the tiles
 * scroll under it. With no categories, the `empty-state` slot is drawn in
 * their place.
 *
 * `render-icon` is React's `renderIcon(category)`, a scoped slot given
 * `{ category }`, and `tint` gives each tile its category's colours. The
 * product holds the choice (`category.selected`); a tile's press emits
 * `select` with its category's id. Attributes land on the section.
 *
 * In a map shell's panel its first row takes the room the panel leaves above
 * it, and it paints no fill of its own: both are owned CSS on the shell's
 * custom properties, so it reads no context, as React's reads none. React's
 * `children` is never drawn, so the default slot is declared and not drawn,
 * as React's is.
 */
export const KozmosBrowseCategoriesPanel = defineComponent({
  name: "KozmosBrowseCategoriesPanel",
  inheritAttrs: false,
  props: {
    categories: {
      type: Array as PropType<readonly CategoryPresentation[]>,
      required: true,
    },
    /** A category's colours for its tile, or undefined for the theme's. */
    tint: {
      type: Function as PropType<
        (category: CategoryPresentation) => KozmosCategoryTint | undefined
      >,
      default: undefined,
    },
    label: { type: String, default: "Browse categories" },
  },
  emits: {
    /** React's onSelect: the pressed category's id. */
    select: (_categoryId: string) => true,
  },
  slots: Object as SlotsType<{
    /** React's `renderIcon(category)`: a tile's icon. */
    renderIcon: (props: { category: CategoryPresentation }) => VNode[];
    /** The search field above the tiles: KozmosSearchBar. */
    search?: () => VNode[];
    /** Controls at the end of the search row. */
    actions?: () => VNode[];
    /** What is said in the tiles' place while there are no categories. */
    emptyState?: () => VNode[];
    /** React's `children`, which its panel never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const search = drawn(slots.search?.());
      const actions = drawn(slots.actions?.());
      const hasHeader = !!(search || actions);
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "section",
          {
            "aria-label": props.label,
            class: cn(BROWSE_CATEGORIES_CLASS, normalizeClass(className)),
            ...rest,
          },
          [
            hasHeader
              ? h("header", { class: BROWSE_CATEGORIES_HEADER_CLASS }, [
                  search
                    ? h(
                        "div",
                        { class: BROWSE_CATEGORIES_SEARCH_CLASS },
                        search,
                      )
                    : null,
                  actions
                    ? h(
                        "div",
                        { class: BROWSE_CATEGORIES_ACTIONS_CLASS },
                        actions,
                      )
                    : null,
                ])
              : null,
            h("div", { class: browseCategoriesContentClass(hasHeader) }, [
              props.categories.length === 0
                ? h(
                    "div",
                    { class: PANEL_STATUS_BOX_CLASS },
                    slots.emptyState?.(),
                  )
                : h(
                    "ul",
                    { class: BROWSE_CATEGORIES_GRID_CLASS },
                    props.categories.map((category) =>
                      h(
                        "li",
                        {
                          class: BROWSE_CATEGORIES_ITEM_CLASS,
                          key: category.id,
                        },
                        [
                          h(
                            KozmosCategoryTile,
                            {
                              category,
                              tint: props.tint?.(category),
                              onSelect: (categoryId: string) =>
                                emit("select", categoryId),
                            },
                            { icon: () => slots.renderIcon?.({ category }) },
                          ),
                        ],
                      ),
                    ),
                  ),
            ]),
          ],
        ),
      ]);
    };
  },
});
