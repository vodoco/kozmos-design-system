/**
 * SignalMeter's recipe (decision 282, GAP-242): how strongly a thing is heard
 * now, for every framework that draws one. React's `SignalMeter` and Vue's
 * `KozmosSignalMeter` put Tag's reading over Progress's own bar and a muted
 * line under it, and say all of it once, as one meter. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

import { EMOTIONS, type Emotion } from "./emotion";

/** The reading, the bar and the words, 8 apart, from the inline start. */
export const SIGNAL_METER_CLASS = "flex w-full flex-col items-start gap-2";

export const SIGNAL_METER_DESCRIPTION_CLASS = "text-sm text-muted-foreground";

/** A strength from 0 to 100; what is not a number is none. */
export const signalMeterValue = (value: number) =>
  Math.min(100, Math.max(0, value)) || 0;

/**
 * What the meter puts on Progress's fill: the tone, its emotion's text colour
 * as Progress's ring has it, and no movement with motion reduced. The colour
 * is inline, which forced colours still replace.
 */
export const signalMeterFill = (tone: Emotion | undefined) => ({
  className: "motion-reduce:transition-none",
  style:
    tone && EMOTIONS.includes(tone)
      ? { backgroundColor: `var(--semantics-emotion-${tone}-text)` }
      : {},
});

/**
 * A meter, not a progress bar: it says how much there is now, not how much is
 * done, and it is not live, so a reading that changes many times a second is
 * read when a person comes to it and never told. Its value is the app's
 * sentence, not a percentage.
 */
export const signalMeterAria = (
  label: string,
  value: number,
  valueText: string | undefined,
) =>
  ({
    role: "meter",
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": value,
    "aria-valuetext": valueText,
  }) as const;
