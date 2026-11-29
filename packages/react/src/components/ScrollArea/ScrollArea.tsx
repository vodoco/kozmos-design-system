import * as React from "react";
import { cn } from "../../utils";
import {
  scrollAreaClasses,
  scrollAreaViewportClasses,
} from "../../recipes/scroll-area";

export interface ScrollAreaProps extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "vertical" | "horizontal" | "both";
  hideScrollbar?: boolean;
  snap?: "none" | "x" | "y" | "both";
  /** Attributes for the scrollable, keyboard-focusable viewport. The ref remains on the outer wrapper. */
  viewportProps?: React.HTMLAttributes<HTMLDivElement>;
}

const ScrollArea = React.forwardRef<HTMLDivElement, ScrollAreaProps>(
  (
    {
      className,
      children,
      orientation = "vertical",
      hideScrollbar = true,
      snap = "none",
      viewportProps,
      ...props
    },
    ref,
  ) => {
    return (
      <div
        ref={ref}
        // A vertical scroller needs a bounded height; a horizontal one
        // does not (recipes/scroll-area.ts).
        className={cn(scrollAreaClasses(orientation), className)}
        {...props}
      >
        <div
          tabIndex={0}
          {...viewportProps}
          className={cn(
            scrollAreaViewportClasses(orientation, hideScrollbar, snap),
            viewportProps?.className,
          )}
          style={{ WebkitOverflowScrolling: "touch", ...viewportProps?.style }}
        >
          {children}
        </div>
      </div>
    );
  },
);
ScrollArea.displayName = "ScrollArea";

export { ScrollArea };
