/**
 * MapControlsGroup's recipe: the map's own controls in a column — zoom, the
 * compass, and the location control or, during a route, the step-free one —
 * for every framework that draws them. React's `MapControlsGroup` and Vue's
 * `KozmosMapControlsGroup` draw from it, each under a touch DensityScope
 * (decision 89), each control a MapControlButton. Each framework draws the
 * marks the recipe names. Framework-free (`recipes.framework-free.test.ts`).
 */
import type { UserLocationState } from "@kozmos-ds/product-contracts";

/**
 * The group's own classes, before a caller's. A labelled control is wider
 * than the others, and they all keep to the end edge. Only its controls take
 * presses: the 8px between them are the map's (decision 46;
 * .kozmos-map-controls-group, owned-components.css).
 */
export const MAP_CONTROLS_GROUP_CLASS =
  "kozmos-map-controls-group relative flex flex-col items-end gap-2";

/**
 * Zoom: one surface, its two controls its segments. The surface, the
 * hairline between them and their inset focus rings are the owned
 * map-control rules.
 */
export const MAP_CONTROL_STACK_CLASS = "kozmos-reset kozmos-map-control-stack";

/**
 * One 24 box for every mark the location control can draw, so a labelled
 * control's words stay 8 from the pointer whatever the mark: a symbol's cone
 * and arc overflow it, centred, as Figma's absolutely placed cone does.
 */
export const MAP_CONTROL_GLYPH_CLASS = "kozmos-reset kozmos-map-control-glyph";

/** The compass turns to the map's bearing. */
export const MAP_COMPASS_CLASS = "transition-transform duration-300";
export const mapCompassTransform = (bearing: number): string =>
  `rotate(${bearing}deg)`;

/**
 * The location control's mark for each state, as the Location Tracking
 * Buttons revamp draws it (Figma `ce7phRJR1sCkH6zT8EMH8I`, `1:237`): the
 * outline pointer (`pointer`) while the map is not following, the solid
 * pointer with a cone (`following`) while it follows, the upright pointer
 * with the turning arc (`heading`) while the map turns with the visitor, and
 * the pointer struck through (`no-position`) when there is no position to
 * show.
 *
 * `locating` holds the outline's place, unseen, for the Button's spinner to
 * turn in (GAP-559). `stale` draws it: the revamp has no stale mark, and a
 * last-known fix is not following anything. `heading-paused` is the revamp's
 * rotational Off (434:31576): the upright pointer in outline
 * (`heading-paused`), heading remembered while the map has been moved away
 * (decision 45).
 *
 * The SDK's marks are 24 squares (decision 40, Tracking Indicator 434:31572).
 * The `following` and `heading` symbols sit on a 36-unit canvas with the
 * pointer in the middle 24, so they are drawn at 36 to put their pointer at
 * the outlines' 24 (`MAP_LOCATION_SYMBOL_SIZE`).
 */
export type MapLocationMarkName =
  | "pointer"
  | "following"
  | "heading"
  | "heading-paused"
  | "no-position";

export function mapLocationMark(state: UserLocationState): MapLocationMarkName {
  switch (state) {
    case "following":
      return "following";
    case "heading":
      return "heading";
    case "heading-paused":
      return "heading-paused";
    case "permission-denied":
    case "unavailable":
      return "no-position";
    default:
      return "pointer";
  }
}

/** The size the `following` and `heading` symbols are drawn at. */
export const MAP_LOCATION_SYMBOL_SIZE = 36;

/** No position to show: the SDK draws "No Location" alone, on one line. */
export const mapLocationHasNoPosition = (state: UserLocationState): boolean =>
  state === "permission-denied" || state === "unavailable";

/** The location control is pressed while the map follows the visitor. */
export const mapLocationPressed = (state: UserLocationState): boolean =>
  state === "following" || state === "heading";

/**
 * What the location control's name adds after its words, for a screen
 * reader: heading shows "On" as following does, and a paused heading "Off"
 * as off does; only their marks tell them apart on screen.
 */
export function mapLocationStateDescription(
  state: UserLocationState,
  headingDescription: string,
  headingPausedDescription: string,
): string | undefined {
  return state === "heading"
    ? headingDescription
    : state === "heading-paused"
      ? headingPausedDescription
      : undefined;
}
