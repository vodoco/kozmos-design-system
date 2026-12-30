import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { DirectionKind, Instruction } from "@kozmos-ds/product-contracts";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Arriving,
  ElevatorDown,
  ElevatorUp,
  EscalatorDown,
  EscalatorUp,
  FollowTheLine,
  HardLeft,
  HardRight,
  RampDown,
  RampUp,
  RouteEnter,
  RouteExit,
  StairsDown,
  StairsUp,
  TurnBack,
  type KozmosIconComponent,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  DIRECTION_STEP_CLASS,
  DIRECTION_STEP_ICON_CLASS,
  DIRECTION_STEP_INSTRUCTION_CLASS,
  DIRECTION_STEP_METRICS_CLASS,
  DIRECTION_STEP_SYMBOL_CLASS,
  DIRECTION_STEP_WORDS_CLASS,
  directionMetrics,
  givenIcon,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { instructionSpans } from "../shared/instruction";

/**
 * React's `DIRECTION_ICONS`, the same glyph for each direction: Pointr's
 * wayfinding artwork, and the Pointr icon set's arrows for straight on, a
 * level change and a transition, which the artwork has no glyph for.
 * `direction-step.parity.spec.ts` draws every one in both.
 */
const DIRECTION_ICONS: Record<DirectionKind, KozmosIconComponent> = {
  straight: ArrowUp,
  left: HardLeft,
  right: HardRight,
  destination: Arriving,
  "lift-up": ElevatorUp,
  "lift-down": ElevatorDown,
  "escalator-up": EscalatorUp,
  "escalator-down": EscalatorDown,
  "stairs-up": StairsUp,
  "stairs-down": StairsDown,
  "level-up": ArrowUp,
  "level-down": ArrowDown,
  transition: ArrowRight,
  "turn-back": TurnBack,
  walking: FollowTheLine,
  enter: RouteEnter,
  exit: RouteExit,
  "ramp-up": RampUp,
  "ramp-down": RampDown,
};

/**
 * Vue's counterpart of React's DirectionIcon: a direction's arrow, the glyph
 * the step, the manoeuvre card, the itinerary and the rail draw. Decorative:
 * the instruction beside it says what it says, so assistive technology never
 * hears it. A `class` lands on the `<svg>`, and no other attribute does, as
 * React's takes none. A direction it does not know, from an adapter ahead of
 * the types, draws nothing rather than an invented turn.
 */
export const KozmosDirectionIcon = defineComponent({
  name: "KozmosDirectionIcon",
  inheritAttrs: false,
  props: {
    type: { type: String as PropType<DirectionKind>, required: true },
  },
  slots: Object as SlotsType<Record<never, never>>,
  setup(props, { attrs }) {
    return () => {
      const icon = givenIcon(DIRECTION_ICONS, props.type);
      return icon
        ? h(icon, {
            "aria-hidden": "true",
            ...(attrs.class ? { class: attrs.class } : {}),
          })
        : null;
    };
  },
});

/**
 * Vue's counterpart of React's DirectionStep: one step of a route, its
 * direction's symbol, 24 in a box of 32 with no circle behind it (decision
 * 315), then its instruction over its distance and time. It draws the
 * elements React's draws from the same recipe (`recipes/direction-step.ts`),
 * under a touch KozmosDensityScope (decision 89). The instruction is text, or
 * ordered parts, each in its language. Attributes land on the step.
 *
 * React's `children` is never drawn (its own children replace them), so the
 * default slot is declared and not drawn, as React's is.
 */
export const KozmosDirectionStep = defineComponent({
  name: "KozmosDirectionStep",
  inheritAttrs: false,
  props: {
    type: { type: String as PropType<DirectionKind>, required: true },
    /** Text, or ordered inline parts with secondary emphasis and speech language. */
    instruction: {
      type: [String, Array] as PropType<Instruction>,
      required: true,
    },
    distance: { type: String, default: undefined },
    duration: { type: String, default: undefined },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const metrics = directionMetrics(props.distance, props.duration);
      return h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        h(
          "div",
          {
            class: cn(DIRECTION_STEP_CLASS, normalizeClass(className)),
            ...rest,
          },
          [
            h("div", { class: DIRECTION_STEP_SYMBOL_CLASS }, [
              h(KozmosDirectionIcon, {
                type: props.type,
                class: DIRECTION_STEP_ICON_CLASS,
              }),
            ]),
            h("div", { class: DIRECTION_STEP_WORDS_CLASS }, [
              h(
                "p",
                { class: DIRECTION_STEP_INSTRUCTION_CLASS },
                instructionSpans(props.instruction),
              ),
              metrics
                ? h("p", { class: DIRECTION_STEP_METRICS_CLASS }, metrics)
                : null,
            ]),
          ],
        ),
      ]);
    };
  },
});
