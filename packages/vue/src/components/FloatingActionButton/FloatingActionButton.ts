import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Plus } from "@kozmos-ds/icons/vue";
import {
  cn,
  FLOATING_ACTION_BUTTON_PLUS_CLASS,
  floatingActionButtonClass,
  LOADING_MARK_CLASS,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { drawn } from "../drawn";
import type {
  KozmosButtonEmotion,
  KozmosButtonSize,
  KozmosButtonVariant,
} from "../Button/types";

/**
 * Vue's counterpart of React's FloatingActionButton: a KozmosButton made
 * round and raised by the shared recipe (recipes/floating-action-button.ts),
 * the default variant at the `icon` size by default, with a plus when its
 * slot draws nothing, and the spinner in its place while `is-loading`
 * (GAP-594). `placement="fixed"` pins it at the page's bottom
 * corner, as React's does. Name an icon-only one with `aria-label`; every
 * other attribute and listener reaches the `<button>`, and a press reports
 * `button_clicked`, as React's Button underneath it does.
 */
export const KozmosFloatingActionButton = defineComponent({
  name: "KozmosFloatingActionButton",
  inheritAttrs: false,
  props: {
    placement: {
      type: String as PropType<"inline" | "fixed">,
      default: "inline",
    },
    isLoading: { type: Boolean, default: undefined },
    emotion: {
      type: String as PropType<KozmosButtonEmotion>,
      default: undefined,
    },
    size: { type: String as PropType<KozmosButtonSize>, default: "icon" },
    variant: {
      type: String as PropType<KozmosButtonVariant>,
      default: "default",
    },
  },
  slots: Object as SlotsType<{
    /** The icon or words, as React's `children`; a plus when it draws none. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      return h(
        KozmosButton,
        {
          variant: props.variant,
          size: props.size,
          emotion: props.emotion,
          isLoading: props.isLoading,
          class: cn(
            floatingActionButtonClass(props.size, props.placement),
            normalizeClass(className),
          ),
          ...rest,
        },
        {
          default: () =>
            props.isLoading
              ? [h("span", { class: LOADING_MARK_CLASS }, slots.default?.())]
              : (drawn(slots.default?.()) ?? [
                  h(Plus, { class: FLOATING_ACTION_BUTTON_PLUS_CLASS }),
                ]),
        },
      );
    };
  },
});
