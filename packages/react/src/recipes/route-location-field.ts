/**
 * RouteLocationField's recipe: a place found by searching, or the place
 * chosen, for every framework that draws one. React's `RouteLocationField`
 * and Vue's `KozmosRouteLocationField` draw it, each under a touch
 * DensityScope (decision 89), round the Core Combobox. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

/** The field, before a caller's classes. */
export const ROUTE_LOCATION_CLASS =
  "flex min-w-0 flex-col gap-2 text-foreground";

/**
 * The chosen place. With Change (`edits`), the action stands beside the whole
 * of it; with Clear, in its label's row.
 */
export const routeLocationPlaceClass = (edits: boolean): string =>
  cn(
    "min-w-0 gap-2 rounded-control border border-border p-3",
    edits
      ? "grid grid-cols-[minmax(0,1fr)_fit-content(50%)] gap-x-3"
      : "flex flex-col",
  );
export const routeLocationPlaceRowClass = (edits: boolean): string =>
  edits ? "contents" : "flex min-w-0 items-center justify-between gap-3";
export const ROUTE_LOCATION_PLACE_LABEL_CLASS =
  "kozmos-muted-text min-w-0 text-sm [overflow-wrap:anywhere]";
export const routeLocationPlaceActionClass = (edits: boolean): string =>
  cn(
    "h-auto min-h-11 max-w-full shrink-0 whitespace-normal [overflow-wrap:anywhere]",
    edits && "col-start-2 row-start-1 row-span-2 min-w-0 self-center",
  );
export const ROUTE_LOCATION_PLACE_WORDS_CLASS =
  "min-w-0 [overflow-wrap:anywhere]";
export const ROUTE_LOCATION_PLACE_NAME_CLASS = "m-0 text-base font-semibold";
export const ROUTE_LOCATION_PLACE_DESCRIPTION_CLASS =
  "kozmos-muted-text m-0 text-sm";

/** The label over the search, and what clears it or gives it up. */
export const ROUTE_LOCATION_SEARCH_ROW_CLASS =
  "flex min-w-0 flex-wrap items-center justify-between gap-2";
export const ROUTE_LOCATION_SEARCH_LABEL_CLASS =
  "kozmos-muted-text text-sm [overflow-wrap:anywhere]";
/**
 * On the label's line, which stays as tall as the label, so the field does
 * not move when they appear (decision 321). Wrapped, they are 44 apart.
 */
export const ROUTE_LOCATION_SEARCH_ACTIONS_CLASS =
  "flex min-w-0 flex-wrap items-center gap-x-2 gap-y-6";
export const ROUTE_LOCATION_SEARCH_ACTION_CLASS =
  "kozmos-label-action max-w-full whitespace-normal [overflow-wrap:anywhere]";
/** The map action's glyph. */
export const ROUTE_LOCATION_MAP_ICON_CLASS = "h-4 w-4";

/** Whether a search in this state offers places: while it is not out. */
export const routeLocationSuggests = (status: string): boolean =>
  status === "idle" || status === "ready";

/**
 * The places offered: a place with a blank identity, or one another place
 * has too, is left out rather than resolved arbitrarily.
 */
export function routeLocationSuggestions<Place extends { value: string }>(
  options: readonly Place[],
  suggests: boolean,
): Place[] {
  const counts = new Map<string, number>();
  for (const option of options)
    counts.set(option.value, (counts.get(option.value) ?? 0) + 1);
  return suggests
    ? options.filter(
        (option) => option.value.trim() && counts.get(option.value) === 1,
      )
    : [];
}

/** What the field says under itself, unless the product says it. */
export const routeLocationMessage = (
  status: string,
  statusText: string | undefined,
  emptyText: string,
): string | undefined =>
  statusText ??
  (status === "loading"
    ? "Searching locations…"
    : status === "error"
      ? "Locations are unavailable"
      : status === "empty"
        ? emptyText
        : undefined);

/** Whether the blue dot's place can be offered: one with an identity. */
export const routeLocationIsUsable = <
  Place extends { value: string; disabled?: boolean },
>(
  place: Place | null | undefined,
): place is Place => Boolean(place?.value.trim() && !place.disabled);
