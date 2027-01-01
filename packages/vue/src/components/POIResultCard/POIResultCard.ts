import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type {
  POIPresentation,
  POIResultAction,
  POIResultPresentation,
  TravelTimeBand,
} from "@kozmos-ds/product-contracts";
import { NavigationPointer01, Star01 as Star } from "@kozmos-ds/icons/vue";
import {
  cn,
  createDoubleTapGate,
  givenIcon,
  LIVE_STATUS_CLASS,
  liveStatusText,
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
  POI_RESULT_HEADING_CLASS,
  POI_RESULT_INLINE_NUMBER_ROW_CLASS,
  POI_RESULT_INLINE_TAB_CLASS,
  POI_RESULT_LANGUAGE_NOT_LISTED_CLASS,
  POI_RESULT_LIVE_STATUS_CLASS,
  POI_RESULT_LOCATION_CLASS,
  POI_RESULT_LOGO_CLASS,
  POI_RESULT_NUMBER_NAME_CLASS,
  POI_RESULT_SELECT_CLASS,
  POI_RESULT_STAR_CLASS,
  POI_RESULT_START_CLASS,
  POI_RESULT_SUMMARY_CLASS,
  POI_RESULT_TAB_CLASS,
  POI_RESULT_TRUNCATE_CLASS,
  POI_RESULT_UNAVAILABLE_CLASS,
  poiResultAttributeClasses,
  poiResultAttributes,
  poiResultAvailabilityClasses,
  poiResultBandLabel,
  poiResultCardClasses,
  poiResultDescribedBy,
  poiResultDomId,
  poiResultGridClasses,
  poiResultLocationLabel,
  poiResultNameClasses,
  poiResultTab,
  poiResultTimeClasses,
  poiResultTimeSucceeds,
  poiResultTrailingClasses,
  poiResultWordsClasses,
  travelEstimateBreakdownLabel,
} from "#kozmos-recipes";
import { useKozmosAnalytics } from "../AnalyticsProvider/AnalyticsProvider";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosWithoutGenericClick } from "../shared/layers";
import type {
  KozmosPOIResultAppearance,
  KozmosPOIResultHostActionIcons,
  KozmosPOIResultPresentationStyle,
} from "./types";

/**
 * Vue's counterpart of React's POIResultCard: one search result, drawn as
 * React's draws it from the same recipe (`recipes/poi-result-card.ts`),
 * under a touch KozmosDensityScope (decision 89). The whole result is one
 * select button, the current one `aria-current="location"` (GAP-049); its
 * corner tab is Featured, the result's number when `numbered`, or a quiet
 * badge (GAP-054), and the SDK's design says the tab's words once, before
 * the name. Its lines: the name in its own language and direction, the
 * category, a unit before the floor (GAP-022) with a dot when it is the
 * map's floor, the generated summary (GAP-125), the attributes with a
 * restriction drawn apart, the opening hours in three tones, the live status
 * (decision 241), and at the end the logo, the walk as a band (decision 50)
 * and what it includes (GAP-047).
 *
 * A press selects (`select`); with an `open` listener a double tap, or a
 * double click, opens instead through the shared double-tap gate (decision
 * 72), the first press's selection standing. The selected, available
 * result draws its actions and the product's own (`hostActions`, GAP-028)
 * in a row after the button, never inside it; without an `action` or
 * `hostAction` listener they are drawn disabled. Analytics as React's:
 * `poi_result_selected`, `poi_result_opened` and `poi_result_action`, and
 * the row's Buttons report no `button_clicked` of their own.
 *
 * React's `children` is never drawn, so the default slot is declared and
 * not drawn, as React's is. Attributes land on the `<article>`; an app's
 * `id` wins over the one the card names itself, as React's does.
 */
export const KozmosPOIResultCard = defineComponent({
  name: "KozmosPOIResultCard",
  inheritAttrs: false,
  props: {
    poi: { type: Object as PropType<POIPresentation>, required: true },
    result: { type: Object as PropType<POIResultPresentation>, required: true },
    /** The icons the product's own actions draw, by name: `@kozmos-ds/icons/vue`'s components. */
    hostActionIcons: {
      type: Object as PropType<KozmosPOIResultHostActionIcons>,
      default: undefined,
    },
    featuredLabel: { type: String, default: "Featured" },
    /** Localized disclosure shown only for result.languageNotListed === true. */
    languageNotListedLabel: { type: String, default: "Language not listed" },
    selectionLabel: { type: String, default: undefined },
    /** Names the action row for assistive technology. */
    actionsLabel: { type: String, default: "Actions for this result" },
    /** The floor the map shows: a result on it carries a dot before its floor. */
    currentFloorId: { type: String, default: undefined },
    appearance: {
      type: String as PropType<KozmosPOIResultAppearance>,
      default: "card",
    },
    presentationStyle: {
      type: String as PropType<KozmosPOIResultPresentationStyle>,
      default: "sdk",
    },
    /** The words for a walk shown as a band; English by default. */
    travelTimeBandLabels: {
      type: Object as PropType<Partial<Record<TravelTimeBand, string>>>,
      default: undefined,
    },
    /** Draw the result's number, `result.resultIndex`, in its tab. */
    numbered: { type: Boolean, default: false },
    /** Names this card apart from another card for the same place on the page. */
    idPrefix: { type: String, default: undefined },
  },
  emits: {
    /** React's onSelect: a press on the result. */
    select: (_poiId: string) => true,
    /** React's onOpen: a double tap, or a double click, on the result. */
    open: (_poiId: string) => true,
    /** React's onAction: one of the selected result's actions. */
    action: (_action: POIResultAction, _poiId: string) => true,
    /** React's onHostAction: one of the product's own actions. */
    hostAction: (_actionId: string, _poiId: string) => true,
  },
  slots: Object as SlotsType<{
    /** React's `children`, which its card never draws. */
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit }) {
    const { trackEvent } = useKozmosAnalytics();
    // A double tap opens, the first press selects (decision 72); the gate is
    // shared with LocationPin's (recipes/double-tap.ts).
    const doubleTap = createDoubleTapGate();
    const listensForOpen = useListens("onOpen");
    const listensForAction = useListens("onAction");
    const listensForHostAction = useListens("onHostAction");

    const handleAction = (action: POIResultAction) => {
      if (!listensForAction()) return;
      trackEvent("POIResultCard", "poi_result_action", {
        poiId: props.poi.id,
        resultIndex: props.result.resultIndex,
        action,
      });
      emit("action", action, props.poi.id);
    };

    // The product's own action reports as `host`, with its id, so one event
    // counts every action pressed on a result.
    const handleHostAction = (actionId: string) => {
      if (!listensForHostAction()) return;
      trackEvent("POIResultCard", "poi_result_action", {
        poiId: props.poi.id,
        resultIndex: props.result.resultIndex,
        action: "host",
        hostActionId: actionId,
      });
      emit("hostAction", actionId, props.poi.id);
    };

    const handleSelect = (event: MouseEvent) => {
      if (props.result.available === false) return;
      if (listensForOpen()) {
        const press = doubleTap(event);
        if (press === "ignore") return;
        if (press === "open") {
          trackEvent("POIResultCard", "poi_result_opened", {
            poiId: props.poi.id,
            resultIndex: props.result.resultIndex,
          });
          emit("open", props.poi.id);
          return;
        }
      }
      trackEvent("POIResultCard", "poi_result_selected", {
        poiId: props.poi.id,
        resultIndex: props.result.resultIndex,
        featured: props.result.featured,
      });
      emit("select", props.poi.id);
    };

    return () => {
      const { class: className, id: givenId, ...rest } = attrs;
      const { poi, result, appearance } = props;
      const available = result.available !== false;
      const sdk = props.presentationStyle === "sdk";
      const { number, tab } = poiResultTab({
        result,
        numbered: props.numbered,
        sdk,
        featuredLabel: props.featuredLabel,
      });
      // The list shows the band when the product sets one (decision 50); the
      // exact minutes stay in the estimate for the details card.
      const band = result.travelEstimate?.band;
      const bandLabel = poiResultBandLabel(band, props.travelTimeBandLabels);
      const breakdownLabel = travelEstimateBreakdownLabel(
        result.travelEstimate,
      );
      const id =
        givenId === undefined
          ? poiResultDomId(poi.id, props.idPrefix)
          : (givenId as string);
      const unavailableId = `${id}-unavailable`;
      const languageNotListedId = `${id}-language-not-listed`;
      const describedBy = poiResultDescribedBy({
        available,
        unavailableReason: result.unavailableReason,
        languageNotListed: result.languageNotListed,
        unavailableId,
        languageNotListedId,
      });
      const locationLabel = poiResultLocationLabel(poi, result);
      const onCurrentFloor =
        props.currentFloorId !== undefined &&
        result.floorId === props.currentFloorId;

      // Shown only on the selected result: an action row on every card would
      // be a wall of buttons, and the tap that selects is the tap that asks.
      const actions = result.selected ? (result.actions ?? []) : [];
      const hostActions = result.selected ? (result.hostActions ?? []) : [];
      const offersActions =
        (result.actions?.length ?? 0) + (result.hostActions?.length ?? 0) > 0;
      const showActions = available && actions.length + hostActions.length > 0;
      const actionsId = `${id}-actions`;
      const attributes = poiResultAttributes(poi);
      // With neither a logo nor a time the SDK's words have the whole width.
      const hasEnd = !!(poi.logo || result.travelEstimate);

      const name = h(
        "span",
        {
          class: cn(poiResultNameClasses(sdk)),
          // A tag only when the name's language differs (GAP-004); an empty
          // tag is no tag. The name's own words decide its direction.
          lang: result.nameLanguage || undefined,
          dir: "auto",
        },
        poi.name,
      );

      const cornerTab = tab
        ? h(
            "span",
            {
              "aria-hidden": sdk || tab.kind === "number" || undefined,
              class: POI_RESULT_TAB_CLASS,
              "data-selected": result.selected || undefined,
              "data-tab": tab.kind,
            },
            [
              sdk && number !== undefined && tab.kind !== "number"
                ? h("span", null, number)
                : null,
              tab.kind === "featured"
                ? h(Star, {
                    "aria-hidden": "true",
                    class: POI_RESULT_STAR_CLASS,
                  })
                : null,
              sdk ? h("span", null, tab.label) : tab.label,
            ],
          )
        : null;

      // The name, and its number before it.
      const heading: (VNode | string)[] = [];
      if (sdk && (number !== undefined || tab))
        heading.push(
          h("span", { class: POI_RESULT_NUMBER_NAME_CLASS }, [
            [number, tab?.kind !== "number" ? tab?.label : undefined]
              .filter(Boolean)
              .join(", "),
            ",",
          ]),
          " ",
        );
      if (!sdk && number !== undefined)
        // The number leads the result's name, "2, Burger King": the tab that
        // draws it is decorative. The space after it keeps WebKit from
        // running it into the name.
        heading.push(
          h("span", { class: POI_RESULT_NUMBER_NAME_CLASS }, `${number},`),
          " ",
        );
      heading.push(
        !sdk && appearance === "row" && number !== undefined
          ? // A row in a group has no edge to hang a tab from, so its number
            // stands before its name, painted as the tab is.
            h("span", { class: POI_RESULT_INLINE_NUMBER_ROW_CLASS }, [
              h(
                "span",
                {
                  "aria-hidden": "true",
                  class: POI_RESULT_INLINE_TAB_CLASS,
                  "data-placement": "inline",
                  "data-selected": result.selected || undefined,
                  "data-tab": "number",
                },
                number,
              ),
              name,
            ])
          : name,
      );
      const words: (VNode | string)[] = sdk
        ? [h("span", { class: POI_RESULT_HEADING_CLASS }, heading)]
        : [...heading];
      if (poi.categoryLabel)
        words.push(
          h("span", { class: POI_RESULT_CATEGORY_CLASS }, poi.categoryLabel),
        );
      words.push(
        h("span", { class: POI_RESULT_LOCATION_CLASS }, [
          onCurrentFloor
            ? h("span", {
                "aria-hidden": "true",
                class: POI_RESULT_CURRENT_FLOOR_DOT_CLASS,
              })
            : null,
          h("span", { class: POI_RESULT_TRUNCATE_CLASS }, locationLabel),
        ]),
      );
      if (result.summary)
        // In the query's language, tagged only when it differs (GAP-125),
        // and in its own direction, as the name.
        words.push(
          h(
            "span",
            {
              class: POI_RESULT_SUMMARY_CLASS,
              lang: result.summaryLanguage || undefined,
              dir: "auto",
            },
            result.summary,
          ),
        );
      if (attributes.length > 0)
        words.push(
          h(
            "ul",
            { class: POI_RESULT_ATTRIBUTES_CLASS },
            attributes.map((attribute) =>
              h(
                "li",
                {
                  class: cn(poiResultAttributeClasses(attribute.kind)),
                  key: attribute.id,
                },
                [
                  attribute.iconUrl
                    ? h("img", {
                        alt: "",
                        "aria-hidden": "true",
                        class: POI_RESULT_ATTRIBUTE_ICON_CLASS,
                        src: attribute.iconUrl,
                      })
                    : null,
                  h(
                    "span",
                    { class: POI_RESULT_TRUNCATE_CLASS },
                    attribute.label,
                  ),
                ],
              ),
            ),
          ),
        );
      if (poi.availabilityLabel)
        words.push(
          h(
            "span",
            { class: cn(poiResultAvailabilityClasses(poi.availability)) },
            poi.availabilityLabel,
          ),
        );
      // The place's live status, apart from its opening hours (decision
      // 241): the result's, else the place's.
      const live = liveStatusText(result.liveStatus ?? poi.liveStatus);
      if (live)
        words.push(
          h(
            "span",
            {
              class: cn(LIVE_STATUS_CLASS, POI_RESULT_LIVE_STATUS_CLASS),
              "data-tone": live.tone,
            },
            live.text,
          ),
        );

      const wordsColumn = h(
        "span",
        {
          class: cn(poiResultWordsClasses({ sdk, hasTab: !!tab, hasEnd })),
        },
        words,
      );

      const trailing = () =>
        h("span", { class: cn(poiResultTrailingClasses(sdk)) }, [
          poi.logo
            ? h("img", {
                alt: poi.logo.alt,
                class: POI_RESULT_LOGO_CLASS,
                src: poi.logo.src,
              })
            : null,
          result.travelEstimate
            ? h(
                "span",
                {
                  class: cn(
                    poiResultTimeClasses(
                      sdk,
                      poiResultTimeSucceeds(band, bandLabel),
                    ),
                  ),
                },
                bandLabel || result.travelEstimate.durationLabel,
              )
            : null,
          breakdownLabel
            ? h("span", { class: POI_RESULT_BREAKDOWN_CLASS }, breakdownLabel)
            : null,
        ]);

      const actionLabel = (label: string) =>
        h("span", { class: POI_RESULT_ACTION_LABEL_CLASS }, label);
      const actionRow = showActions
        ? h("div", { class: POI_RESULT_ACTIONS_CLASS }, [
            h(
              "div",
              {
                "aria-label": props.actionsLabel,
                class: POI_RESULT_ACTIONS_ROW_CLASS,
                id: actionsId,
                role: "group",
              },
              [
                h(KozmosWithoutGenericClick, null, {
                  default: () => [
                    ...actions.map((entry, index) =>
                      h(
                        KozmosButton,
                        {
                          variant: entry.primary ? "default" : "outline",
                          emotion: entry.primary ? "themed" : "neutral",
                          class: POI_RESULT_ACTION_CLASS,
                          disabled: entry.disabled || !listensForAction(),
                          key: `${entry.action}-${index}`,
                          onClick: () => handleAction(entry.action),
                          type: "button",
                        },
                        {
                          default: () => [
                            sdk && entry.action === "navigate"
                              ? h(NavigationPointer01, {
                                  "aria-hidden": "true",
                                  class: POI_RESULT_ACTION_ICON_CLASS,
                                })
                              : null,
                            actionLabel(entry.label),
                          ],
                        },
                      ),
                    ),
                    ...hostActions.map((entry) => {
                      const HostIcon = givenIcon(
                        props.hostActionIcons,
                        entry.iconName,
                      );
                      return h(
                        KozmosButton,
                        {
                          variant: "outline",
                          emotion: "neutral",
                          class: POI_RESULT_ACTION_CLASS,
                          disabled: entry.disabled || !listensForHostAction(),
                          key: `host-${entry.id}`,
                          onClick: () => handleHostAction(entry.id),
                          type: "button",
                        },
                        {
                          default: () => [
                            HostIcon
                              ? h(HostIcon, {
                                  "aria-hidden": "true",
                                  class: POI_RESULT_ACTION_ICON_CLASS,
                                })
                              : null,
                            actionLabel(entry.label),
                          ],
                        },
                      );
                    }),
                  ],
                }),
              ],
            ),
          ])
        : null;

      return h(
        KozmosDensityScope,
        { density: "touch", asChild: true },
        {
          default: () => [
            h(
              "article",
              {
                class: cn(
                  poiResultCardClasses({
                    appearance,
                    sdk,
                    selected: result.selected,
                    featuredTab: tab?.kind === "featured",
                  }),
                  normalizeClass(className),
                ),
                "data-appearance": appearance,
                "data-presentation-style": props.presentationStyle,
                "data-available": available,
                "data-current-floor": onCurrentFloor || undefined,
                "data-featured": result.featured || undefined,
                "data-poi-id": poi.id,
                "data-selected": result.selected || undefined,
                id,
                ...rest,
              },
              [
                !sdk && appearance === "card" ? cornerTab : null,
                // `aria-current`, not `aria-pressed` (GAP-049): one result is
                // the current one, as LocationPin says of the same state.
                h(
                  "button",
                  {
                    "aria-controls": showActions ? actionsId : undefined,
                    "aria-describedby": describedBy,
                    "aria-expanded": offersActions ? showActions : undefined,
                    "aria-label": props.selectionLabel,
                    "aria-current": result.selected ? "location" : undefined,
                    class: POI_RESULT_SELECT_CLASS,
                    disabled: !available,
                    onClick: handleSelect,
                    type: "button",
                  },
                  [
                    h(
                      "span",
                      {
                        class: cn(
                          poiResultGridClasses({
                            sdk,
                            appearance,
                            hasTab: !!tab,
                            hasEnd,
                          }),
                        ),
                      },
                      [
                        sdk
                          ? h("span", { class: POI_RESULT_START_CLASS }, [
                              cornerTab,
                              wordsColumn,
                            ])
                          : wordsColumn,
                        !sdk || hasEnd ? trailing() : null,
                      ],
                    ),
                  ],
                ),
                result.languageNotListed === true
                  ? h(
                      "p",
                      {
                        id: languageNotListedId,
                        class: POI_RESULT_LANGUAGE_NOT_LISTED_CLASS,
                      },
                      props.languageNotListedLabel,
                    )
                  : null,
                // A sibling of the select button, never a child of it: a
                // button inside a button is invalid HTML.
                actionRow,
                !available && result.unavailableReason
                  ? h(
                      "p",
                      {
                        class: POI_RESULT_UNAVAILABLE_CLASS,
                        id: unavailableId,
                      },
                      result.unavailableReason,
                    )
                  : null,
              ],
            ),
          ],
        },
      );
    };
  },
});
