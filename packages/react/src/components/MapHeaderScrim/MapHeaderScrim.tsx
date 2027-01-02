import React from "react";
import { cn } from "../../utils";
import { MAP_HEADER_SCRIM_CLASS } from "../../recipes/map-header-scrim";
import { DensityScope } from "../../theme/DensityScope";

export interface MapHeaderScrimProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** How far down it reaches, in pixels: whole for 55% of that, then fading
   *  out. Your header's words belong in the whole part. */
  height?: number;
}

/**
 * What lets the words at the top of a map be read: a blur of the map under
 * them, 180 tall, whole for its top half and fading out below, with no colour
 * and no edge of its own. Put it over the map and under the words, in a box
 * that is positioned, such as AdaptiveMapShell's `map`. It takes no press and
 * a screen reader never meets it. With transparency reduced it is a plain
 * fade of the surface.
 */
const MapHeaderScrim = React.forwardRef<HTMLDivElement, MapHeaderScrimProps>(
  ({ className, height = 180, style, ...props }, ref) => (
    <DensityScope density="touch" asChild>
      <div
        ref={ref}
        aria-hidden="true"
        className={cn(MAP_HEADER_SCRIM_CLASS, className)}
        style={{ height, ...style }}
        {...props}
      />
    </DensityScope>
  ),
);
MapHeaderScrim.displayName = "MapHeaderScrim";

export { MapHeaderScrim };
