import { surfaceClass, type SurfaceVariant } from "./surface";

/**
 * ArrivalPanel's recipe: its classes, for every framework that draws one.
 * React's `ArrivalPanel` and Vue's `KozmosArrivalPanel` draw from it. The
 * destination's picture is `destination-image.ts`. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The panel, before a caller's classes: in the sheet that hosts it, or a card of its own. */
export const arrivalPanelClass = (
  presentation: "hosted" | "standalone",
  surface: SurfaceVariant,
): string =>
  `kozmos-arrival-panel flex w-full min-w-0 flex-col gap-4 text-foreground ${presentation === "standalone" ? `${surfaceClass(surface)} rounded-panel p-4 shadow-overlay` : "kozmos-reset"}`;
export const ARRIVAL_TITLE_CLASS = "m-0 break-words text-xl font-semibold";
/** The place: its picture, then its name over where it is. */
export const ARRIVAL_PLACE_CLASS = "flex min-w-0 items-center gap-3";
export const ARRIVAL_PLACE_WORDS_CLASS = "min-w-0 flex-1";
export const ARRIVAL_LOCATION_CLASS =
  "kozmos-muted-text m-0 break-words text-sm";
export const ARRIVAL_MESSAGE_CLASS = "m-0 break-words text-base";
/** The place's name, and what the journey took. */
export const ARRIVAL_VALUE_CLASS = `${ARRIVAL_MESSAGE_CLASS} font-semibold`;
export const ARRIVAL_METRICS_CLASS = "m-0 flex flex-wrap gap-4";
export const ARRIVAL_METRIC_CLASS = "min-w-0";
export const ARRIVAL_METRIC_LABEL_CLASS = "kozmos-muted-text text-sm";
/** Done grows to its words' lines rather than overflow, and keeps its 44. */
export const ARRIVAL_DONE_CLASS =
  "h-auto min-h-11 w-full whitespace-normal [overflow-wrap:anywhere]";
