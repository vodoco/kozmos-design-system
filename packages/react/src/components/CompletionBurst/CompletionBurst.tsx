import React from "react";
import { Check } from "@kozmos-ds/icons";
import {
  COMPLETION_BURST_BOX,
  COMPLETION_BURST_DISC,
  COMPLETION_BURST_DISC_CLASS,
  COMPLETION_BURST_PATHS,
  COMPLETION_BURST_SPARKS,
  COMPLETION_BURST_SPARKS_CLASS,
  COMPLETION_BURST_VIEW_BOX,
} from "../../recipes/completion-burst";

export interface CompletionBurstProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** The mark's icon, drawn at 32. A tick when you give none. */
  icon?: React.ReactNode;
}

/**
 * A thing is done: a mark in the success colours, and sparks that fly out
 * from it once, in about half a second, and stay where they land. It plays
 * when it is drawn, never loops, and plays again when its `key` changes. With
 * motion reduced it is still from the start. A screen reader never meets it:
 * your own words say what is done.
 */
const CompletionBurst = React.forwardRef<HTMLDivElement, CompletionBurstProps>(
  ({ icon, style, ...props }, ref) => (
    <div
      ref={ref}
      aria-hidden="true"
      style={{ ...COMPLETION_BURST_BOX, ...style }}
      {...props}
    >
      <svg
        className={COMPLETION_BURST_SPARKS_CLASS}
        fill="none"
        style={COMPLETION_BURST_SPARKS as React.CSSProperties}
        viewBox={COMPLETION_BURST_VIEW_BOX}
      >
        {COMPLETION_BURST_PATHS.map(([d, emotion, width]) => (
          <path
            key={d}
            d={d}
            style={{ stroke: `var(--semantics-emotion-${emotion}-text)` }}
            strokeLinecap="round"
            strokeWidth={width}
          />
        ))}
      </svg>
      <span
        className={COMPLETION_BURST_DISC_CLASS}
        style={COMPLETION_BURST_DISC}
      >
        {icon ?? <Check />}
      </span>
    </div>
  ),
);
CompletionBurst.displayName = "CompletionBurst";

export { CompletionBurst };
