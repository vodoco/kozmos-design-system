import React from "react";
import * as ProgressPrimitive from "@radix-ui/react-progress";
import { cn } from "../../utils";
import { progressBar, progressWaitSpeaks } from "../../recipes/progress";

export interface ProgressBarProps extends React.ComponentPropsWithoutRef<
  typeof ProgressPrimitive.Root
> {
  /** How much of the bar is drawn, 0 to 100; the value's own share. */
  percentage?: number;
  placement?: "inline" | "top";
  label?: React.ReactNode;
  /** What a part puts on the fill: SignalMeter's tone, and its stillness
   *  with motion reduced. */
  fill?: { className: string; style: React.CSSProperties };
}

/**
 * Progress's bar, internal: Progress draws it, and so do TourStep and
 * SignalMeter, which have no ring to carry.
 *
 * With a value it fills from the inline start, as far as `percentage` (right
 * to left from the right, as SwiftUI's and Compose's do). With none at all,
 * `undefined` or `null`, it waits (GAP-159): a quarter-wide segment sweeps
 * from the inline start to the inline end every 2 s and stands still in the
 * middle under reduced motion (the stylesheet's .kozmos-progress-sweep). A
 * value that is not a number, or out of range, is an empty bar, as it always
 * was.
 *
 * A wait is said once, by a polite status beside the bar, mounted empty and
 * given its words after (GAP-226): the label, else the product's own name
 * for the bar, else "Loading". The words are read when the wait starts and
 * kept, so a label that changes while it waits is not said again. Bars that
 * start waiting together (within 500 ms) share one announcement, the
 * first's; a wait that starts later speaks. The sweep changes nothing a screen
 * reader reads. `placement="top"` is the page's loading bar.
 */
export const ProgressBar = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressBarProps
>(
  (
    {
      className,
      value,
      percentage = 0,
      placement,
      label,
      fill,
      "aria-label": ariaLabel,
      "aria-labelledby": labelledBy,
      ...props
    },
    ref,
  ) => {
    const waiting = value == null;
    const [barClassName, indicatorClassName, waitName] = progressBar(
      placement,
      waiting,
      label,
    );
    const words = React.useRef<[React.ReactNode, string | undefined]>([
      null,
      undefined,
    ]);
    words.current = [label || ariaLabel, labelledBy];
    const [said, setSaid] = React.useState<React.ReactNode>(null);
    // The group this bar opened, so an effect run again for the same wait
    // (React's strict mode) still speaks.
    const opened = React.useRef<number>();
    React.useEffect(() => {
      if (!waiting) return;
      const [own, by] = words.current;
      // Bars that start waiting together share one announcement, the
      // first's (recipes/progress.ts).
      const group = progressWaitSpeaks(opened.current);
      if (group !== undefined) {
        opened.current = group;
        setSaid(
          own ||
            by
              ?.split(" ")
              .map((id) => document.getElementById(id)?.textContent)
              .join(" ")
              .trim() ||
            "Loading",
        );
      }
      return () => setSaid(null);
    }, [waiting]);
    return (
      <>
        <ProgressPrimitive.Root
          ref={ref}
          value={value}
          className={cn(barClassName, className)}
          aria-labelledby={labelledBy}
          aria-label={
            waiting && !ariaLabel && !labelledBy ? waitName : ariaLabel
          }
          {...props}
        >
          <ProgressPrimitive.Indicator
            className={cn(indicatorClassName, fill?.className)}
            style={
              waiting ? undefined : { width: `${percentage}%`, ...fill?.style }
            }
          />
        </ProgressPrimitive.Root>
        {waiting && (
          <span role="status" aria-live="polite" className="sr-only">
            {said}
          </span>
        )}
      </>
    );
  },
);
ProgressBar.displayName = "ProgressBar";
