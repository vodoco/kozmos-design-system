import {
  defineComponent,
  h,
  normalizeClass,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { LiveStatusPresentation } from "@kozmos-ds/product-contracts";
import {
  NavigationPointer01 as Navigation,
  XClose,
} from "@kozmos-ds/icons/vue";
import {
  cn,
  DIRECTION_SYMBOL_CLASS,
  LIVE_STATUS_CLASS,
  liveStatusText,
  ROUTE_SETUP_CLOSE_CLASS,
  ROUTE_SETUP_CLOSE_EMOTION,
  ROUTE_SETUP_CLOSE_ICON_SIZE,
  ROUTE_SETUP_CLOSE_VARIANT,
  ROUTE_SUMMARY_ACTIONS_CLASS,
  ROUTE_SUMMARY_ARRIVAL_CLASS,
  ROUTE_SUMMARY_BAR_END_CLASS,
  ROUTE_SUMMARY_DISTANCE_CLASS,
  ROUTE_SUMMARY_DURATION_CLASS,
  ROUTE_SUMMARY_END_CLASS,
  ROUTE_SUMMARY_ESTIMATE_CLASS,
  ROUTE_SUMMARY_ETA_CLASS,
  ROUTE_SUMMARY_ICON_CLASS,
  ROUTE_SUMMARY_LOCATION_CLASS,
  ROUTE_SUMMARY_NAME_ROOM_CLASS,
  ROUTE_SUMMARY_START_CLASS,
  ROUTE_SUMMARY_STATS_CLASS,
  ROUTE_SUMMARY_STATUS_CLASS,
  routeSummaryEstimateClass,
  routeSummaryHeadClass,
  routeSummaryNavigationClass,
  routeSummaryRowClass,
  routeSummaryTitleClass,
  routeSummaryWordsClass,
} from "#kozmos-recipes";
import { KozmosButton } from "../Button/Button";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { drawn } from "../drawn";
import { useListens } from "../FieldWrapper/fieldModel";
import { KozmosIconButton } from "../IconButton/IconButton";
import { KozmosDestinationImage } from "../shared/destinationImage";
import { injectMapShellPanel } from "../shared/mapShell";
import type { KozmosSurfaceVariant } from "../Surface/types";

/**
 * Vue's counterpart of React's RouteSummary: the route's summary, in one of
 * two layouts, drawn as React's draws them from the same recipe
 * (`recipes/route-summary.ts`) under a touch KozmosDensityScope (decision
 * 89). End is drawn only while something listens for `end-route`.
 *
 * Without `destination`, the estimate: the time over the distance beside the
 * transport's symbol, 24 in a box of 32 with no circle behind it (decision
 * 315), End as an icon in the middle of the card's height while `state` is
 * active (decision 314), and Start in its place, on a row of its own, in the
 * preview, while something listens for `start-navigation`.
 *
 * With `destination`, the navigation layout: the destination's name with End
 * beside it, or a close while something listens for `close` and nothing for
 * `end-route` (decision 338), its live status (decision 241) and its place under it, the time,
 * distance and arrival on one row, the product's `#progress` below, a
 * KozmosRouteProgressRail in the products, and the journey's `#actions` after
 * it, in equal columns. In the map shell's panel it is hosted, with no
 * surface, corner, shadow or padding of its own, unless `presentation` says
 * otherwise (decision 43). Attributes land on the summary.
 *
 * React's `children` is never drawn (its own children replace them), so the
 * default slot is declared and not drawn, as React's is.
 */
export const KozmosRouteSummary = defineComponent({
  name: "KozmosRouteSummary",
  inheritAttrs: false,
  props: {
    /** The distance: under the time in the estimate, beside it in the navigation layout. */
    distanceText: { type: String, default: undefined },
    /** What the summary sits on: solid by default, glass where the product asks for it. */
    surface: {
      type: String as PropType<KozmosSurfaceVariant>,
      default: "solid",
    },

    /** The estimate's time. */
    etaText: { type: String, default: undefined },
    /** The estimate's state: End while active, Start in the preview. */
    state: {
      type: String as PropType<"preview" | "active">,
      default: "active",
    },
    /** Names the estimate's End, an icon. */
    endRouteLabel: { type: String, default: "End route" },
    startNavigationLabel: { type: String, default: "Start navigation" },

    /** The destination's name; with it the summary is the navigation layout. */
    destination: { type: String, default: undefined },
    /** The place's line under the destination, muted: "Store · Level 1 · Harbour Point Mall". */
    locationText: { type: String, default: undefined },
    /**
     * The destination's live status (decision 241, GAP-349), on the line
     * under its name, before `locationText`: its words in its emotion, and
     * out of date grey with its time, "Busy · As of 09:36". The place's
     * `POIPresentation.liveStatus`, passed as it is. Absent, as once it has
     * expired, nothing is drawn.
     */
    destinationStatus: {
      type: Object as PropType<LiveStatusPresentation>,
      default: undefined,
    },
    /** Localized remaining estimate; omitted when the product cannot provide one. */
    durationText: { type: String, default: undefined },
    /** Decorative destination image; a failure leaves a map pin of its size. */
    destinationImage: { type: String, default: undefined },
    /**
     * Hosted content has no independent surface, radius, shadow or outer
     * padding. Unset, it is hosted in the map shell's panel and standalone
     * anywhere else (decision 43).
     */
    presentation: {
      type: String as PropType<"standalone" | "hosted">,
      default: undefined,
    },
    arrivalText: { type: String, default: undefined },
    endLabel: { type: String, default: "End" },
    /** Names the navigation layout's close. */
    closeLabel: { type: String, default: "Close directions" },
  },
  emits: {
    /** React's onEndRoute: End. Listened for, it is drawn; the route preview leaves it out. */
    endRoute: () => true,
    /**
     * React's onClose: a close in End's place, for a route shown where there
     * is no live position, so no walk to end (decision 338). Listened for, it
     * is drawn, unless End is.
     */
    close: () => true,
    /** React's onStartNavigation: the preview's Start. Listened for, it is drawn. */
    startNavigation: () => true,
  },
  slots: Object as SlotsType<{
    /**
     * How the route is travelled, before the estimate's time: an icon, drawn
     * 24 in the theme's primary whatever its own classes say.
     */
    transportModeIcon?: () => VNode[];
    /** Under the navigation layout's figures: KozmosRouteProgressRail, in the products. */
    progress?: () => VNode[];
    /**
     * After the progress: the journey's actions, Previous and Next in static
     * wayfinding, Go and Details in the route preview, in equal columns in
     * reading order. A KozmosButton here grows to two lines rather than
     * overflow, keeps its 44px, and reads unavailable through
     * `aria-disabled="true"`. The product owns what they do, when they are
     * unavailable, and announcing the new step.
     */
    actions?: () => VNode[];
    default?: () => VNode[];
  }>,
  setup(props, { attrs, emit, slots }) {
    const inShellPanel = injectMapShellPanel();
    const listensForEnd = useListens("onEndRoute");
    const listensForClose = useListens("onClose");
    const listensForStart = useListens("onStartNavigation");
    const end = () => emit("endRoute");

    /** The destination's name with what stands under it, and End. */
    const head = (
      destination: string,
      hosted: boolean,
      ends: boolean,
      closes: boolean,
    ) => {
      const { destinationImage, locationText } = props;
      const status = liveStatusText(props.destinationStatus);
      // A line under the name: the destination's live status, its place, or both.
      const underName = Boolean(locationText || status);
      const corner = (ends || closes) && !hosted;
      const heading = h(
        "h2",
        { class: routeSummaryTitleClass(corner, !underName) },
        destination,
      );
      return h(
        "div",
        { class: routeSummaryHeadClass(hosted, corner, closes) },
        [
          destinationImage
            ? h(KozmosDestinationImage, {
                key: destinationImage,
                src: destinationImage,
              })
            : null,
          underName
            ? h("div", { class: ROUTE_SUMMARY_NAME_ROOM_CLASS }, [
                heading,
                status
                  ? h(
                      "p",
                      {
                        class: cn(
                          LIVE_STATUS_CLASS,
                          ROUTE_SUMMARY_STATUS_CLASS,
                        ),
                        "data-tone": status.tone,
                      },
                      status.text,
                    )
                  : null,
                locationText
                  ? h(
                      "p",
                      { class: ROUTE_SUMMARY_LOCATION_CLASS },
                      locationText,
                    )
                  : null,
              ])
            : heading,
          ends
            ? h(
                KozmosButton,
                {
                  type: "button",
                  variant: "outline",
                  emotion: "danger",
                  size: "sm",
                  class: ROUTE_SUMMARY_END_CLASS,
                  onClick: end,
                },
                () => props.endLabel,
              )
            : null,
          closes
            ? h(
                KozmosIconButton,
                {
                  type: "button",
                  class: ROUTE_SETUP_CLOSE_CLASS,
                  variant: ROUTE_SETUP_CLOSE_VARIANT,
                  emotion: ROUTE_SETUP_CLOSE_EMOTION,
                  "aria-label": props.closeLabel,
                  onClick: () => emit("close"),
                },
                () =>
                  h(XClose, {
                    "aria-hidden": "true",
                    size: ROUTE_SETUP_CLOSE_ICON_SIZE,
                  }),
              )
            : null,
        ],
      );
    };

    const navigation = (destination: string) => {
      const { class: className, ...rest } = attrs;
      const { durationText, distanceText, arrivalText } = props;
      const presentation =
        props.presentation ?? (inShellPanel.value ? "hosted" : "standalone");
      const hosted = presentation === "hosted";
      const ends = listensForEnd();
      const closes = !ends && listensForClose();
      const actions = drawn(slots.actions?.());
      return h(
        "div",
        {
          class: cn(
            routeSummaryNavigationClass(props.surface, hosted, ends || closes),
            normalizeClass(className),
          ),
          ...rest,
          "data-presentation": presentation,
        },
        [
          head(destination, hosted, ends, closes),
          durationText || distanceText || arrivalText
            ? h("p", { class: ROUTE_SUMMARY_STATS_CLASS }, [
                durationText
                  ? h(
                      "span",
                      { class: ROUTE_SUMMARY_DURATION_CLASS },
                      durationText,
                    )
                  : null,
                distanceText ? h("span", distanceText) : null,
                arrivalText
                  ? h(
                      "span",
                      { class: ROUTE_SUMMARY_ARRIVAL_CLASS },
                      arrivalText,
                    )
                  : null,
              ])
            : null,
          slots.progress?.(),
          actions
            ? h("div", { class: ROUTE_SUMMARY_ACTIONS_CLASS }, actions)
            : null,
        ],
      );
    };

    const estimate = () => {
      const { class: className, ...rest } = attrs;
      const active = props.state === "active";
      const ends = active && listensForEnd();
      const icon = drawn(slots.transportModeIcon?.());
      return h(
        "div",
        {
          class: cn(
            routeSummaryEstimateClass(props.surface, ends, !!icon),
            normalizeClass(className),
          ),
          ...rest,
        },
        [
          h("div", { class: routeSummaryRowClass(ends) }, [
            h("div", { class: routeSummaryWordsClass(ends) }, [
              icon ? h("div", { class: DIRECTION_SYMBOL_CLASS }, icon) : null,
              h("div", { class: ROUTE_SUMMARY_ESTIMATE_CLASS }, [
                h("span", { class: ROUTE_SUMMARY_ETA_CLASS }, props.etaText),
                h(
                  "span",
                  { class: ROUTE_SUMMARY_DISTANCE_CLASS },
                  props.distanceText,
                ),
              ]),
            ]),
            ends
              ? h(
                  KozmosButton,
                  {
                    type: "button",
                    variant: "destructive",
                    size: "icon",
                    class: ROUTE_SUMMARY_BAR_END_CLASS,
                    onClick: end,
                    "aria-label": props.endRouteLabel,
                  },
                  () =>
                    h(XClose, {
                      "aria-hidden": "true",
                      class: ROUTE_SUMMARY_ICON_CLASS,
                    }),
                )
              : null,
          ]),
          props.state === "preview" && listensForStart()
            ? h(
                KozmosButton,
                {
                  type: "button",
                  size: "lg",
                  class: ROUTE_SUMMARY_START_CLASS,
                  onClick: () => emit("startNavigation"),
                },
                () => [
                  h(Navigation, {
                    "aria-hidden": "true",
                    class: ROUTE_SUMMARY_ICON_CLASS,
                  }),
                  props.startNavigationLabel,
                ],
              )
            : null,
        ],
      );
    };

    return () =>
      h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
        props.destination === undefined
          ? estimate()
          : navigation(props.destination),
      ]);
  },
});
