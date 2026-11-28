import React from "react";
import { Check } from "@kozmos-ds/icons";
import { cn } from "../../utils";
import {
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
} from "../../recipes/stepper";

/**
 * How the steps are drawn: `numbered`, a numbered circle over each step's
 * label, or `dots`, one dot per step with no label shown, as a tour's
 * progress is. The indicator style only: an orientation, and a status for
 * each step, would sit beside it (GAP-173).
 */
export type StepperVariant = "numbered" | "dots";

export interface StepperProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Each step's name: the numbered variant's labels, and each dot's name. */
  steps: string[];
  /** The current step, from 0. Earlier steps are done; at `steps.length`, every one is. */
  currentStep: number;
  /** `numbered` (the default) or `dots` (GAP-191). */
  variant?: StepperVariant;
  /**
   * The dots' position, read as the group's name: a function of the step
   * (from 1) and the count, or a template with `{step}` and `{count}`.
   * English by default, "Step 2 of 5". Once every step is done, the step is
   * the last.
   */
  positionLabel?: string | ((step: number, count: number) => string);
}

const Stepper = React.forwardRef<HTMLDivElement, StepperProps>(
  (
    {
      className,
      steps,
      currentStep,
      variant = "numbered",
      positionLabel = "Step {step} of {count}",
      ...props
    },
    ref,
  ) => {
    if (variant === "dots") {
      const count = steps.length;
      // No steps, no tour: the root alone, as the numbered stepper draws it,
      // with no group to name and no list.
      if (count === 0)
        return (
          <div
            ref={ref}
            className={cn(STEPPER_DOTS_CLASS, className)}
            {...props}
          />
        );
      const { position, stateOf } = stepperDots(
        count,
        currentStep,
        positionLabel,
      );
      // The dots draw no label, so the group says where the tour is and each
      // dot is named by its step, in text a screen reader reads and the page
      // never shows. The current dot is the long one, so its shape says it
      // as well as its colour; the pending ones are foreground 500, 3:1 or
      // more on the page, a popover and the muted fill in both themes.
      return (
        <div
          ref={ref}
          role="group"
          aria-label={position}
          className={cn(STEPPER_DOTS_CLASS, className)}
          {...props}
        >
          <ol className={STEPPER_DOTS_LIST_CLASS}>
            {steps.map((name, index) => {
              const state = stateOf(index);
              return (
                <li
                  key={index}
                  className={STEPPER_DOT_CLASS}
                  data-state={state}
                  aria-current={state === "current" ? "step" : undefined}
                >
                  <span className={STEPPER_DOT_NAME_CLASS}>{name}</span>
                </li>
              );
            })}
          </ol>
        </div>
      );
    }
    return (
      <div ref={ref} className={cn(STEPPER_CLASS, className)} {...props}>
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isLast = index === steps.length - 1;

          return (
            <React.Fragment key={step}>
              {/* A step can shrink below its label, which then truncates: the
                  row fits any width without widening the page. The label's
                  text stays whole for assistive technology, and the title
                  shows it on hover. The current step is `aria-current="step"`,
                  so a screen reader hears which step the visitor is on: it
                  set none until 2026-10-21. */}
              <div
                className={STEPPER_STEP_CLASS}
                aria-current={isCurrent ? "step" : undefined}
              >
                <div
                  className={cn(
                    STEPPER_CIRCLE_CLASS,
                    // The rings and fills by state (recipes/stepper.ts).
                    isCompleted
                      ? STEPPER_CIRCLE_STATE_CLASSES.completed
                      : isCurrent
                        ? STEPPER_CIRCLE_STATE_CLASSES.current
                        : STEPPER_CIRCLE_STATE_CLASSES.pending,
                  )}
                >
                  {isCompleted ? (
                    <Check className={STEPPER_CHECK_CLASS} />
                  ) : (
                    index + 1
                  )}
                </div>
                <span
                  title={step}
                  className={cn(
                    STEPPER_LABEL_CLASS,
                    isCurrent
                      ? STEPPER_LABEL_STATE_CLASSES.current
                      : STEPPER_LABEL_STATE_CLASSES.other,
                  )}
                >
                  {step}
                </span>
              </div>
              {!isLast && (
                <div
                  className={cn(
                    STEPPER_CONNECTOR_CLASS,
                    index < currentStep
                      ? STEPPER_CONNECTOR_STATE_CLASSES.done
                      : STEPPER_CONNECTOR_STATE_CLASSES.pending,
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  },
);
Stepper.displayName = "Stepper";

export { Stepper };
