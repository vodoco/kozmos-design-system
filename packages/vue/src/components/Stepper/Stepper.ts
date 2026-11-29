import {
  defineComponent,
  Fragment,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import { Check } from "@kozmos-ds/icons/vue";
import {
  cn,
  STEPPER_CHECK_CLASS,
  STEPPER_CIRCLE_CLASS,
  STEPPER_CIRCLE_STATE_CLASSES,
  STEPPER_CLASS,
  STEPPER_CONNECTOR_CLASS,
  STEPPER_CONNECTOR_STATE_CLASSES,
  STEPPER_DOT_CLASS,
  STEPPER_DOT_NAME_CLASS,
  STEPPER_DOTS_CLASS,
  STEPPER_DOTS_LIST_CLASS,
  STEPPER_LABEL_CLASS,
  STEPPER_LABEL_STATE_CLASSES,
  STEPPER_STEP_CLASS,
  stepperDots,
} from "#kozmos-recipes";
import type { KozmosStepperPositionLabel, KozmosStepperVariant } from "./types";

/**
 * Vue's counterpart of React's Stepper: where a flow is, from the same
 * recipe (`recipes/stepper.ts`). `steps` are the steps' names and
 * `current-step` the current one, from 0: earlier steps are done, and at
 * `steps.length` every one is. `numbered` (the default) draws a numbered
 * circle over each step's label, the current step `aria-current="step"`;
 * `dots` (GAP-191) one dot per step, the group named by its position
 * (`position-label`, a template with `{step}` and `{count}` or a function,
 * "Step 2 of 5" by default) and each dot by its step, in words a screen
 * reader reads and the page never shows. It takes no input.
 */
export const KozmosStepper = defineComponent({
  name: "KozmosStepper",
  inheritAttrs: false,
  props: {
    steps: { type: Array as PropType<string[]>, required: true },
    currentStep: { type: Number, required: true },
    variant: {
      type: String as PropType<KozmosStepperVariant>,
      default: "numbered",
    },
    positionLabel: {
      type: [String, Function] as PropType<KozmosStepperPositionLabel>,
      default: "Step {step} of {count}",
    },
  },
  slots: Object as SlotsType<{
    /** Drawn only by a dots stepper with no steps, as React draws `children`. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, slots }) {
    return () => {
      const { class: className, ...rest } = attrs;
      const appClass = normalizeClass(className);
      if (props.variant === "dots") {
        const count = props.steps.length;
        // No steps, no tour: the root alone, as the numbered stepper draws
        // it, with no group to name and no list.
        if (count === 0)
          return h(
            "div",
            { class: cn(STEPPER_DOTS_CLASS, appClass), ...rest },
            slots.default?.(),
          );
        const { position, stateOf } = stepperDots(
          count,
          props.currentStep,
          props.positionLabel,
        );
        return h(
          "div",
          {
            role: "group",
            "aria-label": position,
            class: cn(STEPPER_DOTS_CLASS, appClass),
            ...rest,
          },
          [
            h(
              "ol",
              { class: STEPPER_DOTS_LIST_CLASS },
              props.steps.map((name, index) => {
                const state = stateOf(index);
                return h(
                  "li",
                  {
                    key: index,
                    class: STEPPER_DOT_CLASS,
                    "data-state": state,
                    "aria-current": state === "current" ? "step" : undefined,
                  },
                  [h("span", { class: STEPPER_DOT_NAME_CLASS }, name)],
                );
              }),
            ),
          ],
        );
      }
      const { currentStep, steps } = props;
      return h(
        "div",
        { class: cn(STEPPER_CLASS, appClass), ...rest },
        steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isLast = index === steps.length - 1;
          return h(Fragment, { key: step }, [
            h(
              "div",
              {
                class: STEPPER_STEP_CLASS,
                "aria-current": isCurrent ? "step" : undefined,
              },
              [
                h(
                  "div",
                  {
                    class: cn(
                      STEPPER_CIRCLE_CLASS,
                      isCompleted
                        ? STEPPER_CIRCLE_STATE_CLASSES.completed
                        : isCurrent
                          ? STEPPER_CIRCLE_STATE_CLASSES.current
                          : STEPPER_CIRCLE_STATE_CLASSES.pending,
                    ),
                  },
                  [
                    isCompleted
                      ? h(Check, { class: STEPPER_CHECK_CLASS })
                      : String(index + 1),
                  ],
                ),
                h(
                  "span",
                  {
                    title: step,
                    class: cn(
                      STEPPER_LABEL_CLASS,
                      isCurrent
                        ? STEPPER_LABEL_STATE_CLASSES.current
                        : STEPPER_LABEL_STATE_CLASSES.other,
                    ),
                  },
                  step,
                ),
              ],
            ),
            isLast
              ? null
              : h("div", {
                  class: cn(
                    STEPPER_CONNECTOR_CLASS,
                    index < currentStep
                      ? STEPPER_CONNECTOR_STATE_CLASSES.done
                      : STEPPER_CONNECTOR_STATE_CLASSES.pending,
                  ),
                }),
          ]);
        }),
      );
    };
  },
});
