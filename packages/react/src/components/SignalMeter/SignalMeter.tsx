import React from "react";
import { cn } from "../../utils";
import { type Emotion } from "../../utils/emotion";
import {
  SIGNAL_METER_CLASS,
  SIGNAL_METER_DESCRIPTION_CLASS,
  signalMeterAria,
  signalMeterFill,
  signalMeterValue,
} from "../../recipes/signal-meter";
import { ProgressBar } from "../Progress/ProgressBar";
import { Tag } from "../Tag/Tag";

export interface SignalMeterProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** What is measured ("Signal strength"): the meter's name, read and not
   *  drawn. Your own heading says it to those who see it. */
  label: string;
  /** How strong it is now, 0 to 100. Out of range it is the nearer end. */
  value: number;
  /** What that strength means: the bar is drawn in the emotion's text colour
   *  and the reading in its Tag. Without one the bar is the theme's. */
  tone?: Emotion;
  /** The reading itself, in a Tag over the bar: "−58 dBm". */
  reading?: string;
  /** A line of muted words under the bar: "Strong · about 2 m away". */
  description?: string;
  /** The value as a screen reader says it after `label`: "strong, about 2
   *  metres". Without it, the `description`, else the `reading`. */
  valueText?: string;
}

/**
 * How strongly a thing is heard now, such as a beacon while a person walks
 * towards it: one bar that fills, with its reading over it and a line of words
 * under it. A screen reader finds one meter that says one sentence, and is
 * not told each time it changes. Progress is for a task that gets done.
 */
const SignalMeter = React.forwardRef<HTMLDivElement, SignalMeterProps>(
  (
    {
      className,
      label,
      value,
      tone,
      reading,
      description,
      valueText,
      ...props
    },
    ref,
  ) => {
    const strength = signalMeterValue(value);
    return (
      <div
        ref={ref}
        className={cn(SIGNAL_METER_CLASS, className)}
        {...signalMeterAria(
          label,
          strength,
          valueText ?? (description || reading),
        )}
        {...props}
      >
        {reading && (
          <Tag aria-hidden="true" emotion={tone} variant="secondary">
            {/* "−58 dBm" runs its own way, whatever the page's. */}
            <bdi>{reading}</bdi>
          </Tag>
        )}
        <ProgressBar
          aria-hidden="true"
          percentage={strength}
          fill={signalMeterFill(tone)}
          value={strength}
        />
        {description && (
          <span aria-hidden="true" className={SIGNAL_METER_DESCRIPTION_CLASS}>
            {description}
          </span>
        )}
      </div>
    );
  },
);
SignalMeter.displayName = "SignalMeter";

export { SignalMeter };
