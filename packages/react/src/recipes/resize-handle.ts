/**
 * ResizeHandle's recipe: the classes the handle, its line and its grip are
 * drawn with, and what a drag, a press and a key make of the panel's width,
 * for every framework that draws one. React's `ResizeHandle` and Vue's
 * `KozmosResizeHandle` build their element from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

import { zoomOf } from "./kiosk";

/**
 * The handle: the panel's edge, a line 1 wide, pressed 13 wide. Owned, so a
 * host without @scope resizes too.
 */
export const RESIZE_HANDLE_CLASS = "kozmos-resize-handle";
/** The line at 2, shown under the pointer, with focus and in a drag. */
export const RESIZE_HANDLE_LINE_CLASS = "kozmos-resize-handle-line";
/** The grip, half way down: with the line, and always on touch. */
export const RESIZE_HANDLE_GRIP_CLASS = "kozmos-resize-handle-grip";

/** The side of the handle its panel is on. */
export type ResizeHandlePanelPlacement = "start" | "end";

/** How far a pointer moves before a press is a drag. */
const DRAG_THRESHOLD = 3;

export interface ResizeHandleReading {
  /** The panel's width, 0 when it is collapsed. */
  size: number;
  min: number;
  max: number;
  step: number;
  collapsible: boolean;
  panelPlacement: ResizeHandlePanelPlacement;
  /** The width changed, as a drag moves or by a key. */
  change: (size: number) => void;
  /** The drag, the press or the key is done, at this width. */
  commit: (size: number) => void;
  /** A drag began or ended. */
  drag: (dragging: boolean) => void;
}

interface HandlePointer {
  button: number;
  clientX: number;
  currentTarget: EventTarget | null;
  pointerId: number;
}
interface HandleKey {
  altKey: boolean;
  ctrlKey: boolean;
  currentTarget: EventTarget | null;
  key: string;
  metaKey: boolean;
  preventDefault: () => void;
}

/**
 * The ARIA window splitter's behaviour, one for each handle: `read` gives
 * its props and width as they are now.
 *
 * - A drag follows the first pointer down and no other, captured, so it goes
 *   on past the handle. Past half its least width a collapsible panel
 *   collapses, and coming back it opens again.
 * - A press, or Enter, collapses a collapsible panel and gives it back the
 *   width it had.
 * - The arrows move the handle the way they point, Home gives the least width
 *   and End the most.
 */
export const createResizeHandle = (read: () => ResizeHandleReading) => {
  // The pointer that is down: where, at what width, and the last width told.
  let pressed:
    | { id: number; x: number; from: number; size: number }
    | undefined;
  // Whether the press under way, or the one just ended, became a drag: the
  // click that ends a drag is not a press.
  let dragged = false;
  // The width a collapsed panel opens to again: the last it was drawn at,
  // outside a drag.
  let open: number | undefined;

  const clamp = (size: number) => {
    const { min, max } = read();
    return Math.round(Math.min(max, Math.max(min, size)));
  };
  /** 1 when the panel grows as the handle moves right, -1 when left. */
  const growth = (handle: EventTarget | null) =>
    (getComputedStyle(handle as Element).direction === "rtl") ===
    (read().panelPlacement === "end")
      ? 1
      : -1;
  const settle = (size: number) => {
    if (size === read().size) return;
    read().change(size);
    read().commit(size);
  };
  const toggle = () => {
    const { collapsible, size } = read();
    if (size === 0) settle(clamp(open ?? 0));
    else if (collapsible) settle(0);
  };

  return {
    /** The width as it is drawn, told on every render. */
    drawn(size: number) {
      if (size > 0 && !pressed) open = size;
    },
    pointerDown(event: HandlePointer) {
      if (pressed || event.button !== 0) return;
      dragged = false;
      const { size } = read();
      pressed = { id: event.pointerId, x: event.clientX, from: size, size };
      (event.currentTarget as Element).setPointerCapture(event.pointerId);
    },
    pointerMove(event: HandlePointer) {
      if (pressed?.id !== event.pointerId) return;
      const moved = (event.clientX - pressed.x) / zoomOf(event.currentTarget);
      if (!dragged) {
        if (Math.abs(moved) < DRAG_THRESHOLD) return;
        dragged = true;
        read().drag(true);
      }
      const to = pressed.from + moved * growth(event.currentTarget);
      const { collapsible, min } = read();
      const size = collapsible && to < min / 2 ? 0 : clamp(to);
      if (size === pressed.size) return;
      pressed.size = size;
      read().change(size);
    },
    /** The pointer is up, or the browser took it. */
    pointerEnd(event: HandlePointer) {
      if (pressed?.id !== event.pointerId) return;
      const { from, size } = pressed;
      pressed = undefined;
      if (!dragged) return;
      read().drag(false);
      if (size !== from) read().commit(size);
    },
    /** A press, a screen reader's too, which has no pointer (`detail` 0). */
    click(event: { detail: number }) {
      if (event.detail === 0 || !dragged) toggle();
      dragged = false;
    },
    keyDown(event: HandleKey) {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { max, min, size, step } = read();
      if (event.key === "Enter") toggle();
      else if (event.key === "Home") settle(min);
      else if (event.key === "End") settle(max);
      else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        const by =
          growth(event.currentTarget) * (event.key === "ArrowRight" ? 1 : -1);
        // Collapsed, it opens at its least; at its least, it stays: Enter
        // and a press collapse it.
        if (size > 0) settle(clamp(size + by * step));
        else if (by > 0) settle(min);
      } else return;
      event.preventDefault();
    },
  };
};

/** The handle's own attributes: the separator, its values and its state. */
export const resizeHandleAttributes = ({
  size,
  min,
  max,
  collapsible,
  panelPlacement,
  dragging,
}: {
  size: number;
  min: number;
  max: number;
  collapsible: boolean;
  panelPlacement: ResizeHandlePanelPlacement;
  dragging: boolean;
}) =>
  ({
    role: "separator",
    tabIndex: 0,
    "aria-orientation": "vertical",
    "aria-valuenow": size,
    "aria-valuemin": collapsible ? 0 : min,
    "aria-valuemax": max,
    "data-panel": panelPlacement,
    "data-collapsed": size === 0 ? "" : undefined,
    "data-dragging": dragging ? "" : undefined,
  }) as const;
