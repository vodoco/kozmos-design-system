import { cn } from "../utils";

/**
 * MapView's recipe: the map's host, for every framework that draws one.
 * React's `MapView` and Vue's `KozmosMapView` draw from it, each under a
 * touch DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** How the map sits in what holds it: in page flow (`framed`), or as the surface (`fill`). */
export type MapViewVariantName = "framed" | "fill";

/**
 * The host's classes, before a caller's class. Its own stacking context,
 * framed or filling: what the map draws, a MapOverlay's z-index 50 or a map
 * engine's own layers, stacks inside the map, so it cannot draw over a
 * page's sticky header (also 50) or over AdaptiveMapShell's top bar,
 * controls and panel (site GAP-40). A `framed` map has its own surface, a
 * boundary, a radius and a height to stand up in; a `fill` map is the
 * surface, and has none of them. In a kiosk it keeps the page's own pixels
 * and what stands on it is the kiosk's size (owned-kiosk.css).
 */
export function mapViewClass(
  variant: MapViewVariantName,
  className?: string,
): string {
  return cn(
    "kozmos-map-view relative isolate h-full w-full overflow-hidden bg-muted",
    variant === "framed" &&
      "min-h-[400px] rounded-control border border-border",
    className,
  );
}

/**
 * The host's role. A filling map is inside a shell that has already named
 * the map area a region, so naming it again has a screen reader announce
 * the same surface twice: `group` keeps the label without the second
 * landmark. A caller's own role still wins.
 */
export function mapViewRole(
  variant: MapViewVariantName,
  role?: string,
): string {
  return role ?? (variant === "fill" ? "group" : "region");
}
