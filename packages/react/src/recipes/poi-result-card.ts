import {
  travelTimeTone,
  type POIAttributeKind,
  type POIAvailability,
  type POIPresentation,
  type POIResultPresentation,
  type TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import { poiLocationLabel } from "../utils";

/**
 * POIResultCard's recipe: the classes, ids and rules its result draws from,
 * for every framework that draws one. React's `POIResultCard` and Vue's
 * `KozmosPOIResultCard` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`); it names the contracts' types, which
 * both frameworks depend on.
 */

/**
 * The DOM id of a place's result card: React's `getPOIResultDomId`, which
 * names it in React's API.
 */
export function poiResultDomId(poiId: string, idPrefix?: string) {
  const id = `poi-result-${encodeURIComponent(poiId)}`;
  return idPrefix ? `${idPrefix}-${id}` : id;
}

/**
 * The bands' words, and the only English the card holds for them. The colour
 * each is drawn in is the contract's rule, `travelTimeTone`: Nearby in the
 * success colour, the others in the card's text colour.
 */
export const POI_RESULT_TRAVEL_TIME_BAND_LABELS: Record<
  TravelTimeBand,
  string
> = {
  nearby: "Nearby",
  oneToTwoMinutes: "1–2 min",
  twoToFiveMinutes: "2–5 min",
  fiveToTenMinutes: "5–10 min",
  moreThanTenMinutes: "More than 10 min",
};

/**
 * Availability is drawn in three tones, not two.
 *
 * "Closing soon" is a reason to hurry or choose something else, so it cannot
 * look like "open"; and it is not "closed" either, because the place is still
 * open. The warning tone is the one a visitor already reads as "act on this".
 * Where the boundary sits - thirty minutes, an hour - is the product's call;
 * this only draws what it is told.
 */
export const POI_RESULT_AVAILABILITY_TONE: Record<POIAvailability, string> = {
  open: "text-success-text",
  openingSoon: "text-warning-text",
  closingSoon: "text-warning-text",
  closed: "text-muted-foreground",
  unknown: "text-muted-foreground",
};

/**
 * A restriction is the one attribute drawn apart.
 *
 * "Staff only" is not a feature like "Vegan" or "Step-free": it is the reason
 * a visitor cannot go, and a row of identical grey chips would bury it among
 * the things they can have. The rest read as one set because to a visitor they
 * are one - what this place offers.
 */
export const POI_RESULT_ATTRIBUTE_TONE: Record<POIAttributeKind, string> = {
  service: "border-border bg-muted text-muted-foreground",
  dietary: "border-border bg-muted text-muted-foreground",
  accessibility: "border-border bg-muted text-muted-foreground",
  restriction: "border-warning/50 bg-warning/10 text-warning-text",
};

/** What the card's one tab shows: Featured, the number, or a badge. */
export interface POIResultTab {
  kind: "featured" | "number" | "badge";
  label: string;
}

/**
 * The result's number and its tab. One tab: SDK combines the host's number
 * with Featured or a badge. Legacy keeps its original Featured > number >
 * badge precedence.
 */
export function poiResultTab({
  result,
  numbered,
  sdk,
  featuredLabel,
}: {
  result: Pick<POIResultPresentation, "featured" | "badge" | "resultIndex">;
  numbered: boolean;
  sdk: boolean;
  featuredLabel: string;
}): { number: string | undefined; tab: POIResultTab | null } {
  const number =
    numbered && (sdk || !result.featured)
      ? String(result.resultIndex)
      : undefined;
  const tab: POIResultTab | null = result.featured
    ? { kind: "featured", label: featuredLabel }
    : sdk && result.badge
      ? { kind: "badge", label: result.badge.label }
      : number !== undefined
        ? { kind: "number", label: number }
        : result.badge
          ? { kind: "badge", label: result.badge.label }
          : null;
  return { number, tab };
}

/** The band's words, the product's for that band or the card's English. */
export function poiResultBandLabel(
  band: TravelTimeBand | undefined,
  labels: Partial<Record<TravelTimeBand, string>> | undefined,
) {
  return band && (labels?.[band] ?? POI_RESULT_TRAVEL_TIME_BAND_LABELS[band]);
}

/**
 * The ids the select button is described by: the unavailable note, and the
 * staff-language disclosure, each only when it is drawn.
 */
export function poiResultDescribedBy({
  available,
  unavailableReason,
  languageNotListed,
  unavailableId,
  languageNotListedId,
}: {
  available: boolean;
  unavailableReason: string | undefined;
  languageNotListed: boolean | undefined;
  unavailableId: string;
  languageNotListedId: string;
}) {
  return (
    [
      !available && unavailableReason ? unavailableId : undefined,
      languageNotListed === true ? languageNotListedId : undefined,
    ]
      .filter(Boolean)
      .join(" ") || undefined
  );
}

/**
 * A unit is narrower than a floor and a visitor is told both, so it leads
 * the line: "Unit 214 · Level 2 · Terminal 2" (GAP-022).
 */
export function poiResultLocationLabel(
  poi: Pick<POIPresentation, "floorLabel" | "buildingLabel">,
  result: Pick<POIResultPresentation, "unitLabel">,
) {
  return [result.unitLabel, poiLocationLabel(poi)].filter(Boolean).join(" · ");
}

/**
 * The access restriction arrives as its own labelled field rather than in
 * services, so it is folded in here and marked as what it is.
 */
export function poiResultAttributes(
  poi: Pick<
    POIPresentation,
    "id" | "accessRestrictions" | "accessRestrictionsLabel" | "services"
  >,
) {
  return [
    ...(poi.accessRestrictions === "present" && poi.accessRestrictionsLabel
      ? [
          {
            id: `${poi.id}-restriction`,
            label: poi.accessRestrictionsLabel,
            kind: "restriction" as const,
          },
        ]
      : []),
    ...(poi.services ?? []),
  ];
}

/** Whether the time is drawn in the success colour: Nearby's, with its words. */
export function poiResultTimeSucceeds(
  band: TravelTimeBand | undefined,
  bandLabel: string | undefined,
) {
  return !!(band && bandLabel && travelTimeTone(band) === "success");
}

/** The card, before a caller's class: its edge, its selection and its fill. */
export function poiResultCardClasses({
  appearance,
  sdk,
  selected,
  featuredTab,
}: {
  appearance: "card" | "row";
  sdk: boolean;
  selected: boolean;
  featuredTab: boolean;
}) {
  return [
    "kozmos-poi-result-card relative bg-card text-card-foreground",
    appearance === "card" && "rounded-control border",
    // Selected, the legacy card's edge is 2 in the theme's colour, as
    // SwiftUI's and Compose's: its border and 1 more inside it, so nothing
    // moves. A featured one keeps its own edge, below, with a ring round it.
    !sdk &&
      appearance === "card" &&
      selected &&
      (featuredTab
        ? "ring-2 ring-primary/20"
        : "ring-1 ring-inset ring-primary"),
    // Only Featured recolours the card's edge, in its tab's amber (an
    // owned rule), selected or not. SDK uses the neutral selection
    // surface. A number keeps the grey edge, so it never reads as the selected
    // card, and a badge is quiet: it must not read as featured
    // (GAP-054).
    appearance === "card" &&
      (featuredTab
        ? "kozmos-poi-result-card-featured"
        : selected && !sdk
          ? "border-primary"
          : "border-border"),
    // A row states its selection with a fill, since it has no border of
    // its own to thicken.
    !sdk && appearance === "row" && selected && "bg-primary/5",
  ];
}

/** The corner tab, which owned CSS paints by its `data-tab`. */
export const POI_RESULT_TAB_CLASS =
  "kozmos-poi-result-tab pointer-events-none absolute start-0 top-0 inline-flex h-4 items-center gap-1 whitespace-nowrap pe-1.5 ps-[5px] pt-px text-[11px] font-normal leading-[14px]";
/** Featured's star in the tab. */
export const POI_RESULT_STAR_CLASS = "h-2.5 w-2.5 fill-current";
/** The select button, the whole result's press. */
export const POI_RESULT_SELECT_CLASS = "kozmos-reset kozmos-poi-result-select";

/**
 * The result's grid: its words, and its logo and time at the end. The SDK's
 * press is 80 tall at least, its tab included (decision 359): what it holds
 * keeps to its four corners, the name at the top start, the logo at the top
 * end, the other lines and the time at the foot. Each column pads itself, so
 * the tab is flush in its corner and the logo takes no notice of it. With no
 * logo and no time, `hasEnd` false, the words have the whole width.
 */
export function poiResultGridClasses({
  sdk,
  appearance,
  hasTab,
  hasEnd,
}: {
  sdk: boolean;
  appearance: "card" | "row";
  hasTab: boolean;
  hasEnd: boolean;
}) {
  if (sdk)
    return [
      "grid min-h-20 w-full",
      // As wide as the logo or the time, up to half: enlarged, a long time
      // wraps and leaves the name its room.
      hasEnd
        ? "grid-cols-[minmax(0,1fr)_fit-content(50%)] gap-3"
        : "grid-cols-1",
    ];
  return [
    "grid min-h-20 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3",
    appearance === "card" && hasTab && "pt-6",
  ];
}

/** The SDK's first column: the tab, and the words under it. */
export const POI_RESULT_START_CLASS = "flex min-w-0 flex-col";

/**
 * The words. The SDK's name is 4 under its tab, or 12 from the top, and the
 * lines after it end 12 from the foot.
 */
export function poiResultWordsClasses({
  sdk,
  hasTab,
  hasEnd,
}: {
  sdk: boolean;
  hasTab: boolean;
  hasEnd: boolean;
}) {
  if (!sdk) return ["min-w-0"];
  return [
    "flex min-w-0 grow flex-col pb-3 ps-4",
    hasTab ? "pt-1" : "pt-3",
    !hasEnd && "pe-4",
  ];
}

/** The SDK's name, and what is said before it: the room left is under it. */
export const POI_RESULT_HEADING_CLASS = "mb-auto block min-w-0";
/** The number (and tab) said before the name, which the tab only draws. */
export const POI_RESULT_NUMBER_NAME_CLASS = "kozmos-poi-result-number-name";
/** A legacy row's number and name, side by side. */
export const POI_RESULT_INLINE_NUMBER_ROW_CLASS =
  "flex min-w-0 items-center gap-2";
/** A legacy row's number, painted as the tab is, before its name. */
export const POI_RESULT_INLINE_TAB_CLASS =
  "kozmos-poi-result-tab inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-control px-1.5 text-xs font-semibold";

/** The place's name: wrapping in the SDK's design, one line in legacy. */
export function poiResultNameClasses(sdk: boolean) {
  return [
    "kozmos-poi-result-name block min-w-0 text-lg font-normal leading-tight text-foreground",
    !sdk && "truncate",
  ];
}

export const POI_RESULT_CATEGORY_CLASS =
  "mt-0.5 block truncate text-sm text-muted-foreground";
export const POI_RESULT_LOCATION_CLASS =
  "mt-0.5 flex min-w-0 items-center gap-1.5 text-sm text-muted-foreground";
/** The dot before a result's floor when it is the one the map shows. */
export const POI_RESULT_CURRENT_FLOOR_DOT_CLASS =
  "kozmos-poi-result-dot h-1.5 w-1.5 shrink-0 rounded-pill bg-primary";
export const POI_RESULT_TRUNCATE_CLASS = "truncate";
export const POI_RESULT_SUMMARY_CLASS =
  "kozmos-poi-result-summary mt-1 line-clamp-2 text-sm text-muted-foreground";
export const POI_RESULT_ATTRIBUTES_CLASS =
  "m-0 mt-1.5 flex list-none flex-wrap gap-1 p-0";

/** One attribute's chip, in its kind's tone. */
export function poiResultAttributeClasses(kind: POIAttributeKind | undefined) {
  return [
    "inline-flex max-w-full items-center gap-1 rounded-pill border px-2 py-0.5 text-xs font-medium",
    POI_RESULT_ATTRIBUTE_TONE[kind ?? "service"],
  ];
}

export const POI_RESULT_ATTRIBUTE_ICON_CLASS = "h-3 w-3 shrink-0";

/** The opening hours' words, in their availability's tone. */
export function poiResultAvailabilityClasses(
  availability: POIAvailability | undefined,
) {
  return [
    "mt-1 block text-xs font-semibold",
    availability
      ? POI_RESULT_AVAILABILITY_TONE[availability]
      : "text-muted-foreground",
  ];
}

/** The live status's line, under the place's (decision 241). */
export const POI_RESULT_LIVE_STATUS_CLASS = "mt-1 block text-xs font-semibold";
/**
 * The logo and the time. The SDK's logo is 16 from the top and from the end,
 * whatever the tab, and its time 12 from the foot, 8 under the logo at least.
 */
export function poiResultTrailingClasses(sdk: boolean) {
  return ["flex shrink-0 flex-col items-end gap-2", sdk && "pb-3 pe-4 pt-4"];
}
export const POI_RESULT_LOGO_CLASS =
  "h-12 w-12 rounded-control border border-border object-contain";

/**
 * The walk's words. The word says Nearby, so the tone is never the only
 * signal; the colour is an owned rule, so it holds where the utilities do
 * not.
 */
export function poiResultTimeClasses(sdk: boolean, succeeds: boolean) {
  return [
    "text-sm",
    sdk ? "mt-auto text-end [overflow-wrap:anywhere]" : "whitespace-nowrap",
    succeeds ? "kozmos-travel-time-success" : "text-foreground",
  ];
}

/**
 * What the time includes: secondary text, as the location line is, kept
 * narrow so the name keeps the row: longer words wrap, at the end.
 */
export const POI_RESULT_BREAKDOWN_CLASS =
  "kozmos-poi-result-breakdown -mt-1.5 block max-w-32 text-end text-xs text-muted-foreground [overflow-wrap:anywhere]";
export const POI_RESULT_LANGUAGE_NOT_LISTED_CLASS =
  "m-0 px-4 pb-3 text-sm text-muted-foreground";
/** The action row's box, which owns its opening move. */
export const POI_RESULT_ACTIONS_CLASS = "kozmos-poi-result-actions";
export const POI_RESULT_ACTIONS_ROW_CLASS =
  "flex min-w-0 flex-wrap items-center gap-2 border-t border-border px-4 py-3";
/**
 * Each action's Button. The row owns available space; Core still owns the
 * action's appearance and interaction. Translations grow vertically.
 */
export const POI_RESULT_ACTION_CLASS =
  "h-auto min-h-11 min-w-11 max-w-full whitespace-normal";
export const POI_RESULT_ACTION_ICON_CLASS = "h-5 w-5 shrink-0";
export const POI_RESULT_ACTION_LABEL_CLASS = "min-w-0 [overflow-wrap:anywhere]";
export const POI_RESULT_UNAVAILABLE_CLASS =
  "m-0 border-t border-border px-4 py-2 text-xs text-muted-foreground";
