import React from "react";
import { DensityScope } from "../../theme/DensityScope";
import { mapViewClass, mapViewRole } from "../../recipes/map-view";

/**
 * How the map sits in what holds it.
 *
 * `framed` is a map in page flow: its own surface, with a boundary, a radius
 * and a height to stand up in. `fill` is a map that IS the surface — inside
 * AdaptiveMapShell it covers the screen edge to edge, and a border, a rounded
 * corner or a 400px floor there are all wrong: the frame is the window.
 */
export type MapViewVariant = "framed" | "fill";

export interface MapViewProps extends React.HTMLAttributes<HTMLDivElement> {
  children?: React.ReactNode;
  /** Accessible name for the rendered map surface. */
  mapLabel?: string;
  variant?: MapViewVariant;
}

const MapView = React.forwardRef<HTMLDivElement, MapViewProps>(
  (
    {
      className,
      children,
      mapLabel = "Map",
      role,
      variant = "framed",
      ...props
    },
    ref,
  ) => (
    // The SDK's touch geometry under any density (decision 89).
    <DensityScope density="touch" asChild>
      <div
        ref={ref}
        aria-label={mapLabel}
        // Its own stacking context, and `group` inside a shell that already
        // named the map area a region (site GAP-40): recipes/map-view.ts.
        className={mapViewClass(variant, className)}
        role={mapViewRole(variant, role)}
        {...props}
      >
        {children}
      </div>
    </DensityScope>
  ),
);
MapView.displayName = "MapView";

export { MapView };
