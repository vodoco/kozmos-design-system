/**
 * LocationPin's recipe: the SDK's map result markers (decision 71, GAP-120),
 * for every framework that draws one. React's `LocationPin` and Vue's
 * `KozmosLocationPin` draw from it, each under a touch DensityScope
 * (decision 89); owned CSS (`.kozmos-location-pin`) draws the markers,
 * anchors them and keeps a 44 target round a pressable one. The double tap's
 * timing is `double-tap.ts`'s gate. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** Where the words beside the marker stand: physical sides, in either direction. */
export type LocationPinLabelPlacement = "top" | "right" | "bottom" | "left";

/** The marker's own class, before a caller's: owned CSS draws the rest. */
export const LOCATION_PIN_CLASS = "kozmos-location-pin";

/**
 * The words beside the marker, 4 from it; at its side, centred on its shape
 * (the pill, the tile, the circle), as on iOS and Compose. Words with a thin
 * outline and no pill, as the map writes its own names (decision 305). Owned
 * CSS draws it, and places it by `data-placement`.
 */
export const LOCATION_PIN_LABEL_CLASS = "kozmos-location-pin-label";

/**
 * The place pin's teardrop: a circle of 40 whose bottom comes to a point,
 * three quarter arcs and a square corner turned -45 degrees about its
 * centre, as the SDK's sprite draws it; its tip is 48.28 below the circle's
 * top.
 */
export const LOCATION_PIN_TEARDROP =
  "M0 20 A20 20 0 0 1 20 0 A20 20 0 0 1 40 20 A20 20 0 0 1 20 40 L0 40 Z";

/** The result's pointer, under its pill: its tip is the anchor. */
export const LOCATION_PIN_POINTER = "M0 0H12L6 7Z";

/**
 * What a marker that isn't a search result says of its place (GAP-240): done
 * (`success`), done but not kept (`alert`), wrong (`danger`), or passed over
 * (`neutral`). Its label says it in words.
 */
export type LocationPinStatus = "neutral" | "success" | "alert" | "danger";

/** Which marker is drawn: owned CSS shapes and anchors it by `data-kind`. */
export type LocationPinKind = "result" | "featured" | "place" | "status";

/**
 * One marker from all a pin is given: a place on its own wins over its state,
 * and its state over `featured`. A state's pin, chosen, is the numbered one.
 */
export const locationPinKind = ({
  place,
  featured,
  status,
  selected,
}: {
  place: boolean;
  featured: boolean;
  status: LocationPinStatus | undefined;
  selected: boolean;
}): LocationPinKind =>
  place
    ? "place"
    : status
      ? selected
        ? "result"
        : "status"
      : featured
        ? "featured"
        : "result";

/**
 * A state's colours on the result's own pill, whose 2 border becomes the ring
 * of surface 0 round a disc of 28: the emotion's surface, and its glyph in
 * the emotion's text, or in the surface's ink where the text is too pale on
 * it. A disabled one takes none: it is in the greys, as every pin is.
 */
export const locationPinStatusColors = (
  status: LocationPinStatus,
  disabled: boolean,
) =>
  disabled
    ? undefined
    : {
        borderColor: "var(--semantics-surface-0)",
        backgroundColor: `var(--semantics-emotion-${status}-surface)`,
        color: `var(--semantics-emotion-${status}-${
          status === "success" || status === "danger" ? "text" : "on-surface"
        })`,
      };

/** Vue's types can't refuse a state with no label, as React's do. */
export const LOCATION_PIN_UNNAMED_STATUS_WARNING =
  'LocationPin: a pin with a status has no label, so a screen reader hears no state. Pass a label that says it, such as "Beacon 12, installed".';

/** A state's glyph is 16, whatever size the icon it is given has. */
export const LOCATION_PIN_GLYPH_BOX = {
  flex: "none",
  width: "16px",
  height: "16px",
} as const;

/** What a pin is and does, from what it is given. */
export interface LocationPinState {
  /** Interactive: a button, a Tab stop, pressed by Enter and Space. */
  isInteractive: boolean;
  /**
   * Enter opens the current pin (selected, or a place on its own), or one
   * whose only action is to open; any other pin it presses.
   */
  opensOnEnter: boolean;
  /**
   * A disabled pin is still a (disabled) button for assistive technology,
   * but lets pointers through to the map, as on SwiftUI.
   */
  takesPointers: boolean;
  /** A pin that opens keeps a second tap from the map (`keepSecondTap`). */
  keepsSecondTap: boolean;
}

export function locationPinState({
  opens,
  presses,
  disabled,
  selected,
  place,
}: {
  /** The product listens for the open (React's `onOpen`). */
  opens: boolean;
  /** The product listens for the press (React's `onClick`). */
  presses: boolean;
  disabled: boolean;
  selected: boolean;
  place: boolean;
}): LocationPinState {
  const isInteractive = presses || opens;
  return {
    isInteractive,
    opensOnEnter: opens && !disabled && (selected || place || !presses),
    takesPointers: isInteractive && !disabled,
    keepsSecondTap: opens && !disabled,
  };
}

/** The pin's description: the caller's, then the open hint's while Enter opens. */
export const locationPinDescribedBy = (
  describedBy: string | undefined,
  hintId: string | null,
) => [describedBy, hintId].filter(Boolean).join(" ") || undefined;

/**
 * MapLibre counts a second tap within 500 ms (its tap recognizer's
 * MAX_TAP_INTERVAL): on it, the map zooms and cancels the tap's click, so a
 * pin's details would never open. A pin keeps any second tap within that
 * window to itself.
 */
export const MAP_DOUBLE_TAP_MS = 500;

/**
 * Keeps a second tap on a pin from the map (decision 71: it opens "rather
 * than zooming the map"). A map listens for taps on its container, above the
 * pin: MapLibre zooms on a second tap there and cancels its click, so the pin
 * never saw it (measured with MapLibre GL 4.7.1, touch, Chromium and WebKit,
 * on 16 Oct: the map zoomed and the pin didn't open). Listened for on the pin
 * itself, natively, so it holds wherever a framework delegates its events.
 * Only a second tap is kept: a first tap, and a pan begun on the pin, still
 * reach the map. Returns what takes the listeners off.
 */
export function keepSecondTap(element: HTMLElement): () => void {
  let lastTapEnd = -Infinity;
  let second = false;
  const touchStart = (event: TouchEvent) => {
    second = event.timeStamp - lastTapEnd < MAP_DOUBLE_TAP_MS;
    if (second) event.stopPropagation();
  };
  const touchEnd = (event: TouchEvent) => {
    if (second) {
      event.stopPropagation();
      second = false;
      lastTapEnd = -Infinity;
    } else {
      lastTapEnd = event.timeStamp;
    }
  };
  const touchCancel = () => {
    second = false;
  };
  element.addEventListener("touchstart", touchStart, { passive: true });
  element.addEventListener("touchend", touchEnd, { passive: true });
  element.addEventListener("touchcancel", touchCancel, { passive: true });
  return () => {
    element.removeEventListener("touchstart", touchStart);
    element.removeEventListener("touchend", touchEnd);
    element.removeEventListener("touchcancel", touchCancel);
  };
}

/** A point on the map as the app projects it: pixels from its top left. */
export interface LocationPinPoint {
  x: number;
  y: number;
}

/** The old place's ring, across: smaller than a pin, which it is not. */
const MOVE_RING = 26;

/**
 * The ring where a thing stood before it was moved (GAP-249): dashed in the
 * theme's text colour round the surface's own, its centre on the old point.
 * The points are physical, so nothing here follows the reading direction: a
 * map is not mirrored. A pan that starts on it is the map's.
 */
export const locationPinMoveRing = ({ x, y }: LocationPinPoint) =>
  ({
    position: "absolute",
    left: `${x - MOVE_RING / 2}px`,
    top: `${y - MOVE_RING / 2}px`,
    boxSizing: "border-box",
    width: `${MOVE_RING}px`,
    height: `${MOVE_RING}px`,
    border: "2px dashed",
    borderRadius: "50%",
    backgroundColor: "var(--semantics-surface-0)",
    color: "var(--semantics-emotion-themed-text)",
    pointerEvents: "none",
  }) as const;

/** The line is drawn from the ring's centre, over its edges and out of it. */
export const LOCATION_PIN_MOVE_LINE_BOX = {
  position: "absolute",
  left: "50%",
  top: "50%",
  overflow: "visible",
} as const;

/**
 * The line from the ring's edge to the new point, from the ring's centre; none
 * where the ring covers the new point.
 */
export function locationPinMoveLine(
  from: LocationPinPoint,
  to: LocationPinPoint,
) {
  const x2 = to.x - from.x;
  const y2 = to.y - from.y;
  const out = MOVE_RING / 2 / Math.hypot(x2, y2);
  return out < 1 ? { x1: x2 * out, y1: y2 * out, x2, y2 } : undefined;
}
