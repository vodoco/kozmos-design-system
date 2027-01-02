/**
 * MapOverlay's recipe: the box a product's map chrome floats in, in one of
 * the map's corners or edges, for every framework that draws one. React's
 * `MapOverlay` and Vue's `KozmosMapOverlay` draw from it, each under a
 * touch DensityScope (decision 89); its stack is marked `data-scrolls`
 * while it overflows (`scrolls-mark.ts`). Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import type { MapCollisionInsets } from "@kozmos-ds/product-contracts";
import { cn } from "../utils";

/** Where the overlay sits: start/end mirror with the interface direction; left/right stay physical. */
export type MapOverlayPositionName =
  | "top-left"
  | "top-right"
  | "bottom-left"
  | "bottom-right"
  | "top-start"
  | "top-end"
  | "bottom-start"
  | "bottom-end"
  | "top-center"
  | "bottom-center";

/** How wide the overlay is, inside the map's insets. */
export type MapOverlayWidthName = "auto" | "sm" | "md" | "lg" | "full";

const positionClasses: Record<MapOverlayPositionName, string> = {
  "top-left": "left-[var(--map-overlay-left)] top-[var(--map-overlay-top)]",
  "top-right": "right-[var(--map-overlay-right)] top-[var(--map-overlay-top)]",
  "bottom-left":
    "bottom-[var(--map-overlay-bottom)] left-[var(--map-overlay-left)]",
  "bottom-right":
    "bottom-[var(--map-overlay-bottom)] right-[var(--map-overlay-right)]",
  "top-start": "kozmos-map-overlay-start top-[var(--map-overlay-top)]",
  "top-end": "kozmos-map-overlay-end top-[var(--map-overlay-top)]",
  "bottom-start": "kozmos-map-overlay-start bottom-[var(--map-overlay-bottom)]",
  "bottom-end": "kozmos-map-overlay-end bottom-[var(--map-overlay-bottom)]",
  "top-center": "left-1/2 top-[var(--map-overlay-top)] -translate-x-1/2",
  "bottom-center":
    "bottom-[var(--map-overlay-bottom)] left-1/2 -translate-x-1/2",
};

const widthClasses: Record<MapOverlayWidthName, string> = {
  auto: "w-auto max-w-[calc(100%_-_var(--map-overlay-left)_-_var(--map-overlay-right))]",
  sm: "w-[min(20rem,calc(100%_-_var(--map-overlay-left)_-_var(--map-overlay-right)))]",
  md: "w-[min(24rem,calc(100%_-_var(--map-overlay-left)_-_var(--map-overlay-right)))]",
  lg: "w-[min(32rem,calc(100%_-_var(--map-overlay-left)_-_var(--map-overlay-right)))]",
  full: "w-[calc(100%_-_var(--map-overlay-left)_-_var(--map-overlay-right))]",
};

/** The overlay's classes, before a caller's class. */
export function mapOverlayClass(
  position: MapOverlayPositionName,
  width: MapOverlayWidthName,
  className?: string,
): string {
  return cn(
    "pointer-events-none absolute z-50 flex flex-col gap-4",
    positionClasses[position],
    widthClasses[width],
    className,
  );
}

/**
 * The insets the overlay keeps from the map's edges: the safe area, 16px,
 * and the renderer's or attribution's clearance the map adapter supplies.
 * A caller's style is laid over them.
 */
export function mapOverlayInsets(
  collisionInsets?: Partial<MapCollisionInsets>,
): Record<string, string> {
  // The map's pixels, which a kiosk's overlay is not drawn in (kiosk.ts).
  const inset = (side: keyof MapCollisionInsets) =>
    `${collisionInsets?.[side] ?? 0}px / var(--kozmos-zoom, 1)`;
  return {
    "--map-overlay-top": `calc(env(safe-area-inset-top) + 1rem + ${inset("top")})`,
    "--map-overlay-right": `calc(env(safe-area-inset-right) + 1rem + ${inset("right")})`,
    "--map-overlay-bottom": `calc(env(safe-area-inset-bottom) + 1rem + ${inset("bottom")})`,
    "--map-overlay-left": `calc(env(safe-area-inset-left) + 1rem + ${inset("left")})`,
  };
}

/**
 * The stack inside the overlay, which scrolls when it is taller than the
 * map leaves room for. Its rule keeps the floating shadow's reach clear
 * around what it holds, so the scroll box's clip no longer cuts a
 * control's shadow and edge (GAP-082); see .kozmos-map-overlay-stack.
 */
export const MAP_OVERLAY_STACK_CLASS = "kozmos-reset kozmos-map-overlay-stack";
