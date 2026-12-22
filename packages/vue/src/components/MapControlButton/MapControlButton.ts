import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import {
  cn,
  MAP_CONTROL_CLASS,
  MAP_CONTROL_LINE_CLASS,
  MAP_CONTROL_MARK_CLASS,
  mapControlAccessibleLabel,
  mapControlDrawsLabel,
  mapControlPresentation,
  mapControlRevealKey,
  mapControlVariant,
  mapControlWordsClass,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import type {
  KozmosButtonEmotion,
  KozmosButtonSize,
  KozmosButtonVariant,
} from "../Button/types";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useRevealOnChange } from "../shared/useRevealOnChange";

/**
 * Vue's counterpart of React's MapControlButton: the SDK's map control, a
 * KozmosButton on the map's own surface under a touch KozmosDensityScope
 * (decision 89), drawn from the same recipe (`recipes/map-control-button.ts`).
 * The `icon` slot is its mark, never announced; `label`, then `state-label`
 * and `state-description`, are its accessible name, and the words it draws
 * beside the mark when `labelled` (one line, or `stacked` two). `pressed`
 * makes it a toggle (`aria-pressed`); `emphasis="filled"` inverts its surface
 * while pressed. With `reveal-on-change` it decides its own presentation:
 * icon-only at rest, labelled for a while whenever `pressed` or
 * `state-label` changes (`useRevealOnChange`, React's hook's timing). The
 * surface, its size and its tones are owned CSS keyed to
 * `data-presentation` and `aria-pressed` (decision 40). Every other
 * attribute and listener reaches the `<button>`; a `class` merges with the
 * control's, as React's `className` does.
 */
export const KozmosMapControlButton = defineComponent({
  name: "KozmosMapControlButton",
  inheritAttrs: false,
  props: {
    /** Localized action name used as the accessible name. */
    label: { type: String, required: true },
    /** Optional localized state appended to the accessible name. */
    stateLabel: { type: String, default: undefined },
    /** Said after the state and never drawn: what the words leave out. */
    stateDescription: { type: String, default: undefined },
    /** Draw the name beside the state; with no state, it is drawn anyway. */
    showLabel: { type: Boolean, default: true },
    presentation: {
      type: String as PropType<"icon-only" | "labelled">,
      default: "icon-only",
    },
    /** How an active control reads: `tinted` keeps the map surface, `filled` inverts it. */
    emphasis: {
      type: String as PropType<"tinted" | "filled">,
      default: "tinted",
    },
    /** `inline` runs the label and its state along one line; `stacked` sets the state under it. */
    labelPlacement: {
      type: String as PropType<"inline" | "stacked">,
      default: "inline",
    },
    /** Resolve its own presentation: icon-only at rest, labelled for a while on a change. */
    revealOnChange: { type: Boolean, default: false },
    /** With `reveal-on-change`, how long the label stays. Default 2500ms. */
    revealDuration: { type: Number, default: undefined },
    /** With `reveal-on-change`, how long to wait before revealing. Default 0. */
    revealDelay: { type: Number, default: undefined },
    /** A toggle's state; unset for a control that is not a toggle. */
    pressed: { type: Boolean, default: undefined },
    size: {
      type: String as PropType<KozmosButtonSize>,
      default: undefined,
    },
    variant: {
      type: String as PropType<KozmosButtonVariant>,
      default: undefined,
    },
    isLoading: { type: Boolean, default: undefined },
    emotion: {
      type: String as PropType<KozmosButtonEmotion>,
      default: undefined,
    },
  },
  slots: Object as SlotsType<{
    /** Decorative icon representing the map action. */
    icon: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    const revealed = useRevealOnChange(
      () => mapControlRevealKey(props.pressed, props.stateLabel),
      () => ({
        duration: props.revealDuration,
        delay: props.revealDelay,
        enabled: props.revealOnChange,
      }),
    );
    return () => {
      const { class: className, ...rest } = attrs;
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          KozmosButton,
          {
            "aria-label": mapControlAccessibleLabel(
              props.label,
              props.stateLabel,
              props.stateDescription,
            ),
            "aria-pressed": props.pressed,
            class: cn(MAP_CONTROL_CLASS, normalizeClass(className)),
            "data-presentation": mapControlPresentation(
              props.revealOnChange,
              revealed.value,
              props.presentation,
            ),
            type: "button",
            variant: mapControlVariant(
              props.variant,
              props.emphasis,
              props.pressed,
            ),
            size: props.size,
            emotion: props.emotion,
            isLoading: props.isLoading,
            ...rest,
          },
          () => [
            h(
              "span",
              { "aria-hidden": "true", class: MAP_CONTROL_MARK_CLASS },
              slots.icon?.(),
            ),
            h("span", { class: mapControlWordsClass(props.labelPlacement) }, [
              mapControlDrawsLabel(props.showLabel, props.stateLabel)
                ? h("span", { class: MAP_CONTROL_LINE_CLASS }, props.label)
                : null,
              props.stateLabel
                ? h("span", { class: MAP_CONTROL_LINE_CLASS }, props.stateLabel)
                : null,
            ]),
          ],
        ),
      ]);
    };
  },
});
