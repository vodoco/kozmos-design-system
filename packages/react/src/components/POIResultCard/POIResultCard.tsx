import React from "react";
import type {
  POIPresentation,
  POIResultAction,
  POIResultPresentation,
  TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import {
  Star01 as Star,
  NavigationPointer01,
  type KozmosIconComponent,
} from "@kozmos-ds/icons";
import { cn } from "../../utils";
import { travelEstimateBreakdownLabel } from "../../utils/travel-estimate";
import {
  POI_RESULT_ACTION_CLASS,
  POI_RESULT_ACTION_ICON_CLASS,
  POI_RESULT_ACTION_LABEL_CLASS,
  POI_RESULT_ACTIONS_CLASS,
  POI_RESULT_ACTIONS_ROW_CLASS,
  POI_RESULT_ATTRIBUTE_ICON_CLASS,
  POI_RESULT_ATTRIBUTES_CLASS,
  POI_RESULT_BREAKDOWN_CLASS,
  POI_RESULT_CATEGORY_CLASS,
  POI_RESULT_CURRENT_FLOOR_DOT_CLASS,
  POI_RESULT_INLINE_NUMBER_ROW_CLASS,
  POI_RESULT_INLINE_TAB_CLASS,
  POI_RESULT_LANGUAGE_NOT_LISTED_CLASS,
  POI_RESULT_LIVE_STATUS_CLASS,
  POI_RESULT_LOCATION_CLASS,
  POI_RESULT_LOGO_CLASS,
  POI_RESULT_NUMBER_NAME_CLASS,
  POI_RESULT_SELECT_CLASS,
  POI_RESULT_STAR_CLASS,
  POI_RESULT_SUMMARY_CLASS,
  POI_RESULT_TAB_CLASS,
  POI_RESULT_TRAILING_CLASS,
  POI_RESULT_TRUNCATE_CLASS,
  POI_RESULT_UNAVAILABLE_CLASS,
  POI_RESULT_WORDS_CLASS,
  poiResultAttributeClasses,
  poiResultAttributes,
  poiResultAvailabilityClasses,
  poiResultBandLabel,
  poiResultCardClasses,
  poiResultDescribedBy,
  poiResultDomId,
  poiResultGridClasses,
  poiResultHostActionIcon,
  poiResultLocationLabel,
  poiResultNameClasses,
  poiResultTab,
  poiResultTimeClasses,
  poiResultTimeSucceeds,
} from "../../recipes/poi-result-card";
import { LiveStatusText } from "../../utils/live-status";
import { useKozmosAnalytics } from "../../utils/analytics";
import { Button } from "../Button/Button";
import { WithoutGenericClick } from "../../utils/generic-click";
import { DensityScope } from "../../theme/DensityScope";
import { useDoubleTapGate } from "../../utils/double-tap";

/**
 * The DOM id of a place's result card: what `LocationPin`'s `resultId` names
 * to say which card a pin controls. Pass the `idPrefix` the card's list was
 * given when a page shows the same place in more than one list; left out, it
 * is the id every result card has always had.
 */
export function getPOIResultDomId(poiId: string, idPrefix?: string) {
  // The rule is recipes/poi-result-card.ts, shared with @kozmos-ds/vue.
  return poiResultDomId(poiId, idPrefix);
}

export interface POIResultCardProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  "onSelect"
> {
  poi: POIPresentation;
  result: POIResultPresentation;
  onSelect: (poiId: string) => void;
  /**
   * Open the result's details: a double tap, or a double click, on the result,
   * selected or not (decision 72, GAP-143). It is called once, and the second
   * tap is not passed on as a second selection, so the first tap's selection
   * stands. Without it, every tap selects, as before. A keyboard press always
   * selects; the action row's details action is the keyboard's way in.
   */
  onOpen?: (poiId: string) => void;
  /**
   * Run an action from the selected result. The card draws whatever
   * `result.actions` carries and reports which was pressed; it never decides
   * that a POI can be booked, only that the product said so.
   * Without a handler, the actions remain visible but disabled.
   */
  onAction?: (action: POIResultAction, poiId: string) => void;
  /**
   * Run one of the product's own actions, `result.hostActions` (GAP-028),
   * told its `id` and the POI's ID. They are drawn after `result.actions`
   * in the same row, on the selected result. Without a handler they remain
   * visible but disabled, as the card's own actions do.
   */
  onHostAction?: (actionId: string, poiId: string) => void;
  /**
   * The icons the product's own actions draw, by the `iconName` each gives:
   * `{ calendar: Calendar }`, the components from `@kozmos-ds/icons`. The
   * card draws a host action's icon only from here; a name not given here
   * draws no icon, and the label is the action.
   *
   * Web only (decision 140). On the web a UI icon is a named import
   * (decision 121), so an app bundles the icons its actions use: a lookup
   * by name would bundle every icon a name can reach, about 20 KB gzip, into
   * any app that shows results. SwiftUI and Compose draw `iconName` by name
   * themselves and take no such map; the contract's `iconName` is the same
   * on all three.
   */
  hostActionIcons?: Readonly<Partial<Record<string, KozmosIconComponent>>>;
  featuredLabel?: string;
  /** Localized disclosure shown only for result.languageNotListed === true. */
  languageNotListedLabel?: string;
  selectionLabel?: string;
  /** Names the action row for assistive technology. */
  actionsLabel?: string;
  /** The floor the map shows: a result on it carries a dot before its floor. */
  currentFloorId?: string;
  /**
   * How the row draws its own edges.
   *
   * `card` is a standalone result with its own border and radius. `row` is a
   * result inside a container that already has them — a POIResultGroup, where
   * nine bordered cards inside one bordered box reads as a mistake, and the
   * design separates them with dividers instead.
   */
  appearance?: "card" | "row";
  /** SDK design by default: combined corner tabs, neutral selection, wrapping names and Go icon. Use legacy only for a staged migration. */
  presentationStyle?: "legacy" | "sdk";
  /**
   * The words for a walk shown as a band, when `result.travelEstimate.band`
   * is set (decision 50). English by default; a product that translates
   * passes its own, for one band or all five.
   */
  travelTimeBandLabels?: Partial<Record<TravelTimeBand, string>>;
  /**
   * Draw the result's number, `result.resultIndex`, in its tab: the number
   * its pin shows on the map. Off unless the product turns it on, for a list
   * whose pins are numbered, as quick access's are when a category's places
   * are listed and pinned.
   *
   * The card draws the number it is given and never renumbers, so the
   * product numbers results the way it numbers pins. The default SDK design
   * combines the number with Featured (a star separator) or a badge. Legacy
   * presentation hides Featured numbers and lets numbers replace badges.
   * The number leads the accessible name; a `selectionLabel` replaces that
   * whole name, so it must include the number itself if needed.
   */
  numbered?: boolean;
  /**
   * Names this card apart from another card for the same place on the page:
   * the search's results and an assistant's answer can both show it. The
   * card's id becomes `getPOIResultDomId(poi.id, idPrefix)`, and its action
   * row's and unavailable note's ids follow it, so each card's references
   * stay its own. Left out, the id is `getPOIResultDomId(poi.id)`, as it has
   * always been. An `id` given to the card wins over both.
   *
   * Keep it the same on the server and in the browser: a word, or an id from
   * React's `useId()`. `POIResultList` and `POIResultGroup` pass theirs on.
   */
  idPrefix?: string;
}

// The bands' words, the availability and attribute tones, and the host
// action's icon lookup are recipes/poi-result-card.ts, shared with
// @kozmos-ds/vue's POIResultCard.

const POIResultCard = React.forwardRef<HTMLElement, POIResultCardProps>(
  (
    {
      className,
      poi,
      result,
      onSelect,
      onOpen,
      onAction,
      onHostAction,
      hostActionIcons,
      featuredLabel = "Featured",
      languageNotListedLabel = "Language not listed",
      selectionLabel,
      actionsLabel = "Actions for this result",
      currentFloorId,
      appearance = "card",
      presentationStyle = "sdk",
      travelTimeBandLabels,
      numbered = false,
      idPrefix,
      id = getPOIResultDomId(poi.id, idPrefix),
      ...props
    },
    ref,
  ) => {
    const { trackEvent } = useKozmosAnalytics();
    const available = result.available !== false;
    const sdk = presentationStyle === "sdk";
    // One tab: SDK combines the host's number with Featured or a badge.
    // Legacy keeps its original Featured > number > badge precedence.
    const { number, tab } = poiResultTab({
      result,
      numbered,
      sdk,
      featuredLabel,
    });
    // The list shows the band when the product sets one (decision 50); the
    // exact minutes stay in the estimate for the details card. A band this
    // version has no words for falls back to the exact minutes.
    const band = result.travelEstimate?.band;
    const bandLabel = poiResultBandLabel(band, travelTimeBandLabels);
    // What the time includes, "Includes security (about 8 min)", from the
    // estimate's breakdown (GAP-047): drawn under the time and said after it.
    const breakdownLabel = travelEstimateBreakdownLabel(result.travelEstimate);
    const unavailableId = `${id}-unavailable`;
    const languageNotListedId = `${id}-language-not-listed`;
    const describedBy = poiResultDescribedBy({
      available,
      unavailableReason: result.unavailableReason,
      languageNotListed: result.languageNotListed,
      unavailableId,
      languageNotListedId,
    });
    // A unit is narrower than a floor and a visitor is told both, so it leads
    // the line: "Unit 214 · Level 2 · Terminal 2" (GAP-022).
    const locationLabel = poiResultLocationLabel(poi, result);
    const onCurrentFloor =
      currentFloorId !== undefined && result.floorId === currentFloorId;

    // Shown only on the selected result: an action row on every card would be
    // a wall of buttons, and the tap that selects is the tap that asks.
    const actions = result.selected ? (result.actions ?? []) : [];
    const hostActions = result.selected ? (result.hostActions ?? []) : [];
    const offersActions =
      (result.actions?.length ?? 0) + (result.hostActions?.length ?? 0) > 0;
    const showActions = available && actions.length + hostActions.length > 0;
    const actionsId = `${id}-actions`;

    // The access restriction arrives as its own labelled field rather than in
    // services, so it is folded in here and marked as what it is.
    const attributes = poiResultAttributes(poi);

    const handleAction = (action: POIResultAction) => {
      if (!onAction) return;
      trackEvent("POIResultCard", "poi_result_action", {
        poiId: poi.id,
        resultIndex: result.resultIndex,
        action,
      });
      onAction(action, poi.id);
    };

    // The product's own action reports as `host`, with its id, so one event
    // counts every action pressed on a result.
    const handleHostAction = (actionId: string) => {
      if (!onHostAction) return;
      trackEvent("POIResultCard", "poi_result_action", {
        poiId: poi.id,
        resultIndex: result.resultIndex,
        action: "host",
        hostActionId: actionId,
      });
      onHostAction(actionId, poi.id);
    };

    const name = (
      <span
        className={cn(poiResultNameClasses(sdk))}
        // Story 2 shows an authored name exactly as authored, which leaves a
        // screen reader saying a Japanese name in the voice of the interface
        // language. The tag tells it which voice to use, and is set only when
        // the two differ (GAP-004). An empty tag is no tag, as on iOS and
        // Android: lang="" would say the language is unknown.
        lang={result.nameLanguage || undefined}
        // The name's own words decide its direction, tagged or not: an
        // Arabic name in an English card runs right to left, its full stop
        // and its ellipsis at its end, and a Latin brand in an Arabic card
        // left to right. Owned CSS keeps it aligned with the card's start.
        dir="auto"
      >
        {poi.name}
      </span>
    );

    // A double tap opens, the first press selects (decision 72); the gate is
    // shared with LocationPin's (utils/double-tap).
    const doubleTap = useDoubleTapGate();
    const handleSelect = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (!available) return;
      if (onOpen) {
        const press = doubleTap(event);
        if (press === "ignore") return;
        if (press === "open") {
          trackEvent("POIResultCard", "poi_result_opened", {
            poiId: poi.id,
            resultIndex: result.resultIndex,
          });
          onOpen(poi.id);
          return;
        }
      }
      trackEvent("POIResultCard", "poi_result_selected", {
        poiId: poi.id,
        resultIndex: result.resultIndex,
        featured: result.featured,
      });
      onSelect(poi.id);
    };

    const cornerTab = tab && (
      <span
        aria-hidden={sdk || tab.kind === "number" || undefined}
        className={POI_RESULT_TAB_CLASS}
        data-selected={result.selected || undefined}
        data-tab={tab.kind}
      >
        {sdk && number !== undefined && tab.kind !== "number" && (
          <span>{number}</span>
        )}
        {tab.kind === "featured" && (
          <Star aria-hidden="true" className={POI_RESULT_STAR_CLASS} />
        )}
        {sdk ? <span>{tab.label}</span> : tab.label}
      </span>
    );

    return (
      // The SDK's touch geometry under any density (decision 89).
      <DensityScope density="touch" asChild>
        <article
          ref={ref}
          className={cn(
            poiResultCardClasses({
              appearance,
              sdk,
              selected: result.selected,
              featuredTab: tab?.kind === "featured",
            }),
            className,
          )}
          data-appearance={appearance}
          data-presentation-style={presentationStyle}
          data-available={available}
          data-current-floor={onCurrentFloor || undefined}
          data-featured={result.featured || undefined}
          data-poi-id={poi.id}
          data-selected={result.selected || undefined}
          id={id}
          {...props}
        >
          {/* Owned CSS preserves legacy geometry and gives SDK tabs normal-flow
            height, matching outer/inner radii and wider padding. The combined
            SDK tab is decorative: its words are announced once by the row. */}
          {!sdk && appearance === "card" && cornerTab}

          <button
            aria-controls={showActions ? actionsId : undefined}
            aria-describedby={describedBy}
            aria-expanded={offersActions ? showActions : undefined}
            aria-label={selectionLabel}
            // `aria-current`, not `aria-pressed` (GAP-049).
            //
            // A pressed button is a toggle, and this one is not: `handleSelect`
            // always selects, so a second tap never releases it. Claiming the
            // toggle meant every result in a list announced itself as a button
            // that was "not pressed" — a state the visitor could not reach and
            // the card could not leave.
            //
            // What is actually true is that one result is the current one, which
            // is what LocationPin has always said about the same state, in the
            // same word. The two now agree, which matters: the pin and the row
            // are one thing to a visitor and are announced together.
            aria-current={result.selected ? "location" : undefined}
            className={POI_RESULT_SELECT_CLASS}
            disabled={!available}
            onClick={handleSelect}
            type="button"
          >
            {sdk && cornerTab}
            <span
              className={cn(
                poiResultGridClasses({ sdk, appearance, hasTab: !!tab }),
              )}
            >
              <span className={POI_RESULT_WORDS_CLASS}>
                {sdk && (number !== undefined || tab) && (
                  <>
                    <span className={POI_RESULT_NUMBER_NAME_CLASS}>
                      {[number, tab?.kind !== "number" ? tab?.label : undefined]
                        .filter(Boolean)
                        .join(", ")}
                      {","}
                    </span>{" "}
                  </>
                )}
                {!sdk && number !== undefined && (
                  // The number leads the result's name, "2, Burger King": the tab
                  // that draws it is decorative. The space after it keeps WebKit
                  // from running it into the name.
                  <>
                    <span
                      className={POI_RESULT_NUMBER_NAME_CLASS}
                    >{`${number},`}</span>{" "}
                  </>
                )}
                {!sdk && appearance === "row" && number !== undefined ? (
                  // A row in a POIResultGroup has no edge of its own to hang a
                  // tab from, so its number stands before its name, painted as
                  // the tab is.
                  <span className={POI_RESULT_INLINE_NUMBER_ROW_CLASS}>
                    <span
                      aria-hidden="true"
                      className={POI_RESULT_INLINE_TAB_CLASS}
                      data-placement="inline"
                      data-selected={result.selected || undefined}
                      data-tab="number"
                    >
                      {number}
                    </span>
                    {name}
                  </span>
                ) : (
                  name
                )}
                {poi.categoryLabel && (
                  <span className={POI_RESULT_CATEGORY_CLASS}>
                    {poi.categoryLabel}
                  </span>
                )}
                <span className={POI_RESULT_LOCATION_CLASS}>
                  {onCurrentFloor && (
                    <span
                      aria-hidden="true"
                      className={POI_RESULT_CURRENT_FLOOR_DOT_CLASS}
                    />
                  )}
                  <span className={POI_RESULT_TRUNCATE_CLASS}>
                    {locationLabel}
                  </span>
                </span>
                {result.summary && (
                  // One generated line about this result. Two lines at most: a
                  // result card is scanned, and a summary that grows makes the
                  // cards below it move (GAP-029). The model writes it in the
                  // query's language, which may not be the page's: its tag
                  // makes a screen reader change voice for these words alone,
                  // and is set only when the two differ (GAP-125).
                  <span
                    className={POI_RESULT_SUMMARY_CLASS}
                    lang={result.summaryLanguage || undefined}
                    // Its own direction too, as the name's: a Hebrew summary's
                    // full stop, and the clamp's ellipsis, at its end.
                    dir="auto"
                  >
                    {result.summary}
                  </span>
                )}
                {attributes.length > 0 && (
                  <ul className={POI_RESULT_ATTRIBUTES_CLASS}>
                    {attributes.map((attribute) => (
                      <li
                        className={cn(
                          poiResultAttributeClasses(attribute.kind),
                        )}
                        key={attribute.id}
                      >
                        {attribute.iconUrl && (
                          <img
                            alt=""
                            aria-hidden="true"
                            className={POI_RESULT_ATTRIBUTE_ICON_CLASS}
                            src={attribute.iconUrl}
                          />
                        )}
                        <span className={POI_RESULT_TRUNCATE_CLASS}>
                          {attribute.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                {poi.availabilityLabel && (
                  <span
                    className={cn(
                      poiResultAvailabilityClasses(poi.availability),
                    )}
                  >
                    {poi.availabilityLabel}
                  </span>
                )}
                {/* The place's live status, apart from its opening hours
                  (decision 241): the result's, else the place's. */}
                <LiveStatusText
                  status={result.liveStatus ?? poi.liveStatus}
                  className={POI_RESULT_LIVE_STATUS_CLASS}
                />
              </span>

              <span className={POI_RESULT_TRAILING_CLASS}>
                {poi.logo && (
                  <img
                    alt={poi.logo.alt}
                    className={POI_RESULT_LOGO_CLASS}
                    src={poi.logo.src}
                  />
                )}
                {result.travelEstimate && (
                  <span
                    className={cn(
                      // The word says Nearby, so the tone is never the only
                      // signal; the colour is an owned rule, so it holds where
                      // the utilities do not.
                      poiResultTimeClasses(
                        poiResultTimeSucceeds(band, bandLabel),
                      ),
                    )}
                  >
                    {bandLabel || result.travelEstimate.durationLabel}
                  </span>
                )}
                {breakdownLabel && (
                  // Secondary text, as the location line is, kept narrow so
                  // the name keeps the row: longer words wrap, at the end.
                  <span className={POI_RESULT_BREAKDOWN_CLASS}>
                    {breakdownLabel}
                  </span>
                )}
              </span>
            </span>
          </button>

          {result.languageNotListed === true && (
            <p
              id={languageNotListedId}
              className={POI_RESULT_LANGUAGE_NOT_LISTED_CLASS}
            >
              {languageNotListedLabel}
            </p>
          )}

          {/* A sibling of the select button, never a child of it. A button inside
            a button is invalid HTML: the browser closes the outer one, and
            what a screen reader and the keyboard then get is not what the
            markup says. This is why the whole card could not simply gain two
            more buttons. */}
          {showActions && (
            <div className={POI_RESULT_ACTIONS_CLASS}>
              <div
                aria-label={actionsLabel}
                className={POI_RESULT_ACTIONS_ROW_CLASS}
                id={actionsId}
                role="group"
              >
                <WithoutGenericClick>
                  {actions.map((entry, index) => (
                    <Button
                      variant={entry.primary ? "default" : "outline"}
                      emotion={entry.primary ? "themed" : "neutral"}
                      // The row owns available space; Core still owns the action's
                      // appearance and interaction. Translations grow vertically.
                      className={POI_RESULT_ACTION_CLASS}
                      disabled={entry.disabled || !onAction}
                      key={`${entry.action}-${index}`}
                      onClick={() => handleAction(entry.action)}
                      type="button"
                    >
                      {sdk && entry.action === "navigate" && (
                        <NavigationPointer01
                          aria-hidden="true"
                          className={POI_RESULT_ACTION_ICON_CLASS}
                        />
                      )}
                      <span className={POI_RESULT_ACTION_LABEL_CLASS}>
                        {entry.label}
                      </span>
                    </Button>
                  ))}
                  {hostActions.map((entry) => {
                    const HostIcon = poiResultHostActionIcon(
                      hostActionIcons,
                      entry.iconName,
                    );
                    return (
                      <Button
                        variant="outline"
                        emotion="neutral"
                        className={POI_RESULT_ACTION_CLASS}
                        disabled={entry.disabled || !onHostAction}
                        key={`host-${entry.id}`}
                        onClick={() => handleHostAction(entry.id)}
                        type="button"
                      >
                        {HostIcon && (
                          <HostIcon
                            aria-hidden="true"
                            className={POI_RESULT_ACTION_ICON_CLASS}
                          />
                        )}
                        <span className={POI_RESULT_ACTION_LABEL_CLASS}>
                          {entry.label}
                        </span>
                      </Button>
                    );
                  })}
                </WithoutGenericClick>
              </div>
            </div>
          )}

          {!available && result.unavailableReason && (
            <p className={POI_RESULT_UNAVAILABLE_CLASS} id={unavailableId}>
              {result.unavailableReason}
            </p>
          )}
        </article>
      </DensityScope>
    );
  },
);

POIResultCard.displayName = "POIResultCard";

export { POIResultCard };
