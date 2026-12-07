import { cn } from "../utils";

/**
 * UserLocationMarker's recipe: the visitor's blue dot, its halo, its
 * pulsing ring and its heading cone, for every framework that draws one.
 * React's `UserLocationMarker` and Vue's `KozmosUserLocationMarker` draw
 * from it, each under a touch DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The marker's box, before a caller's class: the 64 map marker, or the 18 dot. */
export function userLocationMarkerClass(
  compact: boolean,
  className?: string,
): string {
  return cn(
    "relative flex items-center justify-center",
    compact ? "h-[18px] w-[18px]" : "min-h-16 min-w-16",
    className,
  );
}

/** The halo: 64 at 14 %, still. */
export const USER_LOCATION_HALO_CLASS =
  "absolute h-16 w-16 rounded-pill bg-map-marker-dot opacity-[0.14] outline-none pointer-events-none";

/** The ring: 48, pulsing, still under reduced motion. */
export const USER_LOCATION_RING_CLASS =
  "absolute h-12 w-12 rounded-pill bg-map-marker-dot opacity-30 animate-ping motion-reduce:animate-none outline-none pointer-events-none";

/** The heading cone's box, turned by the heading about its centre. */
export const USER_LOCATION_CONE_CLASS =
  "absolute h-16 w-16 pointer-events-none";

/** The cone's box's style at a heading, in degrees. */
export const userLocationConeStyle = (heading: number) => ({
  transform: `rotate(${heading}deg)`,
  transformOrigin: "center",
});

/**
 * The heading cone, as SwiftUI and Compose draw it (Olcay, 2026-10-05): in
 * the 64 box, from the centre to 15 % and 85 % of the top edge, the top a
 * quadratic curve whose control point is 10 % above it. The curve rises 5 %
 * past the box, so the svg does not clip.
 */
export const USER_LOCATION_CONE_PATH = "M32 32 L9.6 0 Q32 -6.4 54.4 0 Z";

/** The cone's gradient's id, from a per-instance id, so paint references stay local. */
export const userLocationConeId = (id: string) =>
  `kozmos-location-cone-${id.replace(/:/g, "")}`;

/**
 * The cone's fill: the marker's blue fading from the centre to nothing 32
 * out, drawn at 40 %.
 */
export const USER_LOCATION_CONE_COLOR = "var(--semantics-map-marker-dot)";

/**
 * The dot: 18, the marker's blue, with a 3 ring and no shadow, as SwiftUI
 * and Compose draw it (Olcay, 2026-10-05). The blue and the full marker's
 * white ring are fixed in both themes, so the dot clears 3:1 against its
 * ring in dark as in light; the compact dot's ring is the background, the
 * surface it sits on. Off the level in view the dot goes hollow: the ring
 * keeps the marker findable while the empty middle says it is not here.
 */
export function userLocationDotClass(
  offFloor: boolean,
  compact: boolean,
): string {
  return cn(
    "relative z-10 h-[18px] w-[18px] rounded-pill",
    offFloor
      ? "border-[3px] border-map-marker-dot bg-background"
      : cn(
          "border-[3px] bg-map-marker-dot",
          compact ? "border-background" : "border-map-marker-ring",
        ),
  );
}
