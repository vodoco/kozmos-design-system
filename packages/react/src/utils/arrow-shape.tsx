import {
  ARROW_EDGE_CLASS,
  ARROW_POINTS,
  ARROW_VIEW_BOX,
  arrowSurfacePoints,
} from "../recipes/arrow";

/**
 * The pointer Popover's and Tooltip's arrows draw, edged as their bubble is
 * (GAP-665): the child of Radix's `<Arrow asChild>`, which gives it its size,
 * its class and its place.
 */
export const arrowShape = (width: number | string, height: number | string) => (
  <svg viewBox={ARROW_VIEW_BOX}>
    <polygon className={ARROW_EDGE_CLASS} points={ARROW_POINTS} />
    <polygon points={arrowSurfacePoints(Number(width), Number(height))} />
  </svg>
);
