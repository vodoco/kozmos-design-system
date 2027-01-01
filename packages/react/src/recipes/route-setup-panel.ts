/**
 * RouteSetupPanel's recipe: a route's setup, its title, its close, what it
 * holds and Continue, for every framework that draws one. React's
 * `RouteSetupPanel` and Vue's `KozmosRouteSetupPanel` draw it, each under a
 * touch DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";
import { surfaceClass, type SurfaceVariant } from "./surface";

/** The panel's own, before a caller's classes: on its own, a card; hosted, a part of the sheet. */
export const routeSetupPanelClass = (
  standalone: boolean,
  surface?: SurfaceVariant,
): string =>
  cn(
    "flex w-full min-w-0 flex-col gap-4 text-foreground",
    standalone
      ? cn(
          surfaceClass(surface),
          "kozmos-corner-card kozmos-corner-pad rounded-panel p-4 shadow-overlay",
        )
      : "kozmos-reset kozmos-corner-sheet",
  );
export const routeSetupHeaderClass = (standalone: boolean): string =>
  cn(
    standalone && "kozmos-corner-row",
    "kozmos-place-actions flex min-w-0 items-start justify-between gap-3",
  );
/** The title and what it says under it: one block, beside Close. */
export const ROUTE_SETUP_TITLES_CLASS = "flex min-w-0 flex-1 flex-col gap-1";
export const routeSetupTitleClass = (standalone: boolean): string =>
  cn(
    standalone && "kozmos-corner-title",
    "m-0 min-w-0 text-xl font-semibold [overflow-wrap:anywhere]",
  );
/**
 * Close, an IconButton. On its own the panel is the card, and Close is in its
 * corner (decision 313); at the top of the map shell's panel, in that panel's
 * (decision 316).
 */
export const ROUTE_SETUP_CLOSE_CLASS = "kozmos-corner-end shrink-0";
export const ROUTE_SETUP_CLOSE_VARIANT = "outline";
/** Black in the pale edge, as a place's close (decision 303). */
export const ROUTE_SETUP_CLOSE_EMOTION = "neutral";
/** Its X, as a place's card's. */
export const ROUTE_SETUP_CLOSE_ICON_SIZE = 20;
export const ROUTE_SETUP_DESCRIPTION_CLASS =
  "kozmos-muted-text m-0 text-sm [overflow-wrap:anywhere]";
/**
 * Round Continue. Hosted, it is held at the edge of a shell's panel too short
 * for all of the setup, with 16 above and below it that take no room.
 */
export const routeSetupActionsClass = (
  standalone: boolean,
): string | undefined =>
  standalone ? undefined : "kozmos-panel-actions -my-4 py-4";
export const ROUTE_SETUP_CONTINUE_CLASS =
  "h-auto min-h-11 w-full whitespace-normal";
