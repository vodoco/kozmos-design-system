/**
 * RouteOptionCard's recipe: one way there, with its time, its distance and a
 * warning, for every framework that draws one. React's `RouteOptionCard` and
 * Vue's `KozmosRouteOptionCard` draw it, a `<button>` under a touch
 * DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

/**
 * The card, before a caller's classes. The fill is owned: the background
 * colour, and for the chosen option the theme's 5% tint on it, with a second
 * pixel inside its theme edge, as a radio card's (kozmos-route-option).
 */
export const routeOptionCardClass = (selected: boolean): string =>
  cn(
    "kozmos-route-option flex min-h-24 w-full min-w-52 flex-col justify-between rounded-container border p-3 text-start text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed",
    selected ? "border-primary" : "border-border hover:bg-hover-fill/60",
  );
export const ROUTE_OPTION_HEAD_CLASS =
  "flex w-full items-center gap-2 text-sm font-semibold";
export const ROUTE_OPTION_ICON_CLASS = "text-primary";
/** The glyph for a preference, inside it. */
export const ROUTE_OPTION_GLYPH_CLASS = "h-4 w-4";
export const ROUTE_OPTION_LABEL_CLASS = "truncate";
export const ROUTE_OPTION_FIGURES_CLASS =
  "mt-3 flex w-full items-end justify-between gap-3";
export const ROUTE_OPTION_DURATION_CLASS = "text-xl font-semibold leading-none";
export const ROUTE_OPTION_DISTANCE_CLASS = "text-xs text-muted-foreground";
export const ROUTE_OPTION_WARNING_CLASS =
  "mt-2 block text-xs text-warning-text";
