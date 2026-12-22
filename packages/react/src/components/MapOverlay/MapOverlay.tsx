import React from "react";
import type { MapCollisionInsets } from "@kozmos-ds/product-contracts";
import { DensityScope } from "../../theme/DensityScope";
import { useScrollsMark } from "../../hooks/useScrollsMark";
import {
  MAP_OVERLAY_STACK_CLASS,
  mapOverlayClass,
  mapOverlayInsets,
} from "../../recipes/map-overlay";

export interface MapOverlayProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Use start/end corners to mirror with interface direction; left/right stay physical. */
  position?:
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
  width?: "auto" | "sm" | "md" | "lg" | "full";
  /** Extra renderer/attribution clearance supplied by the map adapter. */
  collisionInsets?: Partial<MapCollisionInsets>;
}

const MapOverlay = React.forwardRef<HTMLDivElement, MapOverlayProps>(
  (
    {
      className,
      position = "top-left",
      width = "auto",
      collisionInsets,
      children,
      style,
      ...props
    },
    ref,
  ) => {
    const stack = useScrollsMark<HTMLDivElement>();
    const insetStyle = {
      ...mapOverlayInsets(collisionInsets),
      ...style,
    } as React.CSSProperties;

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <div
          ref={ref}
          className={mapOverlayClass(position, width, className)}
          style={insetStyle}
          {...props}
        >
          {/* The stack scrolls when it is taller than the map leaves room for
            (recipes/map-overlay.ts). */}
          <div ref={stack} className={MAP_OVERLAY_STACK_CLASS}>
            {children}
          </div>
        </div>
      </DensityScope>
    );
  },
);

MapOverlay.displayName = "MapOverlay";

export { MapOverlay };
