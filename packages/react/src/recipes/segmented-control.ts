/**
 * SegmentedControl's recipe: the track and its segments, for every framework
 * that draws one. React's `SegmentedControl` (on Radix's ToggleGroup) and
 * Vue's `KozmosSegmentedControl` build the same elements from it.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import { cva } from "class-variance-authority";
import { cn } from "../utils";

/** A control's size: `sm` and `default` are 52 tall, `lg` 56. */
export type SegmentedControlSize = "sm" | "default" | "lg";

// The track, 1 of edge and 3 of room round the segments, so as tall as they
// are and 8: 52, or 56 large; in compact density 36, 40 and 48, as a small
// button, a field and a large button are there (GAP-146). A line comment: React's
// declarations name this recipe, and a doc comment here would be written into
// them. The track has a control's corner, 16, and a segment, 4 inside it, 12. A
// small one is no rounder than an icon button of its height, so 14 and 10 on
// compact's 36 and 28 (decision 333).
export const segmentedControlVariants = cva(
  "inline-flex max-w-full overflow-x-auto items-center justify-start rounded-control border bg-muted p-[3px] text-muted-foreground transition-colors aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-destructive data-[disabled=true]:bg-disabled data-[disabled=true]:text-disabled-foreground",
  {
    variants: {
      fullWidth: {
        true: "w-full",
        false: "w-fit",
      },
      size: {
        sm: "rounded-icon-control-lg",
        default: "",
        lg: "",
      },
    },
    defaultVariants: {
      fullWidth: false,
      size: "default",
    },
  },
);

/** A segment. */
export const segmentedControlItemVariants = cva(
  // GAP-267 (decision 201): an option is a one-column grid whose column is
  // `minmax(max-content, M)`, M its minimum width less its padding. Its
  // words are its min-content width, and its words or its minimum,
  // whichever is wider, its max-content width: every engine reads both off
  // the grid, so the track asks for the same room it always did, and when
  // it is given less, each option gives up its spare width, down to its
  // words (min-width: min-content) and never past them, so they are never
  // clipped and never run into the next option's. Only when the words alone
  // are wider does the track scroll. A width with a min-width of
  // max-content did the same in Chromium and Firefox, but WebKit counted
  // the width alone in the track's, and scrolled German options with room.
  // The grid centres the label in the option, as the flex box did.
  "kozmos-segment inline-grid min-w-min items-center justify-center justify-items-center whitespace-nowrap rounded-[calc(var(--semantics-radius-control)_*_1px_-_4px)] font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:text-[color:var(--primitives-colors-foreground-500)] data-[state=on]:bg-background data-[state=on]:text-foreground disabled:data-[state=on]:text-[color:var(--primitives-colors-foreground-500)]",
  {
    variants: {
      fullWidth: {
        true: "flex-1",
        false: "shrink",
      },
      size: {
        sm: "min-h-icon-control-sm px-3 text-xs rounded-[calc(var(--semantics-radius-control)*var(--density-icon-control-radius-share-lg,1)*1px-4px)]",
        default: "min-h-icon-control px-4 text-sm",
        lg: "min-h-icon-control-lg px-5 text-sm",
      },
    },
    // The minimum widths, 97, 117 and 137, less each size's padding, 12,
    // 16 and 20 a side.
    compoundVariants: [
      {
        fullWidth: false,
        size: "sm",
        className: "grid-cols-[minmax(max-content,73px)]",
      },
      {
        fullWidth: false,
        size: "default",
        className: "grid-cols-[minmax(max-content,85px)]",
      },
      {
        fullWidth: false,
        size: "lg",
        className: "grid-cols-[minmax(max-content,97px)]",
      },
    ],
    defaultVariants: {
      fullWidth: false,
      size: "default",
    },
  },
);

/**
 * The track's own focus ring, drawn inside it, over `segmentedControlVariants`.
 */
export const SEGMENTED_CONTROL_FOCUS_CLASS =
  "focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/**
 * A segment's class: the recipe's, the error's words on the chosen one, and
 * in a disabled control the greys (decision 301): the chosen segment a step
 * darker than its track, every word in the disabled foreground. A segment
 * disabled on its own takes foreground 500: at rest its words are already
 * the disabled foreground's grey.
 */
export function segmentedControlItemClass({
  fullWidth,
  size,
  hasError,
  disabled,
}: {
  fullWidth: boolean;
  size: SegmentedControlSize;
  hasError: boolean;
  disabled: boolean;
}) {
  return cn(
    segmentedControlItemVariants({ fullWidth, size }),
    hasError && "data-[state=on]:text-destructive-text",
    disabled &&
      "disabled:text-disabled-foreground disabled:data-[state=on]:bg-secondary disabled:data-[state=on]:text-disabled-foreground",
  );
}

/**
 * The segment's one grid item, whatever its label holds: eight between its
 * parts, as Button and ToggleButton space theirs (an icon beside its words).
 */
export const SEGMENTED_CONTROL_LABEL_CLASS =
  "inline-flex items-center justify-center gap-2";
