/**
 * The pointer of a Popover, a Tooltip and a TourStep: the bubble's surface
 * with the bubble's own edge down its two free sides, so the thin line runs
 * round the whole shape (GAP-665). Without it the pointer, on a page of the
 * bubble's own colour, was only a gap in the line: in the dark it was not to
 * be seen at all. React's parts and Vue's draw from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 *
 * It is Radix's own arrow, a triangle on a 30 by 10 box scaled to its size,
 * filled with the edge's colour, and over it a smaller one in the surface's,
 * 1 in from the two free sides. They share the side that meets the bubble,
 * over its border, so no line runs across there.
 */

/** The edge's triangle: the bubble's border colour (owned-components.css). */
export const ARROW_EDGE_CLASS = "kozmos-arrow-edge";
/** The whole pointer, as Radix draws it. */
export const ARROW_VIEW_BOX = "0 0 30 10";
export const ARROW_POINTS = "0,0 30,0 15,10";

/**
 * The surface's triangle in a pointer `width` across and `height` deep: 1 in
 * from the slanted sides, measured across them. One sized in a unit, `1.5rem`,
 * is no number here: it is all surface, as it was before it had a line.
 */
export function arrowSurfacePoints(width: number, height: number) {
  if (Number.isNaN(width + height)) return ARROW_POINTS;
  const half = width / 2;
  // How much of the triangle is left with 1 taken off its free sides: the
  // same share along the bubble as from the tip. A pointer too small to hold
  // a line is all line.
  const left =
    half > 0 && height > 0
      ? Math.max(1 - Math.hypot(half, height) / (half * height), 0)
      : 0;
  const at = (value: number) => Number(value.toFixed(3));
  return `${at(15 - 15 * left)},0 ${at(15 + 15 * left)},0 15,${at(10 * left)}`;
}
