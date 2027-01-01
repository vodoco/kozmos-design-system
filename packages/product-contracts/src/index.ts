/**
 * Platform-neutral, already-localized presentation models.
 *
 * API and map-SDK objects must be adapted into these contracts outside UI
 * components. Human-readable labels are included alongside machine values so
 * each platform renders the same meaning without embedding English formatters.
 */

/** A side qualifier is secondary, never a second turn. */
export type InstructionPartRole = "secondary";

/** Ordered, already-localized words. Include the required spaces/punctuation in text. */
export interface InstructionPart {
  text: string;
  role?: InstructionPartRole;
  /** BCP 47 speech language for these words; absent inherits the surrounding language. */
  lang?: string;
}

/** Legacy strings remain valid. Parts concatenate verbatim, without added separators. */
export type Instruction = string | readonly InstructionPart[];

/**
 * Whether a place is open, and how close that is to changing.
 *
 * `openingSoon` and `closingSoon` are their own states rather than a flag on
 * open or closed, because a visitor reads them differently: "closing soon" is
 * a reason to hurry or pick something else, and drawing it as plain "open" is
 * the difference between arriving and arriving too late. Where the boundary
 * sits - thirty minutes, an hour - is the product's, not this contract's.
 */
export type POIAvailability =
  | "open"
  | "openingSoon"
  | "closingSoon"
  | "closed"
  | "unknown";

/**
 * Whether a place can take a visitor now, as a live feed reports it: a room's
 * occupancy, a desk's booking (decision 241, GAP-348).
 *
 * Kept apart from `POIAvailability`, which is opening hours: a meeting room
 * can be open and busy, and the two are read differently. `unknown` is a feed
 * that has no answer for this place, not a place with no feed: a place with
 * no feed has no live status at all.
 */
export type LiveStatusState = "available" | "busy" | "unknown";

/**
 * A place's live status, as a result card and RouteSummary's destination
 * draw it (decision 241, GAP-348): its state, its words, and when it is out
 * of date, the time it was last true. The details card does not read it; a
 * product shows it there as a `details.summary` fact in its tone.
 *
 * Drawn in words with its emotion: Available in success, Busy in danger,
 * Status unknown in warning, and out of date in neutral grey with its time,
 * "Busy · As of 09:36". `liveStatusTone` says which. The words are always
 * drawn, so the colour is never the only signal.
 *
 * Once a status has expired the product clears it, on the result and on its
 * place alike: a result card draws the result's status or, without one, its
 * place's, so a place's status left in place is still drawn. Kozmos never
 * decides when a status is too old to show. SwiftUI and Compose have the
 * same shape, `KozmosLiveStatusPresentation`.
 */
export interface LiveStatusPresentation {
  state: LiveStatusState;
  /**
   * Already localized, as every contract string is: "Available", "Busy",
   * "Status unknown". What is drawn and said. Empty, nothing is drawn.
   */
  label: string;
  /**
   * Set only when the status is out of date, already localized with its
   * time: "As of 09:36". The status is then drawn in neutral grey, this after
   * its label, "Busy · As of 09:36", and said with it. Absent or empty, the
   * status is current and drawn in its state's tone.
   */
  staleLabel?: string;
}

/**
 * The tone a live status is drawn in, one of the tones `POIDetailSummary`
 * already takes: Available's is success, Busy's danger, Status unknown's
 * warning, and an out-of-date status's neutral, whatever its state.
 */
export type LiveStatusTone = "success" | "danger" | "warning" | "neutral";

/**
 * The tone a live status is drawn in (decision 241): neutral when it is out of
 * date, else its state's, success for available, danger for busy and warning
 * for unknown. The same colours everywhere (the owner's decision of 1 Dec).
 *
 * A product that shows the status in POIDetailPanel passes this as the
 * `details.summary` fact's `tone`. SwiftUI and Compose have the same rule as
 * `KozmosLiveStatusPresentation.tone`.
 */
export function liveStatusTone(
  status: Pick<LiveStatusPresentation, "state" | "staleLabel">,
): LiveStatusTone {
  if (status.staleLabel) return "neutral";
  return status.state === "available"
    ? "success"
    : status.state === "busy"
      ? "danger"
      : "warning";
}

export type POIAccessRestrictions = "none" | "present" | "unknown";

export type POIAction =
  | "navigate"
  | "favourite"
  | "bookmark"
  | "share"
  | "order";

/**
 * What a RESULT may offer, which is everything a POI offers plus opening its
 * own details.
 *
 * Kept apart from POIAction rather than folded into it. A detail panel cannot
 * offer itself, and POIDetailPanel maps POIAction exhaustively — widening the
 * shared union made it carry a case that can never reach it, which the
 * compiler was right to object to.
 */
export type POIResultAction = POIAction | "details";

export interface POIMediaPresentation {
  id: string;
  src: string;
  alt: string;
}

/**
 * What sort of attribute a chip is.
 *
 * Change #4 asks a result to show access restrictions, dietary, accessibility
 * and services. Those are four meanings and one shape - a short localized
 * label with an optional icon - so they share this list rather than gaining
 * three more of their own. The kind is what lets a card order them, tone them,
 * or show only some.
 *
 * Optional, because every existing caller predates it and a service with no
 * kind is still a service.
 */
export type POIAttributeKind =
  | "service"
  | "dietary"
  | "accessibility"
  | "restriction";

export interface POIServicePresentation {
  id: string;
  label: string;
  iconName?: string;
  /** Optional decorative asset; label remains visible. Web accepts HTTPS or root-relative URLs. */
  iconUrl?: string;
  /** Use the asset alpha as a current-color mask (monochrome assets only). */
  iconMonochrome?: boolean;
  /** Defaults to a plain service when absent. */
  kind?: POIAttributeKind;
}

export interface POIPresentation {
  id: string;
  name: string;
  categoryId?: string;
  categoryLabel?: string;
  /**
   * Optional: a venue need not have levels.
   *
   * Story 15's edge case is a single-storey venue, where every result sitting
   * on "Ground Floor" is noise rather than information. A product with levels
   * supplies these exactly as before; one without omits them, and the card
   * draws what is left rather than a floor nobody has.
   */
  floorId?: string;
  floorLabel?: string;
  buildingId?: string;
  buildingLabel?: string;
  logo?: {
    src: string;
    alt: string;
  };
  media: readonly POIMediaPresentation[];
  availability?: POIAvailability;
  availabilityLabel?: string;
  /**
   * The place's live status, apart from its opening hours (decision 241):
   * one value that serves the place everywhere. A result card draws it when
   * its result carries none. POIDetailPanel does not read it: its
   * `details.summary` fact with `liveStatusTone`'s tone draws it there.
   */
  liveStatus?: LiveStatusPresentation;
  description?: string;
  accessRestrictions?: POIAccessRestrictions;
  accessRestrictionsLabel?: string;
  services?: readonly POIServicePresentation[];
  actions: readonly POIAction[];
}

/** Optional, already-localized detail content. Keep category-specific API fields
 * in the product adapter, not in the shared POI identity or React props. */
export interface POIDetailAttributeGroup {
  id: string;
  heading: string;
  /** Optional iconName follows the existing service presentation contract.
   * Text remains authoritative when a platform cannot resolve an icon. */
  items: readonly POIServicePresentation[];
}

/** Kind describes meaning without coupling the contract to a platform icon. */
export interface POIDetailSummary {
  id: string;
  kind: "rating" | "price" | "accessibility" | "dietary" | "crowd" | "property";
  label: string;
  value: string;
  detail?: string;
  iconUrl?: string;
  iconMonochrome?: boolean;
  tone?: "neutral" | "success" | "warning" | "danger" | "brand";
  /** Optional visual scale. The localized value remains the accessible text. */
  priceLevel?: 1 | 2 | 3 | 4;
}

export interface POIOpeningHoursPresentation {
  label: string;
  summary: string;
  rows: readonly { id: string; day: string; hours: string }[];
  note?: string;
}

export type POISupplementaryAction = "book" | "call";

export interface POIDetailsPresentation {
  travelEstimate?: TravelEstimatePresentation;
  /** Highest-priority first. POI detail panels display at most the first three. */
  summary?: readonly POIDetailSummary[];
  groups?: readonly POIDetailAttributeGroup[];
  openingHours?: POIOpeningHoursPresentation;
  /** Plain text only. Products must adapt/sanitize rich API content separately. */
  description?: { preview: string; full?: string };
  tags?: readonly POIServicePresentation[];
  supplementaryActions?: readonly {
    action: POISupplementaryAction;
    label: string;
  }[];
  /**
   * The product's own actions, with their own words and icons, drawn after
   * the supplementary actions in the same strip (GAP-130): "Get live
   * directions in Pointr Express" hands the visitor to the product's app.
   * A press reaches the panel's `onHostAction` with the action's `id`.
   */
  hostActions?: readonly POIHostActionPresentation[];
}

export interface TravelEstimatePresentation {
  durationSeconds: number;
  /** The exact time, already localized: "3 min". The details card shows it. */
  durationLabel: string;
  distanceMetres?: number;
  distanceLabel?: string;
  mode?: string;
  modeLabel?: string;
  /**
   * Set when a result list shows this walk as a band rather than the exact
   * minutes (decision 50): `travelTimeBand(durationSeconds)` gives it.
   *
   * POIResultCard then draws the band's words, and Nearby in the success
   * colour. POIDetailPanel ignores it and keeps `durationLabel`, the exact
   * minutes, so one estimate serves the list and the details card alike.
   * Absent, a result shows `durationLabel`, as before.
   */
  band?: TravelTimeBand;
  /**
   * What the time includes besides the walk itself, in the order to say it
   * (GAP-047): "Includes security (about 8 min)" on an after-security board,
   * where a walk crosses the security queue.
   *
   * POIResultCard draws each part's `label` under the travel time, and
   * POIDetailPanel under its action strip when Navigate carries the
   * estimate: one line, the labels joined by " · ", in the card's secondary
   * text. Each card says it with the time, after it. The product chooses
   * which parts to list and words each one; a part with an empty label is
   * not drawn. Absent or empty, nothing is drawn, as before. SwiftUI's and
   * Compose's estimates name that line `breakdownLabel`.
   */
  breakdown?: readonly TravelEstimatePartPresentation[];
}

/**
 * What one part of a travel time is (GAP-047). `other` is a part Kozmos has
 * no name for, a shuttle or a check-in queue: its label says what it is.
 */
export type TravelEstimatePartKind =
  | "walking"
  | "securityQueue"
  | "liftWait"
  | "other";

/**
 * One part of a travel time: the walk, a security queue, a lift wait.
 * SwiftUI and Compose have the same shape,
 * `KozmosTravelEstimatePartPresentation`.
 */
export interface TravelEstimatePartPresentation {
  kind: TravelEstimatePartKind;
  /** How long this part takes, in seconds, as the estimate's own time. */
  durationSeconds: number;
  /**
   * Already localized, with the time in it: "Includes security (about
   * 8 min)". What the card draws and a screen reader says.
   */
  label: string;
}

/**
 * A walk as a result list shows it (decision 50): a band, not the exact
 * minutes. Nearby is under a minute; then 1–2, 2–5 and 5–10 minutes, and
 * more than 10.
 *
 * The product passes the walking time it already has and Kozmos's rule,
 * `travelTimeBand`, turns it into one of these, so every product draws the
 * edges in the same place. The words are the card's, and translatable.
 */
export type TravelTimeBand =
  | "nearby"
  | "oneToTwoMinutes"
  | "twoToFiveMinutes"
  | "fiveToTenMinutes"
  | "moreThanTenMinutes";

/**
 * The colour a band is drawn in: Nearby in the success colour, the others
 * in the card's normal text colour. `travelTimeTone` says which.
 */
export type TravelTimeTone = "success" | "neutral";

/**
 * The band a walk falls in, from its length in seconds: Kozmos's rule
 * (decision 50).
 *
 * Nearby is under a minute. Every band after it keeps its upper edge, so a
 * place exactly 2, 5 or 10 minutes away reads "1–2 min", "2–5 min" or
 * "5–10 min", and one a second further reads the next band. Past the first
 * minute that is the walk rounded up to whole minutes: 1 or 2, 3 to 5, 6 to
 * 10, then 11 and more. No walk falls in two bands; a length below zero, or
 * one that is not a finite number, falls in none, and a card given no band
 * shows the exact minutes.
 *
 * SwiftUI has the same rule as `KozmosTravelTimeBand(durationSeconds:)` and
 * Compose as `KozmosTravelTimeBand.forDuration`. The three are tested against
 * one table of cases, `tests/travel-time-bands.txt` in this package.
 */
export function travelTimeBand(
  durationSeconds: number,
): TravelTimeBand | undefined {
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0)
    return undefined;
  if (durationSeconds < 60) return "nearby";
  if (durationSeconds <= 120) return "oneToTwoMinutes";
  if (durationSeconds <= 300) return "twoToFiveMinutes";
  if (durationSeconds <= 600) return "fiveToTenMinutes";
  return "moreThanTenMinutes";
}

/** The tone a band is drawn in: Nearby's is success, every other neutral. */
export function travelTimeTone(band: TravelTimeBand): TravelTimeTone {
  return band === "nearby" ? "success" : "neutral";
}

/**
 * A short, already-localized tab above a result: "Alternative", "Similar",
 * "Step-free", in German "Barrierefrei". One or two words, never a phrase: it
 * is a label in a card's corner, and a longer one wraps there.
 *
 * Deliberately NOT how `featured` is expressed. Featured is a property of the
 * POI in the CMS and is read by more than this card — the map marker draws a
 * featured POI with its logo — so it stays a boolean with meaning, and this
 * stays a label with none. A result that is both draws the featured tab: it is
 * the one with consequences elsewhere.
 */
export interface POIResultBadgePresentation {
  /** Already localized, one or two words in every language; it sits in a 24px tab. */
  label: string;
}

/**
 * Why a result is in the list.
 *
 * MAP-474 shows alternatives and unconfirmed results as further lists under
 * their own headings, and change #5 settled that they use the same cards. That
 * only works if the grouping comes from the data: a product cannot sort results
 * into "Alternatives" and "Gluten-free not confirmed" from a card that does not
 * say which it is.
 */
export type POIResultMatch = "exact" | "alternative" | "unconfirmed";

/**
 * An action the product defines itself, beside the ones Kozmos names
 * (GAP-028, GAP-130): "Reserve a table", "Book", "Get live directions in
 * Pointr Express". Kozmos draws it with the words and the icon it is given
 * and says which was pressed by its `id`; what it does is the product's.
 *
 * POIResultCard draws a result's `hostActions` after its `actions`, on the
 * selected result, and POIDetailPanel draws `details.hostActions` after the
 * supplementary actions, in the same strip: each in the order given, as an
 * outlined button. Nothing in this shape is specific to either card.
 */
export interface POIHostActionPresentation {
  /**
   * The product's own name for the action, unique among the card's host
   * actions: "reserve", "open-in-app". Handed back when it is pressed and
   * reported as `hostActionId` in analytics; never shown or announced.
   */
  id: string;
  /** Already localized: the button's words, and what a screen reader says. */
  label: string;
  /**
   * A Kozmos icon by its registry name, drawn before the label and hidden
   * from screen readers. A name Kozmos does not know draws no icon, never a
   * stand-in: the label is the action.
   */
  iconName?: string;
  /** Drawn, but it cannot be pressed. */
  disabled?: boolean;
}

/** What a result card offers on the selected result, in the order given. */
export interface POIResultActionPresentation {
  action: POIResultAction;
  /** Already localized. */
  label: string;
  /** Drawn first and filled. Exactly one action should carry it. */
  primary?: boolean;
  disabled?: boolean;
}

export interface POIResultPresentation {
  poiId: string;
  /**
   * The result's number, counted from 1: the number its map marker shows, so
   * the row and its pin share one number. A numbered list (POIResultList's
   * `numbered`) draws it in the result's tab, and analytics reports it as
   * the result's position. Kozmos draws and reports it as given and never
   * renumbers, so number the results the way the map numbers their pins.
   * With numbering enabled, the default SDK presentation keeps this number
   * alongside Featured or badge labels, including on grouped rows. Only
   * explicit legacy presentation hides a Featured result's number and lets
   * a number replace a badge. Marker sprites and logo display belong to the
   * host; a logo does not suppress the SDK card's supplied number.
   */
  resultIndex: number;
  selected: boolean;
  /** Set in the CMS. Draws the starred tab here, and the logo on the marker. */
  featured: boolean;
  /** Optional for the same reason as POIPresentation.floorId: no levels, no floor. */
  floorId?: string;
  travelEstimate?: TravelEstimatePresentation;
  available?: boolean;
  unavailableReason?: string;
  /**
   * The place's live status (decision 241, GAP-348), drawn in words with its
   * emotion under the place's opening hours, and said with the result.
   * Absent, the card draws `poi.liveStatus` if the place carries one, so a
   * product may set it on either; this wins when both are set.
   */
  liveStatus?: LiveStatusPresentation;
  /**
   * A quiet tab: why this result is in this list. Ignored when featured.
   * SDK presentation keeps the badge beside the supplied number when
   * numbering is enabled; only legacy presentation replaces it with a number.
   */
  badge?: POIResultBadgePresentation;
  /**
   * Whether this result answers the query exactly, stands in for one that
   * would, or has not been confirmed. Absent means exact.
   */
  match?: POIResultMatch;
  /**
   * Explicit host evidence that the requested staff language is not listed.
   * Absence is unknown; false suppresses this disclosure, not a promise that
   * staff speak a language. Independent of query match, nameLanguage and UI
   * locale. Kozmos never infers this from missing translations or reorders
   * results; hosts may group results using this field.
   */
  languageNotListed?: boolean;
  /**
   * The unit or suite, where a venue has them: "Unit 214", "Suite 3B".
   * Separate from floorLabel because a visitor is told both.
   */
  unitLabel?: string;
  /**
   * BCP 47 tag for the language poi.name is authored in, when it differs from
   * the interface language. MAP-474 Story 2 requires an authored name to be
   * shown exactly as authored, and a screen reader needs the tag to say it
   * correctly.
   */
  nameLanguage?: string;
  /**
   * A short generated line about this result: why it answers the query, or
   * what marks it out from the results around it. One sentence, not a
   * description — POIDetailPanel owns the long form. Written by the model in
   * the query's language, which may not be the interface language: say
   * which in summaryLanguage.
   *
   * Optional because most results do not have one. A card that is given
   * nothing draws nothing.
   */
  summary?: string;
  /**
   * BCP 47 tag for the language summary is written in, when it differs from
   * the interface language: a visitor who asks in Spanish on an English
   * device reads a Spanish summary among English labels (MAP-474 US2-EC1).
   * A screen reader needs the tag to say it in a Spanish voice (WCAG 3.1.2).
   * Leave it out when the summary is in the interface language.
   */
  summaryLanguage?: string;
  /**
   * Revealed when the result is selected. The product decides what a POI
   * offers — a restaurant may book where a shop does not — so the card renders
   * what it is given and never assumes a fixed pair.
   */
  actions?: readonly POIResultActionPresentation[];
  /**
   * The product's own actions, with their own words and icons, drawn after
   * `actions` in the same row and revealed with them (GAP-028): "Reserve a
   * table" on a restaurant. A press reaches the card's `onHostAction` with
   * the action's `id`.
   */
  hostActions?: readonly POIHostActionPresentation[];
}

/**
 * Why a search returned nothing.
 *
 * An empty list is not one situation. "No results" after a typo wants a
 * different screen from "no results because you filtered to a building with
 * none", and Story 15 AC6 asks for the constraint that emptied the list to be
 * named. Without this a product can only say "nothing found" and leave the
 * visitor to guess what to undo.
 */
export type SearchEmptyKind =
  /** The query matched nothing anywhere in the venue. */
  | "noMatch"
  /** Matches exist, but every one was excluded by a filter. */
  | "filteredOut"
  /** The venue has no data for this at all — a category nobody has mapped. */
  | "unavailable";

/** What part of the venue a search was held to. */
export type SearchScopeKind = "building" | "area";

/**
 * The part of the venue a search was held to.
 *
 * NH-D: a visitor types "coffee in this terminal" or "coffee after security",
 * and the list is limited to Terminal 2, or to the airside area. One chip says
 * which, and its × searches the whole venue again. Without this the chip was
 * hand-written (GAP-023).
 */
export interface SearchScopePresentation {
  kind: SearchScopeKind;
  /** The building's or the area's id, as the venue's data names it. */
  id: string;
  /** Already localized: "Terminal 2", "After security". The chip's text. */
  label: string;
  /**
   * The query without the words that set the scope — "coffee" for "coffee in
   * this terminal" — for the chip's × to search the whole venue with. Absent
   * when nothing in the query set the scope, as when the host app chose it.
   */
  queryWithoutScope?: string;
}

export interface SearchResponsePresentation {
  results: readonly POIResultPresentation[];
  /** Present only when `results` is empty. */
  emptyKind?: SearchEmptyKind;
  /**
   * The filter that emptied the list, already localized — "HQ Building",
   * "Gluten-free". Story 15 AC6: name what to undo.
   */
  emptiedBy?: string;
  /**
   * Set when results were found in a language other than the one asked for,
   * carrying the BCP 47 tag actually used. Story 2's unhappy path: a visitor
   * reading Japanese who gets English names should be told, not left to
   * wonder.
   */
  languageFallback?: string;
  /**
   * The part of the venue the results were limited to. Absent means the whole
   * venue, which is the default (US9-AC1): a scope is something a query or the
   * host app asked for, never something the list assumes.
   */
  appliedScope?: SearchScopePresentation;
}

export interface FloorPresentation {
  id: string;
  label: string;
  shortLabel: string;
  disabled?: boolean;
  /**
   * How many results sit on this level. Drawn as a small marker on the
   * floor's button, so a visitor can see that the answer is upstairs without
   * changing level to find out. The map marks no results on another level
   * (decision 80), so this count is the one place that says so (GAP-070).
   *
   * Absent means unknown, which is not the same as zero: a selector given no
   * counts marks nothing, rather than marking every level as empty.
   */
  resultCount?: number;
}

/**
 * A building as the map reports it, for a product to draw: its name, and its
 * levels for FloorSelector (GAP-175).
 *
 * The live Pointr map reports the building it shows and the site it is in;
 * a product names the building, offers the site's other buildings, and hands
 * `floors` to FloorSelector as they are. SwiftUI and Compose have the same
 * shape, `KozmosBuildingPresentation`.
 */
export interface BuildingPresentation {
  /** The building's id, as the venue's data names it. */
  id: string;
  /**
   * Already localized, as the venue titles it: "Terminal 2". Empty when the
   * building has no title, for the product to name it or leave it unnamed.
   */
  label: string;
  /**
   * The id of the site the building is in: its `SitePresentation.id`, which
   * every building in a site's `buildings` carries. Empty when the venue's
   * data names no site for a building reported on its own.
   */
  siteId: string;
  /**
   * The building's levels, top floor first (decision 38), each once: the
   * floors FloorSelector takes, in the order it draws them.
   */
  floors: readonly FloorPresentation[];
  /**
   * The level a product starts on, by its `id` in `floors`: Pointr's default
   * level for the building, when the venue's data marks one (decision 141).
   * Absent when it marks none: start on the ground level then, which only
   * the product can name (FloorSelector's "Which level to start on").
   */
  defaultFloorId?: string;
}

/**
 * A site as the map reports it: its name and its buildings, for a site
 * switcher or a building list (GAP-175). SwiftUI and Compose have the same
 * shape, `KozmosSitePresentation`.
 */
export interface SitePresentation {
  /** The site's id, as the venue's data names it. */
  id: string;
  /** Already localized, as the venue titles it. Empty when it has no title. */
  label: string;
  /** The site's buildings, in the order the venue's data gives them. */
  buildings: readonly BuildingPresentation[];
}

export interface CategoryPresentation {
  id: string;
  label: string;
  /** A design system icon, by its registry name. */
  iconName?: string;
  /**
   * The venue's own category artwork, as the taxonomy publishes it.
   *
   * A quick-access category carries an `iconUrl` in the taxonomy's published
   * JSON. That artwork belongs to the venue and is versioned on Pointr's
   * cadence, not this package's, so it arrives as a URL rather than a bundled
   * component - the eight that were bundled went stale the moment a taxonomy
   * release landed, and were removed.
   *
   * Where both are given, the consumer decides; `renderIcon` overrides either.
   */
  iconUrl?: string;
  selected: boolean;
  disabled?: boolean;
  resultCount?: number;
  resultCountLabel?: string;
}

/** Semantic manoeuvre, independent of UI reading direction. Unknown engine values must not be guessed as a turn. */
export type DirectionKind =
  | "straight"
  | "left"
  | "right"
  | "destination"
  | "lift-up"
  | "lift-down"
  | "escalator-up"
  | "escalator-down"
  | "stairs-up"
  | "stairs-down"
  | "level-up"
  | "level-down"
  | "transition"
  | "turn-back"
  | "walking"
  | "enter"
  | "exit"
  | "ramp-up"
  | "ramp-down";

export type RoutePreference = "quickest" | "step-free" | "custom";

export interface RouteOptionPresentation {
  id: string;
  label: string;
  durationSeconds: number;
  durationLabel: string;
  distanceMetres: number;
  distanceLabel: string;
  preference: RoutePreference;
  selected: boolean;
  available: boolean;
  warning?: string;
}

export type RouteReadiness =
  | "idle"
  | "calculating"
  | "ready"
  | "no-route"
  | "error";

export type MapReadiness =
  | "loading"
  | "ready"
  | "error"
  | "offline"
  | "unsupported";

/**
 * What the map is doing with the visitor's position, as the location control
 * shows it.
 *
 * `following` keeps the visitor centred; `heading` also turns the map with
 * them. `heading-paused` is heading remembered while the map has been moved
 * away from them (decision 45): the SDK's rotational Off, "Focus / Off" beside
 * the upright pointer in outline. The next press goes straight back to
 * `heading`, which is the product's to do.
 */
export type UserLocationState =
  | "off"
  | "locating"
  | "following"
  | "heading"
  | "heading-paused"
  | "permission-denied"
  | "stale"
  | "unavailable";

export interface MapCollisionInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Physical rectangle in the shell's local units (CSS px, points or dp). */
export interface MapLayoutRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type MapPanelPresentation = "auto" | "bottom" | "side";

/**
 * The kind of screen a map shell is on, read from its own box and never from
 * the window's, so a map in part of a page is read by the part it has:
 *
 * - `phone`: under 600 wide, or under 480 tall and under 1024 wide, which is
 *   a phone on its side.
 * - `tablet`: any other under 1024 wide; and under 1600 wide where the
 *   screen's main pointer is a finger, which is a tablet on its side.
 * - `desktop`: from 1024 wide with a mouse, and from 1600 wide with either.
 * - `kiosk`: one of any size in the kiosk density, which a shared screen in a
 *   lobby or a concourse asks for (`DensityScope density="kiosk"`).
 *
 * It says what a map should hold, not where its panel stands: that is
 * `presentation`. A phone's map, upright or on its side, draws no language
 * switcher, no written credits under the logo and no Exit building; a
 * tablet's may, though its panel is a sheet too.
 */
export type MapScreen = "phone" | "tablet" | "desktop" | "kiosk";

/** Presentation geometry only: selection, camera and route state belong to the host. */
export interface AdaptiveMapLayout {
  /** Renderer bounds relative to the shell, not the screen. */
  mapBounds: MapLayoutRect;
  panelBounds: MapLayoutRect | null;
  presentation: "bottom" | "side" | "separated";
}

export interface MapOcclusion {
  /** `status` is the shell's map status between the bottom corners; it never pads the camera. */
  kind: "panel" | "top-bar" | "controls" | "attribution" | "status";
  /** Shell-local bounds; intersect with mapBounds before sending to a renderer. */
  bounds: MapLayoutRect;
}

export interface AdaptiveMapLayoutSnapshot extends AdaptiveMapLayout {
  /** The kind of screen the shell is on: read it to choose what the map holds. */
  screen: MapScreen;
  occlusions: readonly MapOcclusion[];
  /** Physical edge padding relative to mapBounds, NOT relative to the shell. */
  collisionInsets: MapCollisionInsets;
}

/** Where the bottom sheet can rest. */
export type PanelDetent =
  /** A peek: a fifth of the shell, or the content's peek anchor (`panelPeekAnchor`). */
  | "collapsed"
  /** The resting height, where the map and the sheet share the shell. */
  | "medium"
  /** Nearly the whole shell, for reading a long sheet. */
  | "large"
  /**
   * As tall as the sheet's content, between collapsed and large. A part that
   * fills its panel (AICompanionPanel) is measured as it lays out
   * unstretched, and then fills the sheet.
   */
  | "content"
  /** A share of the shell's height. */
  | { fraction: number }
  /** An exact height in pixels. */
  | { height: number };

/**
 * How far along an assistant turn is.
 *
 * `streaming` exists because MAP-474 Story 10 asks for a first visible response
 * within 2.5s and counts a streamed acknowledgement as one: the turn must be
 * able to say "Looking through this building…" before it has an answer.
 * `timedOut` is the ten-second hard stop from the same story — a thread that
 * simply stops is indistinguishable from one still thinking.
 */
export type AIMessageStatus = "complete" | "streaming" | "timedOut";

/**
 * Where a spoken conversation with the assistant is (decision 22).
 *
 * The product moves it along from its voice model: `connecting` while it
 * reaches the model, `listening` and `speaking` as the turns pass, `idle`
 * when it is over. `unavailable` is voice this product has but cannot start
 * now — the microphone refused, the model out of reach. `error` is a
 * conversation that failed to start or dropped; a press tries again.
 */
export type AIVoiceState =
  | "idle"
  | "connecting"
  | "listening"
  | "speaking"
  | "unavailable"
  | "error";
