/**
 * SaveLocationCard's recipe: a place the visitor keeps (their car, a desk)
 * on a card with its actions, for every framework that draws one. React's
 * `SaveLocationCard` and Vue's `KozmosSaveLocationCard` draw it, each under
 * a touch DensityScope (decision 89), on the surface role. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";
import { surfaceClass, type SurfaceVariant } from "./surface";

/** The card on its surface, before a caller's classes. */
export const saveLocationCardClass = (surface?: SurfaceVariant): string =>
  `${surfaceClass(surface)} kozmos-corner-card kozmos-corner-pad shadow-overlay rounded-panel p-4 flex flex-col gap-4 transition-all duration-300`;

/**
 * The header: the disc, the titles and, when saved, the note's button in the
 * card's corner (decision 313), level with the title. Saved or not, the title
 * is at the same height.
 */
export const SAVE_LOCATION_HEADER_CLASS =
  "kozmos-corner-row flex items-start gap-4";
/**
 * The disc: the background, in the subtle border's ring (decision 295).
 * Saved, it is a prominent fill in the same ring: the theme fill and the
 * theme foreground, the same in both themes (decision 59).
 */
export const saveLocationDiscClass = (isSaved: boolean): string =>
  cn(
    "w-12 h-12 rounded-pill flex items-center justify-center shrink-0 shadow-raised ring-1 ring-border",
    isSaved
      ? "bg-theme-fill text-theme-fill-foreground"
      : "bg-background text-foreground",
  );
export const SAVE_LOCATION_DISC_ICON_CLASS = "w-6 h-6";
export const SAVE_LOCATION_TITLES_CLASS = "min-w-0 flex flex-col flex-1";
export const SAVE_LOCATION_TITLE_CLASS =
  "kozmos-corner-title font-semibold text-base text-foreground tracking-tight";
/** Muted, and on glass the foreground colour (decision 48). */
export const SAVE_LOCATION_DESCRIPTION_CLASS = "kozmos-muted-text text-sm";
/** The note's button: a ghost Button, muted, with the quiet hover (decision 292). */
export const SAVE_LOCATION_EDIT_CLASS =
  "kozmos-corner-end kozmos-quiet-hover shrink-0 text-muted-foreground";

/** The actions under the header, wrapping where they do not fit. */
export const SAVE_LOCATION_ACTIONS_CLASS =
  "flex flex-wrap items-center gap-3 w-full mt-2";
export const SAVE_LOCATION_ACTION_CLASS = "flex-1 font-medium";
export const SAVE_LOCATION_ACTION_ICON_CLASS = "w-4 h-4";

/** The words its controls say, in English: the part takes no other (React's). */
export const SAVE_LOCATION_EDIT_LABEL = "Edit location note";
export const SAVE_LOCATION_ROUTE_LABEL = "Guide Me";
export const saveLocationToggleLabel = (isSaved: boolean): string =>
  isSaved ? "Remove Location" : "Save Location";
