import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { SearchMd, XClose } from "@kozmos-ds/icons/vue";
import {
  cn,
  SEARCH_BAR_CLEAR_CLASS,
  SEARCH_BAR_CLEAR_ICON_CLASS,
  SEARCH_BAR_CLEAR_MARK_CLASS,
  SEARCH_BAR_ICON_CLASS,
  SEARCH_BAR_IN_ROW_CLASS,
  SEARCH_BAR_INPUT_CLASS,
  SEARCH_ROW_CLASS,
  SEARCH_ROW_TRAILING_CLASS,
  searchBarClearInert,
  searchBarVariants,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import {
  attributeFlag,
  listeners,
  readOnlyOf,
  useTextModel,
  withoutModelAttributes,
} from "../FieldWrapper/fieldModel";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosWithoutGenericClick } from "../shared/layers";
import { callAll } from "../shared/listeners";
import { drawn } from "../drawn";

/**
 * Vue's counterpart of React's SearchBar: the SDK's search field, a
 * `role="search"` bar 44 tall that holds an `<input type="search">`, drawn
 * from the same recipe (`recipes/search-bar.ts`) under a touch
 * KozmosDensityScope (decision 89). `v-model` is its value, as React's
 * `value` with `onChange`; a model bound to nothing yet is an empty bar.
 *
 * While its model holds text the bar draws a clear, a 24 disc to see in a 44
 * button to press, named by `clear-label` and inert while the bar is
 * disabled or read only (decision 267). A press puts the focus back in the
 * field, reports `search_cleared`, empties the model and then emits
 * `clear`, so the product can still move the focus on. Enter reports
 * `search_initiated` with the query, once the app's own `keydown` listener
 * has not prevented it and no input method is composing.
 *
 * The `trailing` slot puts what follows the field (the assistant's button)
 * in one row with it, the part's own, so the two cannot land on separate
 * lines. Every other attribute and listener reaches the `<input>`;
 * `container-class-name` reaches the bar and `row-class-name` the row. No
 * microphone is drawn: the platform's keyboard has one.
 */
export const KozmosSearchBar = defineComponent({
  name: "KozmosSearchBar",
  inheritAttrs: false,
  props: {
    /** The search's text, `v-model`: React's `value`. */
    modelValue: { type: String, default: undefined },
    /** The clear button's accessible name, in the page's language. */
    clearLabel: { type: String, default: "Clear search" },
    containerClassName: { type: String, default: undefined },
    variant: {
      type: String as PropType<"floating" | "inline">,
      default: undefined,
    },
    /** Classes for the row `trailing` creates, not for the field inside it. */
    rowClassName: { type: String, default: undefined },
  },
  emits: {
    /** React's onChange: the text, at each keystroke and as it is cleared. */
    "update:modelValue": (_value: string) => true,
    /** React's onClear: the clear was pressed, after its `update:modelValue`. */
    clear: () => true,
  },
  slots: Object as SlotsType<{
    /** What sits at the end of the search row: the assistant's button. */
    trailing?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const model = useTextModel({
      model: () => props.modelValue,
      attrs,
      emit: (text) => emit("update:modelValue", text),
    });
    /** React's `value`: the model, "" while it is bound to nothing yet. */
    const query = () =>
      model.controlled() ? (props.modelValue ?? "") : undefined;
    const clear = () => {
      // Clearing takes this button away. The focus goes back to the field
      // before the product hears it, which may still move it elsewhere.
      model.field.value?.focus();
      trackEvent("SearchBar", "search_cleared");
      emit("update:modelValue", "");
      emit("clear");
    };
    return () => {
      const {
        class: className,
        "aria-label": ariaLabel,
        placeholder = "Search...",
        type = "search",
        onInput,
        onChange,
        onKeydown,
        ...rest
      } = withoutModelAttributes(attrs);
      const trailing = drawn(slots.trailing?.());
      const value = model.value();
      const field = h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        () => [
          h(
            "div",
            {
              class: cn(
                searchBarVariants({ variant: props.variant }),
                trailing && SEARCH_BAR_IN_ROW_CLASS,
                props.containerClassName,
              ),
              role: "search",
            },
            [
              h(SearchMd, {
                "aria-hidden": "true",
                class: SEARCH_BAR_ICON_CLASS,
              }),
              h("input", {
                ref: model.field,
                class: cn(SEARCH_BAR_INPUT_CLASS, normalizeClass(className)),
                "aria-label": ariaLabel ?? placeholder,
                placeholder,
                type,
                ...(value === undefined ? {} : { value }),
                // The app's input listener first, then the model's change,
                // as React calls a field's onInput before its onChange.
                onInput: (event: Event) => {
                  callAll(onInput, event);
                  model.onInput(event);
                },
                onChange: listeners(model.onChange, onChange),
                onKeydown: (event: KeyboardEvent) => {
                  callAll(onKeydown, event);
                  if (
                    event.key === "Enter" &&
                    !event.defaultPrevented &&
                    !event.isComposing
                  )
                    trackEvent("SearchBar", "search_initiated", {
                      query: query(),
                    });
                },
                ...rest,
              }),
              query()
                ? h(KozmosWithoutGenericClick, null, () => [
                    h(
                      KozmosIconButton,
                      {
                        class: SEARCH_BAR_CLEAR_CLASS,
                        "aria-label": props.clearLabel,
                        disabled: searchBarClearInert({
                          disabled: attributeFlag(attrs.disabled),
                          readOnly: readOnlyOf(attrs),
                        }),
                        type: "button",
                        onClick: clear,
                      },
                      () => [
                        h(
                          "span",
                          {
                            "aria-hidden": "true",
                            class: SEARCH_BAR_CLEAR_MARK_CLASS,
                          },
                          [h(XClose, { class: SEARCH_BAR_CLEAR_ICON_CLASS })],
                        ),
                      ],
                    ),
                  ])
                : null,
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
