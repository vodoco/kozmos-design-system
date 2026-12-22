/**
 * POICard's recipe: a place's quick card over the map or in a result list,
 * for every framework that draws one. React's `POICard` and Vue's
 * `KozmosPOICard` draw it from these classes, each on a Card under a touch
 * DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";

/** The card's own classes, before a caller's. */
export const POI_CARD_CLASS = "flex flex-col overflow-hidden";

/** The hero image's frame, and the image in it. */
export const POI_CARD_IMAGE_FRAME_CLASS =
  "relative h-48 w-full overflow-hidden bg-muted";
export const POI_CARD_IMAGE_CLASS =
  "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105";

/** The header: its top padding grows under a hero image. */
export const poiCardHeaderClass = (hasImage: boolean): string =>
  cn("pb-2", hasImage ? "pt-5" : "");

/** The title and subtitle's column, the title, and the subtitle. */
export const POI_CARD_TITLES_CLASS = "flex flex-col gap-1.5";
export const POI_CARD_TITLE_CLASS = "text-xl tracking-tight";
export const POI_CARD_SUBTITLE_CLASS =
  "text-sm font-medium text-muted-foreground";

/** The badges' row under the titles. */
export const POI_CARD_BADGES_CLASS = "mt-3 flex flex-wrap gap-2 text-sm";

/** The description, the card's content. */
export const POI_CARD_DESCRIPTION_CLASS =
  "py-2 text-sm leading-relaxed text-muted-foreground";

/**
 * The selection button that holds the card's identity (image, titles,
 * badges and description) when the card can be chosen.
 */
export const POI_CARD_SELECT_CLASS =
  "group w-full text-left transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/** The actions' row, the card's footer. */
export const POI_CARD_ACTIONS_CLASS = "flex flex-wrap gap-3 pb-5 pt-4";
