import React from "react";
import { cn } from "../../utils";
import { DestinationImage } from "../../utils/navigation-presentation";
import { Button } from "../Button";
import {
  ARRIVAL_DONE_CLASS,
  ARRIVAL_LOCATION_CLASS,
  ARRIVAL_MESSAGE_CLASS,
  ARRIVAL_METRIC_CLASS,
  ARRIVAL_METRIC_LABEL_CLASS,
  ARRIVAL_METRICS_CLASS,
  ARRIVAL_PLACE_CLASS,
  ARRIVAL_PLACE_WORDS_CLASS,
  ARRIVAL_TITLE_CLASS,
  ARRIVAL_VALUE_CLASS,
  arrivalPanelClass,
} from "../../recipes/arrival-panel";
import type { SurfaceVariant } from "../../recipes/surface";
import { DensityScope } from "../../theme/DensityScope";

export interface ArrivalPanelProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "title"
> {
  destination: string;
  destinationImage?: string;
  locationText?: string;
  title?: string;
  message?: string;
  /** Actual elapsed journey time supplied by the host, never a remaining estimate. */
  actualDurationText?: string;
  /** Actual travelled distance supplied by the host. Missing values are omitted. */
  actualDistanceText?: string;
  durationLabel?: string;
  distanceLabel?: string;
  doneLabel?: string;
  onDone: () => void;
  /** The host is finishing navigation; prevents further activation while pending. */
  pending?: boolean;
  /** Hosted by default: the sheet owns padding, surface, focus and dismissal. */
  presentation?: "hosted" | "standalone";
  surface?: SurfaceVariant;
}

/** Host-confirmed arrival content. Does not detect arrival, announce, dismiss or reset a route. */
export const ArrivalPanel = React.forwardRef<HTMLDivElement, ArrivalPanelProps>(
  (
    {
      destination,
      destinationImage,
      locationText,
      title = "You've arrived",
      message,
      actualDurationText,
      actualDistanceText,
      durationLabel = "Journey time",
      distanceLabel = "Distance travelled",
      doneLabel = "Done",
      onDone,
      pending = false,
      presentation = "hosted",
      surface = "solid",
      className,
      ...props
    },
    ref,
  ) => (
    // The SDK's touch geometry under any density (decision 89).
    <DensityScope density="touch" asChild>
      <div
        ref={ref}
        {...props}
        data-presentation={presentation}
        className={cn(arrivalPanelClass(presentation, surface), className)}
      >
        <h2 className={ARRIVAL_TITLE_CLASS}>{title}</h2>
        <div className={ARRIVAL_PLACE_CLASS}>
          {destinationImage && (
            <DestinationImage key={destinationImage} src={destinationImage} />
          )}
          <div className={ARRIVAL_PLACE_WORDS_CLASS}>
            <p className={ARRIVAL_VALUE_CLASS}>{destination}</p>
            {locationText && (
              <p className={ARRIVAL_LOCATION_CLASS}>{locationText}</p>
            )}
          </div>
        </div>
        {message && <p className={ARRIVAL_MESSAGE_CLASS}>{message}</p>}
        {(actualDurationText || actualDistanceText) && (
          <dl className={ARRIVAL_METRICS_CLASS}>
            {actualDurationText && (
              <div className={ARRIVAL_METRIC_CLASS}>
                <dt className={ARRIVAL_METRIC_LABEL_CLASS}>{durationLabel}</dt>
                <dd className={ARRIVAL_VALUE_CLASS}>{actualDurationText}</dd>
              </div>
            )}
            {actualDistanceText && (
              <div className={ARRIVAL_METRIC_CLASS}>
                <dt className={ARRIVAL_METRIC_LABEL_CLASS}>{distanceLabel}</dt>
                <dd className={ARRIVAL_VALUE_CLASS}>{actualDistanceText}</dd>
              </div>
            )}
          </dl>
        )}
        <Button
          type="button"
          className={ARRIVAL_DONE_CLASS}
          onClick={onDone}
          disabled={pending}
          aria-busy={pending || undefined}
        >
          {doneLabel}
        </Button>
      </div>
    </DensityScope>
  ),
);
ArrivalPanel.displayName = "ArrivalPanel";
