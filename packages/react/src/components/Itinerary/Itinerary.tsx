import React from "react";
import type { Instruction } from "@kozmos-ds/product-contracts";
import { InstructionText } from "../../utils/instruction";
import { directionMetrics } from "../../recipes/direction-step";
import {
  ITINERARY_CAPTION_CLASS,
  ITINERARY_CLASS,
  ITINERARY_ENDPOINT_CLASS,
  ITINERARY_LIST_CLASS,
  ITINERARY_STEP_ICON_CLASS,
  ITINERARY_STEP_METRICS_CLASS,
  ITINERARY_STEP_WORDS_CLASS,
  itineraryCurrentStep,
  itineraryNameClass,
  itineraryStepClass,
  itineraryStepMarkClass,
} from "../../recipes/itinerary";
import { cn } from "../../utils";
import { Button } from "../Button";
import {
  DirectionIcon,
  type DirectionType,
} from "../DirectionStep/DirectionStep";
import { DensityScope } from "../../theme/DensityScope";

/** One step of an itinerary, as the products present it. */
export interface ItineraryStep {
  id: string;
  /** The routing engine's own wording, optionally ordered parts with role/language. */
  instruction: Instruction;
  type: DirectionType;
  /** The step under way. */
  current?: boolean;
  /** Localized estimate for this step, not an actual journey total. */
  distance?: string;
  /** Localized estimate for this step. Missing and empty values are omitted. */
  duration?: string;
}

export interface ItineraryProps extends React.HTMLAttributes<HTMLElement> {
  origin: string;
  steps: ItineraryStep[];
  destination: string;
  originLabel?: string;
  destinationLabel?: string;
  /** What the list is called to assistive technology. */
  label?: string;
  /**
   * Draws an action at the end of the From row, after the place's name. The
   * host owns what follows: it opens the start point for editing and moves
   * focus there. Left out, the row has no action.
   */
  onEditOrigin?: () => void;
  /** As `onEditOrigin`, for the To row. */
  onEditDestination?: () => void;
  /** The actions' visible verb: RouteLocationField's `changeLabel`, "Change". */
  changeLabel?: string;
  /**
   * The From action's accessible name. Start it with `changeLabel`, the words
   * on the button, so a speech user can say what they see (WCAG 2.5.3). By
   * default it is `changeLabel` and `originLabel`, the row's caption: both
   * words the product translates, so the name is in one language.
   */
  editOriginLabel?: string;
  /** The To action's accessible name; by default `changeLabel` and `destinationLabel`. */
  editDestinationLabel?: string;
}

/**
 * The whole route as a list: where it starts, every step with the current
 * one emphasised, where it ends. Assistive technology reads the endpoints
 * with their labels and each step as one item, the current one marked
 * `aria-current="step"`. With `onEditOrigin` or `onEditDestination`, that
 * endpoint's row ends in a Change button.
 */
const Itinerary = React.forwardRef<HTMLElement, ItineraryProps>(
  (
    {
      className,
      origin,
      steps,
      destination,
      originLabel = "From",
      destinationLabel = "To",
      label = "Itinerary",
      onEditOrigin,
      onEditDestination,
      changeLabel = "Change",
      editOriginLabel = `${changeLabel} ${originLabel}`,
      editDestinationLabel = `${changeLabel} ${destinationLabel}`,
      ...props
    },
    ref,
  ) => {
    const currentStep = itineraryCurrentStep(steps);
    const endpoint = (
      caption: string,
      name: string,
      emphasised: boolean,
      onEdit?: () => void,
      editLabel?: string,
    ) => (
      <li className={ITINERARY_ENDPOINT_CLASS}>
        <span className={ITINERARY_CAPTION_CLASS}>{caption}</span>
        <span className={itineraryNameClass(emphasised)}>{name}</span>
        {onEdit && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            aria-label={editLabel}
            onClick={onEdit}
          >
            {changeLabel}
          </Button>
        )}
      </li>
    );
    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <section
          ref={ref}
          aria-label={label}
          className={cn(ITINERARY_CLASS, className)}
          {...props}
        >
          <ol className={ITINERARY_LIST_CLASS}>
            {endpoint(
              originLabel,
              origin,
              false,
              onEditOrigin,
              editOriginLabel,
            )}
            {steps.map((step) => {
              const current = step === currentStep;
              const metrics = directionMetrics(step.distance, step.duration);
              return (
                <li
                  key={step.id}
                  aria-current={current ? "step" : undefined}
                  className={itineraryStepClass(current)}
                >
                  <span className={itineraryStepMarkClass(current)}>
                    <DirectionIcon
                      type={step.type}
                      className={ITINERARY_STEP_ICON_CLASS}
                    />
                  </span>
                  <span className={ITINERARY_STEP_WORDS_CLASS}>
                    <span>
                      <InstructionText instruction={step.instruction} />
                    </span>
                    {metrics && (
                      <span className={ITINERARY_STEP_METRICS_CLASS}>
                        {metrics}
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
            {endpoint(
              destinationLabel,
              destination,
              true,
              onEditDestination,
              editDestinationLabel,
            )}
          </ol>
        </section>
      </DensityScope>
    );
  },
);
Itinerary.displayName = "Itinerary";

export { Itinerary };
