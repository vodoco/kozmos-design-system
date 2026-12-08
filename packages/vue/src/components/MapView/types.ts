/**
 * MapView's public prop types, written out so the package's declarations
 * name nothing outside it. `types.check.ts` holds each to the shared
 * recipe's own type, so a variant added there fails the typecheck here.
 */

/**
 * How the map sits in what holds it: `framed` is a map in page flow, its
 * own surface with a boundary, a radius and a height to stand up in; `fill`
 * is a map that is the surface, edge to edge in its shell.
 */
export type KozmosMapViewVariant = "framed" | "fill";
