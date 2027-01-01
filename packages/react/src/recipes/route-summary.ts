import { cn } from "../utils";
import { surfaceClass, type SurfaceVariant } from "./surface";

/**
 * RouteSummary's recipe: the classes of its two layouts, the estimate and the
 * navigation, for every framework that draws one. React's `RouteSummary` and
 * Vue's `KozmosRouteSummary` draw from it. The transport icon's box is
 * `direction-step.ts`'s, the destination's picture `destination-image.ts`'s
 * and its live status `live-status.ts`'s; where End sits in the card's corner
 * is owned CSS (`.kozmos-corner-…`, decisions 313, 314 and 316).
 * Framework-free (`recipes.framework-free.test.ts`).
 */

/** The card, in either layout: `room` is its padding, or its corner's bar. */
const card = (surface: SurfaceVariant, room: string): string =>
  `${surfaceClass(surface)} kozmos-corner-card flex w-full flex-col rounded-panel text-foreground shadow-overlay transition-all duration-300 ${room}`;
const PADDED = "kozmos-corner-pad p-4";

/* The estimate layout. */

/**
 * The card, before a caller's classes. With End it is one row, its button in
 * the middle of its height and as far from the top and the foot as from the
 * side (decision 314); `marked` where a transport icon stands before the time.
 */
export const routeSummaryEstimateClass = (
  surface: SurfaceVariant,
  ends: boolean,
  marked: boolean,
): string =>
  card(
    surface,
    `${ends ? cn("kozmos-corner-bar", marked && "kozmos-corner-bar-marked") : PADDED} gap-4`,
  );
export const routeSummaryRowClass = (ends: boolean): string =>
  ends ? "kozmos-corner-bar-row" : "flex justify-between items-start";
export const routeSummaryWordsClass = (ends: boolean): string =>
  ends ? "kozmos-corner-bar-words" : "flex items-center gap-3";
export const ROUTE_SUMMARY_ESTIMATE_CLASS = "flex flex-col";
export const ROUTE_SUMMARY_ETA_CLASS =
  "text-xl font-bold tracking-tight text-foreground";
/** Muted, and on glass the foreground colour (decision 48). */
export const ROUTE_SUMMARY_DISTANCE_CLASS =
  "kozmos-muted-text text-sm font-medium";
/** At the Button's own corner, which the card's curve is parallel to. */
export const ROUTE_SUMMARY_BAR_END_CLASS = "kozmos-corner-bar-end";
export const ROUTE_SUMMARY_START_CLASS = "w-full";
/** End's mark and Start's. */
export const ROUTE_SUMMARY_ICON_CLASS = "w-5 h-5";

/* The navigation layout. */

/**
 * The summary, before a caller's classes: a card of its own, or hosted, with
 * no surface, corner, shadow or padding, where a panel already is one. On its
 * own End is in the card's corner, level with the name (decision 313); at the
 * top of the map shell's panel, in that panel's (decision 316).
 */
export const routeSummaryNavigationClass = (
  surface: SurfaceVariant,
  hosted: boolean,
  ends: boolean,
): string =>
  cn(
    hosted
      ? "kozmos-reset flex w-full flex-col text-foreground"
      : card(surface, PADDED),
    hosted && ends && "kozmos-corner-sheet",
    "gap-3",
  );
/**
 * The name and End, or the close: black in the pale edge, as a place's
 * (decision 303). Wrapped under a long name, End keeps the row's 12 under it.
 */
export const routeSummaryHeadClass = (
  hosted: boolean,
  corner: boolean,
  closes: boolean,
): string =>
  cn(
    closes && "kozmos-place-actions",
    "flex flex-wrap justify-between gap-3",
    corner ? "kozmos-corner-row items-start gap-y-5" : "items-center",
    hosted && "kozmos-route-summary-head",
  );
/** The room the name takes before End wraps: the name's own, or its lines'. */
export const ROUTE_SUMMARY_NAME_ROOM_CLASS = "min-w-0 flex-1 basis-40";
export const routeSummaryTitleClass = (
  corner: boolean,
  alone: boolean,
): string =>
  cn(
    corner && "kozmos-corner-title",
    "kozmos-route-summary-destination m-0 text-xl font-semibold leading-tight text-foreground",
    alone && ROUTE_SUMMARY_NAME_ROOM_CLASS,
  );
/** The live status under the name; its colour is `live-status.ts`'s. */
export const ROUTE_SUMMARY_STATUS_CLASS =
  "kozmos-route-summary-destination m-0 text-sm font-semibold";
/** Muted, and on glass the foreground colour (decision 48). */
export const ROUTE_SUMMARY_LOCATION_CLASS =
  "kozmos-route-summary-destination kozmos-muted-text m-0 text-sm";
/**
 * End, at the Button's own corner, a rounded rectangle, not a pill (decision
 * 234, 1 Dec 2026): End is a button among buttons.
 */
export const ROUTE_SUMMARY_END_CLASS =
  "kozmos-corner-end h-auto min-h-11 max-w-full shrink-0 whitespace-normal [overflow-wrap:anywhere]";
/** The time, the distance and the arrival, on one row. */
export const ROUTE_SUMMARY_STATS_CLASS =
  "m-0 flex flex-wrap items-baseline gap-3 text-[15px] text-foreground";
export const ROUTE_SUMMARY_DURATION_CLASS = "font-semibold";
export const ROUTE_SUMMARY_ARRIVAL_CLASS = "ms-auto";
export const ROUTE_SUMMARY_ACTIONS_CLASS = "kozmos-route-summary-actions";
