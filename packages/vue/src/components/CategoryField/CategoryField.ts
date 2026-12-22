import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { XClose } from "@kozmos-ds/icons/vue";
import {
  CATEGORY_FIELD_CLASS,
  CATEGORY_FIELD_CLEAR_CLASS,
  CATEGORY_FIELD_CLEAR_ICON_CLASS,
  CATEGORY_FIELD_CLEAR_MARK_CLASS,
  CATEGORY_FIELD_COUNTER_CLASS,
  CATEGORY_FIELD_COUNTER_TONE,
  CATEGORY_FIELD_DEFAULT_TINT,
  CATEGORY_FIELD_ICON_CLASS,
  CATEGORY_FIELD_ICON_STYLE,
  CATEGORY_FIELD_IN_ROW_CLASS,
  CATEGORY_FIELD_LABEL_CLASS,
  CATEGORY_FIELD_SPACER_CLASS,
  categoryFieldCounterStyle,
  categoryFieldName,
  categoryFieldTintStyle,
  cn,
  defaultCategoryFieldCountLabel,
  SEARCH_ROW_CLASS,
  SEARCH_ROW_TRAILING_CLASS,
} from "#kozmos-recipes";
import type { KozmosCategoryTint } from "../CategoryTile/types";
import { KozmosCounter } from "../Counter/Counter";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosIconButton } from "../IconButton/IconButton";
import { drawn } from "../drawn";
import { styleAttribute } from "../style";

/**
 * Vue's counterpart of React's CategoryField: the search field's form once a
 * quick-access category is chosen, drawn from the same recipe
 * (`recipes/category-field.ts`) under a touch KozmosDensityScope (decision
 * 89). It takes KozmosSearchBar's place in the search row: 48 tall, the
 * category's `tint` as its edge, its wash, its `icon` slot and its count's
 * pill (the theme's colours without one), and the name in the foreground.
 *
 * It is a `group` named by the label and, with a `count`, that count in
 * `count-label`'s words ("Gates, 2 places"), so the icon and the pill are
 * never announced. The clear, a 32 circle to see in a 44 button to press,
 * emits `clear` after its Button reports `button_clicked`, as React's does.
 *
 * The `trailing` slot puts what follows the field (Filters, the assistant)
 * in one row with it, as KozmosSearchBar's does. Attributes land on the
 * field, an app's `style` winning over the tint's; `row-class-name` reaches
 * the row.
 */
export const KozmosCategoryField = defineComponent({
  name: "KozmosCategoryField",
  inheritAttrs: false,
  props: {
    /** The category's name. */
    label: { type: String, required: true },
    /** How many places it holds; omitted, no pill. */
    count: { type: Number, default: undefined },
    /** The category's colours; the theme's by default. */
    tint: { type: Object as PropType<KozmosCategoryTint>, default: undefined },
    /** The clear button's accessible name, in the page's language. */
    clearLabel: { type: String, default: "Clear category" },
    /** What the count is said as, in the page's language. */
    countLabel: {
      type: Function as PropType<(count: number) => string>,
      default: defaultCategoryFieldCountLabel,
    },
    /** Classes for the row `trailing` creates, not for the field inside it. */
    rowClassName: { type: String, default: undefined },
  },
  emits: {
    /** React's onClear: the clear was pressed. */
    clear: () => true,
  },
  slots: Object as SlotsType<{
    /** The category's icon, drawn at 28 in its colour. */
    icon?: () => VNode[];
    /** What sits at the end of the search row: Filters, the assistant. */
    trailing?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    return () => {
      const { class: className, style, ...rest } = attrs;
      const { count, label } = props;
      const tint = props.tint ?? CATEGORY_FIELD_DEFAULT_TINT;
      const icon = drawn(slots.icon?.());
      const trailing = drawn(slots.trailing?.());
      const field = h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        () => [
          h(
            "div",
            {
              role: "group",
              "aria-label": categoryFieldName(label, count, props.countLabel),
              class: cn(
                CATEGORY_FIELD_CLASS,
                trailing && CATEGORY_FIELD_IN_ROW_CLASS,
                normalizeClass(className),
              ),
              ...styleAttribute(categoryFieldTintStyle(tint), style),
              ...rest,
            },
            [
              icon
                ? h(
                    "span",
                    {
                      "aria-hidden": "true",
                      class: CATEGORY_FIELD_ICON_CLASS,
                      style: CATEGORY_FIELD_ICON_STYLE,
                    },
                    icon,
                  )
                : null,
              h("span", { class: CATEGORY_FIELD_LABEL_CLASS }, label),
              count === undefined
                ? null
                : h(
                    KozmosCounter,
                    {
                      tone: CATEGORY_FIELD_COUNTER_TONE,
                      class: CATEGORY_FIELD_COUNTER_CLASS,
                      ...styleAttribute(categoryFieldCounterStyle(tint)),
                      "aria-hidden": "true",
                    },
                    () => String(count),
                  ),
              h("span", { class: CATEGORY_FIELD_SPACER_CLASS }),
              h(
                KozmosIconButton,
                {
                  type: "button",
                  "aria-label": props.clearLabel,
                  emotion: "neutral",
                  class: CATEGORY_FIELD_CLEAR_CLASS,
                  onClick: () => emit("clear"),
                },
                () => [
                  h(
                    "span",
                    {
                      "aria-hidden": "true",
                      class: CATEGORY_FIELD_CLEAR_MARK_CLASS,
                    },
                    [
                      h(XClose, {
                        "aria-hidden": "true",
                        class: CATEGORY_FIELD_CLEAR_ICON_CLASS,
                      }),
                    ],
                  ),
                ],
              ),
            ],
          ),
        ],
      );
      if (!trailing) return field;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h("div", { class: cn(SEARCH_ROW_CLASS, props.rowClassName) }, [
          field,
          h("div", { class: SEARCH_ROW_TRAILING_CLASS }, trailing),
        ]),
      ]);
    };
  },
});
