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
  CATEGORY_TILE_CLASS,
  CATEGORY_TILE_COUNTER_CLASS,
  CATEGORY_TILE_COUNTER_TONE,
  CATEGORY_TILE_SPOKEN_COUNT_CLASS,
  categoryTileCounterStyle,
  categoryTileLabelClass,
  categoryTileSquareClass,
  categoryTileTintStyle,
  cn,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosCounter } from "../Counter/Counter";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { styleAttribute } from "../style";
import type { KozmosCategoryTint } from "./types";

/**
 * Vue's counterpart of React's CategoryTile: a venue category as one button,
 * the `icon` slot in a 64 square with the category's label under it, drawn
 * from the same recipe (`recipes/category-tile.ts`) under a touch
 * KozmosDensityScope (decision 89). The square, its icon and its count are
 * never announced: the button is named by the label and, when the category
 * gives one, `resultCountLabel`, the count's words. `tint` gives the icon,
 * the selection's stroke and the count the category's own colours.
 *
 * The product holds the choice: `category.selected` is the button's
 * `aria-pressed`, and a press emits `select` with the category's id. A
 * category that is `disabled`, or the `disabled` attribute, takes no press.
 * Attributes land on the button, and an app's own `click` listener is called
 * after `select`. A press is reported as `category_selected` with the
 * category's id.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is.
 */
export const KozmosCategoryTile = defineComponent({
  name: "KozmosCategoryTile",
  inheritAttrs: false,
  props: {
    category: {
      type: Object as PropType<CategoryPresentation>,
      required: true,
    },
    /**
     * The category's colours: the accent takes the icon and the selection's
     * stroke, the fill the count; the square stays neutral.
     */
    tint: { type: Object as PropType<KozmosCategoryTint>, default: undefined },
    disabled: { type: Boolean, default: undefined },
  },
  emits: {
    /** React's onSelect: the category's id. */
    select: (_categoryId: string) => true,
  },
  slots: Object as SlotsType<{
    /** The category's icon, or its published artwork as an `<img>`. */
    icon: () => VNode[];
    /** React's `children`, which its tile never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    return () => {
      const { class: className, type = "button", onClick, ...rest } = attrs;
      const { category, tint } = props;
      const select = () => {
        trackEvent("CategoryTile", "category_selected", {
          categoryId: category.id,
        });
        emit("select", category.id);
      };
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "button",
          {
            "aria-pressed": category.selected,
            class: cn(CATEGORY_TILE_CLASS, normalizeClass(className)),
            "data-category-id": category.id,
            disabled: category.disabled || props.disabled ? true : undefined,
            type,
            ...rest,
            onClick: onClick ? [select, onClick] : select,
          },
          [
            h(
              "span",
              {
                "aria-hidden": "true",
                class: categoryTileSquareClass(category.selected),
                ...styleAttribute(
                  categoryTileTintStyle(tint, category.selected),
                ),
              },
              [
                slots.icon?.(),
                category.resultCount === undefined
                  ? null
                  : h(
                      KozmosCounter,
                      {
                        class: CATEGORY_TILE_COUNTER_CLASS,
                        ...styleAttribute(categoryTileCounterStyle(tint)),
                        tone: CATEGORY_TILE_COUNTER_TONE,
                      },
                      () => String(category.resultCount),
                    ),
              ],
            ),
            h(
              "span",
              { class: categoryTileLabelClass(category.label) },
              category.label,
            ),
            category.resultCountLabel
              ? h(
                  "span",
                  { class: CATEGORY_TILE_SPOKEN_COUNT_CLASS },
                  category.resultCountLabel,
                )
              : null,
          ],
        ),
      ]);
    };
  },
});
