import * as React from "react";
import { cn } from "../../utils";
// The recipe is shared with Vue's KozmosResizeHandle (recipes/resize-handle.ts).
import {
  createResizeHandle,
  RESIZE_HANDLE_CLASS,
  RESIZE_HANDLE_GRIP_CLASS,
  RESIZE_HANDLE_LINE_CLASS,
  resizeHandleAttributes,
  type ResizeHandlePanelPlacement,
  type ResizeHandleReading,
} from "../../recipes/resize-handle";

export type { ResizeHandlePanelPlacement };

export interface ResizeHandleProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children" | "defaultValue"
> {
  /** The panel's width in pixels, controlled. 0 is a collapsed panel. */
  value?: number;
  /** The width it starts from when `value` is not given: `min` without it. */
  defaultValue?: number;
  /** The panel's least width, in pixels. */
  min: number;
  /** The panel's greatest width, in pixels. */
  max: number;
  /** How far an arrow key moves the handle: 16 by default. */
  step?: number;
  /**
   * The panel can be put away: dragged past half its least width, or by a
   * press on the handle or Enter, which bring it back as wide as it was. Its
   * width is then 0. False by default.
   */
  collapsible?: boolean;
  /**
   * The side of the handle its panel is on: `"start"` (the default), a panel
   * at the page's start, or `"end"`. It follows the direction, so right to
   * left mirrors it.
   */
  panelPlacement?: ResizeHandlePanelPlacement;
  /** The handle's name, "Resize panel" by default. Localize it here. */
  label?: string;
  /** The panel's new width, as a drag moves and by each key. */
  onValueChange?: (value: number) => void;
  /** The width once a drag, a press or a key is done: what to remember. */
  onValueCommit?: (value: number) => void;
}

/** The app's handler, then the handle's own unless the app prevented it. */
const after =
  <E extends React.SyntheticEvent>(
    app: ((event: E) => void) | undefined,
    own: (event: E) => void,
  ) =>
  (event: E) => {
    app?.(event);
    if (!event.defaultPrevented) own(event);
  };

/**
 * The edge of a panel, dragged to resize it (GAP-530): the ARIA window
 * splitter's separator, with the panel's width as its value. It is the handle
 * alone: put it between the panel and what is beside it in a row, and give
 * the panel the width it reports.
 */
const ResizeHandle = React.forwardRef<HTMLDivElement, ResizeHandleProps>(
  (
    {
      value,
      defaultValue,
      min,
      max,
      step = 16,
      collapsible = false,
      panelPlacement = "start",
      label = "Resize panel",
      onValueChange,
      onValueCommit,
      className,
      onClick,
      onKeyDown,
      onLostPointerCapture,
      onPointerDown,
      onPointerMove,
      onPointerUp,
      ...props
    },
    ref,
  ) => {
    const [own, setOwn] = React.useState(defaultValue ?? min);
    const [dragging, setDragging] = React.useState(false);
    const size = value ?? own;
    const reading: ResizeHandleReading = {
      size,
      min,
      max,
      step,
      collapsible,
      panelPlacement,
      change: (next) => {
        if (value === undefined) setOwn(next);
        onValueChange?.(next);
      },
      commit: (next) => onValueCommit?.(next),
      drag: setDragging,
    };
    const latest = React.useRef(reading);
    latest.current = reading;
    const [handle] = React.useState(() =>
      createResizeHandle(() => latest.current),
    );
    handle.drawn(size);

    return (
      <div
        ref={ref}
        {...resizeHandleAttributes({
          size,
          min,
          max,
          collapsible,
          panelPlacement,
          dragging,
        })}
        aria-label={props["aria-labelledby"] ? undefined : label}
        className={cn(RESIZE_HANDLE_CLASS, className)}
        {...props}
        onClick={after(onClick, handle.click)}
        onKeyDown={after(onKeyDown, handle.keyDown)}
        onLostPointerCapture={after(onLostPointerCapture, handle.pointerEnd)}
        onPointerDown={after(onPointerDown, handle.pointerDown)}
        onPointerMove={after(onPointerMove, handle.pointerMove)}
        onPointerUp={after(onPointerUp, handle.pointerEnd)}
      >
        <span aria-hidden="true" className={RESIZE_HANDLE_LINE_CLASS} />
        <span aria-hidden="true" className={RESIZE_HANDLE_GRIP_CLASS} />
      </div>
    );
  },
);
ResizeHandle.displayName = "ResizeHandle";

export { ResizeHandle };
