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
  "relative h-[140px] w-full overflow-hidden bg-muted";
export const POI_CARD_IMAGE_CLASS =
  "h-full w-full object-cover transition-transform duration-500 group-hover:scale-105";

/**
 * The card's padding, 16 on every side, with 12 between what it holds: a part
 * with another under it ends in that 12.
 */
export const POI_CARD_PADDING = "compact";
const followed = (isFollowed: boolean) => isFollowed && "pb-3";

/**
 * The header, with the description or the actions under it, or neither. 12
 * between the titles and the badges, for the Card header's own 6: a margin on
 * the badges loses to it.
 */
export const poiCardHeaderClass = (isFollowed: boolean): string =>
  cn("space-y-3", followed(isFollowed));

/** The title and subtitle's column, the title, and the subtitle. */
export const POI_CARD_TITLES_CLASS = "flex flex-col gap-0.5";
export const POI_CARD_TITLE_CLASS = "text-xl";
export const POI_CARD_SUBTITLE_CLASS = "text-sm text-muted-foreground";

/**
 * The badges' row under the titles. Each keeps its own height, on the row's
 * middle line: a Tag is 24 beside a Badge's 32.
 */
export const POI_CARD_BADGES_CLASS =
  "flex flex-wrap items-center gap-2 text-sm";

/** The description, the card's content. */
export const poiCardDescriptionClass = (isFollowed: boolean): string =>
  cn("text-sm leading-relaxed text-muted-foreground", followed(isFollowed));

/**
 * The selection button that holds the card's identity (image, titles,
 * badges and description) when the card can be chosen.
 */
export const POI_CARD_SELECT_CLASS =
  "group w-full text-start transition-shadow focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring";

/** The actions' row, the card's footer. */
export const POI_CARD_ACTIONS_CLASS =
  "kozmos-poi-card-actions flex flex-wrap gap-2";
