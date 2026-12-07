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
 * (the pill, the tile, the circle), as on iOS and Compose. Owned CSS places
 * it by `data-placement`.
 */
export const LOCATION_PIN_LABEL_CLASS =
  "kozmos-location-pin-label max-w-48 whitespace-nowrap rounded-control bg-background px-2 py-1 text-xs font-semibold text-foreground shadow-floating ring-1 ring-border";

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
