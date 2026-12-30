import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
  TravelEstimatePresentation,
} from "@kozmos-ds/product-contracts";
import { cn, poiLocationLabel } from "../utils";
import { travelEstimateBreakdownLabel } from "./travel-estimate";

/**
 * POIDetailPanel's recipe: its classes, the Button each action wears, what
 * each action says and the rules for what is drawn, for every framework that
 * draws one. React's `POIDetailPanel` and Vue's `KozmosPOIDetailPanel` draw
 * from it. Framework-free (`recipes.framework-free.test.ts`); it names the
 * contracts' types, which both frameworks depend on.
 */

/** What the recipe reads of an action's state: React's `POIActionState`. */
interface ActionState {
  loading?: boolean;
  loadingLabel?: string;
  pressed?: boolean;
  message?: string;
  messageTone?: "status" | "error";
}

/** How the panel is held: a card of its own, or in a sheet or side panel. */
type Presentation = "inline" | "sheet" | "panel";

/** The Button or IconButton an action wears. */
interface ActionLook {
  variant: "default" | "outline";
  emotion: "neutral" | "themed";
}

/** The panel, an `<article>`, before a caller's classes. */
export const POI_DETAIL_CLASS = "kozmos-reset kozmos-poi-detail";

export const POI_DETAIL_HEADER_CLASS = "kozmos-poi-header";
export const POI_DETAIL_IDENTITY_CLASS = "kozmos-poi-identity";
export const POI_DETAIL_LOGO_CLASS = "kozmos-reset kozmos-poi-logo";
export const POI_DETAIL_TITLE_CLASS = "kozmos-poi-title";
/**
 * The toggles and the close. On a card of its own they are in its corner
 * (decision 313); in a sheet the corner is the sheet's.
 */
export const poiDetailHeaderActionsClass = (
  presentation: Presentation,
): string =>
  cn(
    "kozmos-poi-header-actions",
    presentation !== "sheet" && "kozmos-corner-end",
  );
/** A header control's icon. */
export const POI_DETAIL_HEADER_ICON_SIZE = 20;

export const POI_DETAIL_LOCATION_CLASS = "kozmos-poi-location";
export const POI_DETAIL_AVAILABILITY_CLASS = "kozmos-poi-availability";
export const POI_DETAIL_INTRO_CLASS = "kozmos-poi-intro";

/** The strip of actions, which scrolls sideways, and what is under it. */
export const POI_DETAIL_ACTIONS_CLASS = "kozmos-poi-actions";
export const poiDetailActionClass = (primary = false): string =>
  cn("kozmos-poi-action", primary && "kozmos-poi-action-primary");
/** Go's arrow, whose place its spinner takes. */
export const POI_DETAIL_GO_ICON_SIZE = 24;
export const POI_DETAIL_HOST_ICON_CLASS = "h-6 w-6 text-current";
export const POI_DETAIL_ESTIMATE_CLASS = "kozmos-poi-estimate";
export const POI_DETAIL_BREAKDOWN_CLASS = "kozmos-poi-estimate-breakdown";
export const POI_DETAIL_MESSAGE_CLASS = "kozmos-poi-action-message";
export const POI_DETAIL_WAIT_CLASS = "kozmos-poi-action-wait";

/** Favourite or bookmark, filled once pressed; the close wears it unpressed. */
export const poiDetailToggleLook = (pressed = false): ActionLook =>
  pressed
    ? { variant: "default", emotion: "themed" }
    : { variant: "outline", emotion: "neutral" };
/** An action in the strip: Go is filled, every other one outlined. */
export const poiDetailActionLook = (primary = false): ActionLook =>
  primary
    ? { variant: "default", emotion: "themed" }
    : { variant: "outline", emotion: "neutral" };

/** The body: the sections, in one column that scrolls with the card. */
export const POI_DETAIL_BODY_CLASS = "kozmos-poi-body";
export const POI_DETAIL_RESTRICTIONS_CLASS =
  "kozmos-reset kozmos-poi-restrictions";
export const POI_DETAIL_SECTIONS_CLASS = "kozmos-poi-sections";
export const POI_DETAIL_SECTION_HEADING_CLASS = "kozmos-poi-section-heading";
/** A set of tags, each an item with its icon and its words. */
export const POI_DETAIL_CHIPS_CLASS = "kozmos-poi-chips";
export const POI_DETAIL_CHIP_CLASS = "kozmos-reset";
export const POI_DETAIL_TAG_ICON_CLASS = "h-4 w-4 text-current";
export const POI_DETAIL_TAG_ICON_SIZE = 16;
export const POI_DETAIL_HOURS_CLASS = "kozmos-reset kozmos-poi-hours";
export const POI_DETAIL_HOURS_ROWS_CLASS = "kozmos-poi-hours-rows";
export const POI_DETAIL_HOURS_NOTE_CLASS = "kozmos-poi-hours-note";
export const POI_DETAIL_DESCRIPTION_CLASS = "kozmos-poi-description";
export const POI_DETAIL_DESCRIPTION_MORE_CLASS = "kozmos-poi-description-more";

/** The summary: at most three facts, in a MetaStrip. */
export const POI_DETAIL_SUMMARY_LIMIT = 3;
export const POI_DETAIL_SUMMARY_CLASS = "kozmos-poi-summary";
export const POI_DETAIL_SUMMARY_ITEM_CLASS = "kozmos-poi-summary-item";
export const POI_DETAIL_SUMMARY_TEXT_CLASS = "kozmos-poi-summary-text";
export const POI_DETAIL_SUMMARY_VALUE_CLASS = "kozmos-poi-summary-value";
export const POI_DETAIL_SUMMARY_ICON_SIZE = 20;
export const POI_DETAIL_PRICE_CLASS = "kozmos-poi-price";
/** What a price level says: the fact's value, hidden beside its signs. */
export const POI_DETAIL_PRICE_VALUE_CLASS = "kozmos-meta-label-hidden";
/** A price level in signs: those it has, then those it has not, of four. */
export const poiDetailPriceSigns = (level: number): [string, string] => [
  "$".repeat(level),
  "$".repeat(4 - level),
];

/** An item's own picture, and the box a one-colour one masks. */
export const POI_DETAIL_ASSET_CLASS = "kozmos-poi-property-icon";
export const POI_DETAIL_ASSET_MASK_CLASS = "kozmos-poi-property-mask";
/** Only HTTPS or a path on the page's own host is drawn. */
export const poiDetailAssetIsSafe = (src: string): boolean =>
  !src.includes("\\") && (/^https:\/\//i.test(src) || /^\/(?!\/)/.test(src));
/** Escape the quoted CSS URL; never interpolate an unquoted URL as CSS. */
export const poiDetailAssetMask = (src: string): string =>
  `url(${JSON.stringify(src)})`;

/** The words the panel says unless the product gives its own. */
export const POI_DETAIL_ACTIONS_LABEL = "Place actions";
export const POI_DETAIL_CLOSE_LABEL = "Close details";
export const POI_DETAIL_MEDIA_PREVIOUS_LABEL = "Previous image";
export const POI_DETAIL_MEDIA_NEXT_LABEL = "Next image";
export const POI_DETAIL_MEDIA_UNAVAILABLE_LABEL = "Image unavailable";
export const POI_DETAIL_RESTRICTIONS_HEADING = "Access restrictions";
export const POI_DETAIL_SERVICES_HEADING = "Service options";
export const POI_DETAIL_READ_MORE_LABEL = "Read more";
export const POI_DETAIL_READ_LESS_LABEL = "Read less";
export const POI_DETAIL_TAGS_LABEL = "Tags";
export const poiDetailMediaLabel = (name: string): string => `${name} photos`;
export const poiDetailMediaPositionLabel = (
  current: number,
  total: number,
): string => `Image ${current} of ${total}`;

/** Drawn in the header, where it toggles, not in the strip. */
export const isPOIDetailToggle = (
  action: POIAction,
): action is "favourite" | "bookmark" =>
  action === "favourite" || action === "bookmark";

/**
 * What a loading action is waiting for, while it waits (decision 248).
 * Blank words, empty or white space, are none, as on SwiftUI and Compose.
 */
export const poiDetailWait = (
  state: ActionState | undefined,
): string | undefined =>
  (state?.loading && state.loadingLabel?.trim() && state.loadingLabel) ||
  undefined;

/** An action's name while it waits: its label, then what it waits for. */
export const poiDetailWaitingName = (
  label: string,
  wait: string | undefined,
): string | undefined => (wait ? `${label} ${wait}` : undefined);

/**
 * An action's message, for the live region it is said in: an error in its
 * alert, any other in its status.
 */
export function poiDetailMessages(state: ActionState | undefined): {
  status: string | undefined;
  alert: string | undefined;
} {
  const message = state?.message || undefined;
  const error = state?.messageTone === "error";
  return {
    status: error ? undefined : message,
    alert: error ? message : undefined,
  };
}

/**
 * What Navigate's estimate includes (GAP-047): drawn under the strip and
 * said with the button's estimate, so only when Navigate carries it.
 */
export const poiDetailBreakdown = (
  actions: readonly POIAction[],
  estimate: TravelEstimatePresentation | undefined,
): string | undefined =>
  actions.includes("navigate")
    ? travelEstimateBreakdownLabel(estimate)
    : undefined;

/**
 * An action's second line and its accessible name. Only Navigate has a
 * line, its estimate. While it waits, the product's words take the
 * estimate's line and its place in the name (decision 248); any other
 * action's wait is in its name alone.
 */
export function poiDetailActionWords({
  action,
  label,
  wait,
  estimate,
  breakdownLabel,
}: {
  action: POIAction;
  label: string;
  wait: string | undefined;
  estimate: TravelEstimatePresentation | undefined;
  breakdownLabel: string | undefined;
}): { second: string | undefined; name: string | undefined } {
  const travel = action === "navigate" ? estimate : undefined;
  return {
    second:
      (action === "navigate" && wait) ||
      (travel &&
        [travel.durationLabel, travel.distanceLabel]
          .filter(Boolean)
          .join(" · ")) ||
      undefined,
    name:
      poiDetailWaitingName(label, wait) ??
      (travel &&
        [label, travel.durationLabel, travel.distanceLabel, breakdownLabel]
          .filter(Boolean)
          .join(" ")),
  };
}

/** The words a restricted place says, when it is restricted and has any. */
export const poiDetailRestriction = (
  poi: Pick<POIPresentation, "accessRestrictions" | "accessRestrictionsLabel">,
): string | undefined =>
  (poi.accessRestrictions !== undefined &&
    poi.accessRestrictions !== "none" &&
    poi.accessRestrictionsLabel) ||
  undefined;

/** Whether the place gives the body anything to draw. */
export const poiDetailHasBody = (
  poi: POIPresentation,
  details: POIDetailsPresentation | undefined,
): boolean =>
  Boolean(
    poiDetailRestriction(poi) ||
    poi.media.length > 0 ||
    poi.services?.length ||
    details?.groups?.some((group) => group.items.length > 0) ||
    details?.openingHours ||
    details?.description?.preview ||
    details?.tags?.length,
  );

/** Whether a description has more to read than its preview. */
export const poiDetailHasMore = (
  description: POIDetailsPresentation["description"],
): boolean =>
  Boolean(description?.full && description.full !== description.preview);

/** The headings under the place's name: one level below it. */
export const poiDetailSectionTag = (titleLevel: 2 | 3): "h3" | "h4" =>
  titleLevel === 2 ? "h3" : "h4";

/** Where the place is: its floor and its building. */
export const poiDetailLocation = (
  poi: Pick<POIPresentation, "floorLabel" | "buildingLabel">,
) => poiLocationLabel(poi);

/**
 * Reveal the focused control and its ring within the strip only.
 * scrollIntoView would also move the panel's and the page's own scroll.
 */
export function revealInPOIActions(event: {
  target: EventTarget | null;
  currentTarget: EventTarget | null;
}) {
  if (event.target === event.currentTarget) return;
  const strip = event.currentTarget as HTMLElement;
  const target = (event.target as Element).getBoundingClientRect();
  const viewport = strip.getBoundingClientRect();
  const delta =
    target.left < viewport.left
      ? target.left - viewport.left - 4
      : target.right > viewport.right
        ? target.right - viewport.right + 4
        : 0;
  if (delta) strip.scrollBy({ left: delta, behavior: "auto" });
}
