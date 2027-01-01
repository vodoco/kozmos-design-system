/**
 * RoutingInputGroup's recipe: a route's points as fields, each with its mark
 * beside it, and what adds, removes and swaps them, for every framework that draws
 * one. React's `RoutingInputGroup` and Vue's `KozmosRoutingInputGroup` draw
 * it, each under a touch DensityScope (decision 89), on the surface role.
 * Framework-free (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";
import { surfaceClass, type SurfaceVariant } from "./surface";

/** The card on its surface, before a caller's classes; hosted, the panel it stands in is the card. */
export const routingInputGroupClass = (
  surface?: SurfaceVariant,
  hosted = false,
): string =>
  hosted
    ? "flex items-start gap-3 w-full"
    : `flex items-start gap-3 w-full ${surfaceClass(surface)} p-4 rounded-panel shadow-overlay transition-all duration-300`;

/** The points: each a row of its mark, its field and its remove. */
export const ROUTING_FIELDS_CLASS = "min-w-0 flex flex-col gap-3 grow";
export const ROUTING_FIELD_ROW_CLASS = "flex items-center gap-2";
/**
 * A point's mark, in the middle of its own row. The line to the next is drawn
 * in halves that meet between the two rows, 8 clear of each mark, so both
 * follow a row of any height (decision 320).
 */
export const ROUTING_MARK_CLASS =
  "relative me-1 flex w-4 shrink-0 items-center justify-center self-stretch";
/** The last point's pin; every other point has a ring. */
export const ROUTING_PIN_CLASS = "h-4 w-4 shrink-0 text-primary";
/** A point's ring: the start's in the theme's colour, a stop's muted. */
export const routingRingClass = (isFirst: boolean): string =>
  cn(
    "h-3.5 w-3.5 shrink-0 rounded-pill border-2",
    isFirst ? "border-primary bg-primary/20" : "border-muted-foreground",
  );
/** The half of a line that comes down to a mark: a pin, or a ring. */
export const routingLineOverClass = (isLast: boolean): string =>
  cn(
    "absolute inset-x-[7px] -top-1.5 rounded-b-pill bg-border",
    isLast ? "bottom-[calc(50%+1rem)]" : "bottom-[calc(50%+15px)]",
  );
/** The half of a line that leaves a ring for the next point. */
export const ROUTING_LINE_UNDER_CLASS =
  "absolute inset-x-[7px] -bottom-1.5 top-[calc(50%+15px)] rounded-t-pill bg-border";
/**
 * A field's label, which names nothing (the field's aria-label does): a tap 2
 * over or under the 40-tall field reaches it, so its target is 44 (GAP-585),
 * as WayfindingInputRow's. It takes the row but for the mark and the remove
 * button.
 */
export const ROUTING_FIELD_CLASS = "kozmos-routing-field";
/**
 * A field, 40 tall on a wash with no edge. It keeps the control radius and
 * the standard focus ring, as every other field does. Until 2026-09-22 this
 * one was rounded-panel (24) and drew no ring (ring-0): the only field in the
 * system with no visible focus. The owned `.kozmos-washed-field` rule draws
 * the wash from `--kozmos-field-wash`, and focused from
 * `--kozmos-field-wash-focus`, in every browser (GAP-311): it was black at 5 %
 * and white at 10 % written in as utilities over it (10 and 20 focused),
 * which a theme could not reach.
 */
export const ROUTING_INPUT_CLASS =
  "kozmos-washed-field kozmos-routing-input h-10 text-sm border-transparent transition-all duration-300";
export const ROUTING_REMOVE_CLASS =
  "w-11 h-11 shrink-0 text-muted-foreground hover:text-destructive-text";

/** Swap and add, at the card's end. */
export const ROUTING_ACTIONS_CLASS =
  "flex flex-col gap-2 shrink-0 justify-center";
export const ROUTING_SWAP_CLASS =
  "w-11 h-11 mt-6 shrink-0 bg-secondary hover:bg-secondary/80 text-foreground";
/** Add: under the swap's place with two points, at the top with more. */
export const routingAddClass = (count: number): string =>
  cn("w-11 h-11 shrink-0 text-muted-foreground", count === 2 ? "mt-5" : "mt-0");
/** Remove's, swap's and add's glyphs. */
export const ROUTING_ICON_CLASS = "w-4 h-4";

/** A point's own words, as the group reads them. */
interface RoutingPointWords {
  value: string;
  placeholder?: string;
  label?: string;
}

/** A field's name: its own label, or its place in the route. */
export const routingPointLabel = (
  { label }: RoutingPointWords,
  index: number,
  count: number,
): string =>
  label ||
  (index === 0
    ? "Origin"
    : index === count - 1
      ? "Destination"
      : `Stop ${index}`);
export const routingPointPlaceholder = (
  { placeholder }: RoutingPointWords,
  index: number,
): string =>
  placeholder || (index === 0 ? "Choose Starting Point" : "Choose Destination");
/** Remove's name, unless the product gives its own. */
export const routingRemoveLabel = (point: RoutingPointWords): string =>
  `Remove ${point.label || point.placeholder || point.value || "route point"}`;
/** Whether a point is a stop between the ends: the ones that are removed. */
export const routingPointIsStop = (index: number, count: number): boolean =>
  index > 0 && index < count - 1;
