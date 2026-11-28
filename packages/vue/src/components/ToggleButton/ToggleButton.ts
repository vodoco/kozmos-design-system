import {
  defineComponent,
  Fragment,
  h,
  normalizeClass,
  ref,
  shallowRef,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Primitive } from "reka-ui";
import { Minus } from "@kozmos-ds/icons/vue";
import {
  cn,
  TOGGLE_BUTTON_MIXED_DASH_CLASS,
  TOGGLE_BUTTON_RESET_CLASS,
  toggleButtonClasses,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { attributeFlag, useListens } from "../FieldWrapper/fieldModel";
import { callAll } from "../shared/listeners";

/**
 * Vue's counterpart of React's ToggleButton: a button that stays pressed,
 * Radix's Toggle drawn by hand as Radix draws it (`aria-pressed`,
 * `data-state` on or off, `data-disabled`), from the shared recipe; its
 * pressed look is read from aria-pressed (GAP-261). `v-model:pressed`, or
 * `default-pressed`; each press reports `toggle_pressed` as React's does.
 *
 * `mixed` (decision 190): it stands for several features that differ,
 * drawn with a dash before its label and announced as
 * `aria-pressed="mixed"`; a press turns it pressed. With `@reset-mixed`,
 * while it is not mixed and not disabled, a reset follows it, which gives
 * the toggle focus and asks to be mixed again.
 */
export const KozmosToggleButton = defineComponent({
  name: "KozmosToggleButton",
  inheritAttrs: false,
  props: {
    variant: {
      type: String as PropType<"default" | "outline">,
      default: "default",
    },
    size: {
      type: String as PropType<"default" | "sm" | "lg">,
      default: "default",
    },
    /** It stands for several features that differ (decision 190). */
    mixed: { type: Boolean, default: false },
    /** The reset's words. */
    resetMixedLabel: { type: String, default: "Reset to multiple values" },
    asChild: { type: Boolean, default: undefined },
    pressed: { type: Boolean, default: undefined },
    defaultPressed: { type: Boolean, default: false },
  },
  emits: {
    /** React's onPressedChange: pressed or not, after a press. */
    "update:pressed": (_pressed: boolean) => true,
    /** The reset: the product sets `mixed` again. */
    resetMixed: () => true,
  },
  slots: Object as SlotsType<{
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, expose, slots }) {
    const { trackEvent } = useKozmosAnalytics();
    const listensReset = useListens("onResetMixed");
    // The state, kept for an uncontrolled toggle: mixed, it is drawn
    // unpressed, so a press turns it pressed, and the kept state holds that
    // press once it is not mixed.
    const uncontrolled = ref(props.defaultPressed ?? false);
    const own = shallowRef<HTMLElement | null>(null);
    const setOwn = (node: unknown) => {
      const element =
        node && typeof node === "object" && "$el" in node
          ? (node as { $el: unknown }).$el
          : node;
      own.value = element instanceof HTMLElement ? element : null;
    };
    // A template ref on it is the toggle's element, with a reset beside it
    // too: a Backdrop lights it, a Tooltip's trigger places by it.
    expose(
      Object.defineProperty({}, "$el", {
        get: () => own.value,
        enumerable: true,
      }),
    );
    return () => {
      const isPressed = props.pressed ?? uncontrolled.value;
      const pressed = props.mixed ? false : isPressed;
      const disabled = attributeFlag(attrs.disabled);
      const { class: className, onClick, ...rest } = attrs;
      const toggle = h(
        Primitive,
        {
          as: "button",
          asChild: props.asChild,
          type: "button",
          "aria-pressed": pressed,
          "data-state": pressed ? "on" : "off",
          "data-disabled": disabled ? "" : undefined,
          class: cn(
            toggleButtonClasses(props.variant, props.size),
            normalizeClass(className),
          ),
          ...rest,
          ...(props.mixed ? { "aria-pressed": "mixed" } : {}),
          ref: setOwn,
          onClick: (event: MouseEvent) => {
            callAll(onClick, event);
            if (event.defaultPrevented || disabled) return;
            const next = !pressed;
            trackEvent("ToggleButton", "toggle_pressed", { pressed: next });
            uncontrolled.value = next;
            emit("update:pressed", next);
          },
        },
        () => [
          props.mixed
            ? // Checkbox's mixed mark, the minus at 16, before the label.
              h(Minus, {
                "aria-hidden": "true",
                "data-slot": "mixed-dash",
                class: TOGGLE_BUTTON_MIXED_DASH_CLASS,
              })
            : null,
          slots.default?.(),
        ],
      );
      if (!listensReset()) return toggle;
      // With a reset to offer, always the toggle and a place for the reset
      // beside it, so the toggle stays the element it was (and keeps focus)
      // as the reset comes and goes.
      return h(Fragment, [
        toggle,
        props.mixed || disabled
          ? null
          : h(
              "button",
              {
                type: "button",
                class: TOGGLE_BUTTON_RESET_CLASS,
                "data-slot": "reset-mixed",
                onClick: () => {
                  // The button goes as the toggle turns mixed again: focus goes
                  // to the toggle first, which is then read as mixed.
                  own.value?.focus();
                  emit("resetMixed");
                },
              },
              props.resetMixedLabel,
            ),
      ]);
    };
  },
});
