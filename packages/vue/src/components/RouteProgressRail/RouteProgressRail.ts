import {
  defineComponent,
  h,
  normalizeClass,
  ref,
  useId,
  watch,
  watchEffect,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue";
import type { DirectionKind } from "@kozmos-ds/product-contracts";
import {
  cn,
  RAIL_DISC_CLASS,
  RAIL_DISC_ICON_CLASS,
  RAIL_DISC_SYMBOL_STYLE,
  RAIL_TRACK_STYLE,
  RAIL_WALK_MS,
  RAIL_WAYPOINT_CLASS,
  RAIL_WAYPOINT_ICON_CLASS,
  railBarClass,
  railCompletedStyle,
  railDiscStyle,
  railDotStyle,
  railWalks,
  railWaypointStyle,
  ROUTE_RAIL_CLASS,
  routeRailAria,
  routeRailPosition,
  routeRailStyle,
  validWaypoints,
  visibleWaypoints,
  watchRailWidth,
} from "#kozmos-recipes";
import { KozmosDensityScope } from "../DensityScope/DensityScope";
import { KozmosDirectionIcon } from "../DirectionStep/DirectionStep";
import type {
  KozmosProgressRange,
  KozmosProgressTrackAppearance,
  KozmosProgressTrackMotion,
  KozmosProgressTrackPositionMode,
} from "../Progress/types";
import { styleAttribute } from "../style";
import { routeTrack } from "./routeTrack";
import type { KozmosRouteProgressWaypoint } from "./types";

/**
 * Vue's counterpart of React's RouteProgressRail: how far along the route the
 * visitor is, as a rail. It draws the elements React's draws from the same
 * recipe (`recipes/route-progress-rail.ts`), under a touch
 * KozmosDensityScope (decision 89). Two forms: without `activeLeg`, a disc
 * carrying the current manoeuvre's symbol that travels between two dots,
 * with the waypoints there is room for at the rail's width; with it, the
 * route form (decision 237), the active leg on the whole route, the next
 * waypoint with its symbol, the rest as points and the visitor as a figure,
 * which walks while the position moves and `motion` is directional.
 *
 * Assistive technology hears the label and the progress as a percentage, or
 * `valueText` in the product's words; a static rail is an image of the
 * selected section, never progress. Every valid waypoint's label describes
 * it, whatever is drawn, from a hidden line beside the rail. Attributes land
 * on the rail; an app's `aria-describedby` is kept, first.
 *
 * React's `children` is never drawn (its own children replace them), so the
 * default slot is declared and not drawn, as React's is.
 */
export const KozmosRouteProgressRail = defineComponent({
  name: "KozmosRouteProgressRail",
  inheritAttrs: false,
  props: {
    /**
     * Absolute route position, 0 to 1. With `activeLeg`, null, nonfinite and
     * outside that interval mean unknown; static mode ignores it. Without,
     * it is clamped.
     */
    progress: {
      type: [Number, null] as PropType<number | null>,
      required: true,
    },
    /** Localized progress description, particularly when progress is unknown (null). */
    valueText: { type: String, default: undefined },
    /** Optional transition markers. Invalid or ambiguous IDs and positions are omitted. */
    waypoints: {
      type: Array as PropType<readonly KozmosRouteProgressWaypoint[]>,
      default: () => [],
    },
    /** Opt into a static completed segment. Unknown progress never paints completion. */
    showCompletedTrack: { type: Boolean, default: false },
    /**
     * Opt into distance-based route presentation. The product advances this
     * interval explicitly, with waypoints and progress on reroute; without it
     * the rail is the step form's disc.
     */
    activeLeg: {
      type: Object as PropType<KozmosProgressRange>,
      default: undefined,
    },
    /**
     * The product's next transition: drawn as the next waypoint while it is
     * still ahead, otherwise the first waypoint ahead is. Disambiguates
     * coincident transitions; it never moves a waypoint.
     */
    activeWaypointId: { type: String, default: undefined },
    /** Gradient spans the selected static section, or journey start to the live position. */
    appearance: {
      type: String as PropType<KozmosProgressTrackAppearance>,
      default: "theme",
    },
    /** Explicitly distinguish manual section selection from unavailable live positioning. */
    positionMode: {
      type: String as PropType<KozmosProgressTrackPositionMode>,
      default: "live",
    },
    /**
     * Opt-in directional flow, which also lets the walking figure's walk
     * cycle turn while the position moves; with none (the default) the figure
     * stands still. Set none for paused, unreliable or completed guidance.
     */
    motion: {
      type: String as PropType<KozmosProgressTrackMotion>,
      default: "none",
    },
    /** The current manoeuvre, carried on the disc. */
    type: { type: String as PropType<DirectionKind>, required: true },
    /**
     * Who the route form's marker shows (decision 237): the walking figure,
     * or, on a step-free route, the wheelchair (the Accessible Icon), which
     * stays still.
     */
    traveller: {
      type: String as PropType<"walking" | "wheelchair">,
      default: "walking",
    },
    /** What the rail is called to assistive technology: "Step 2 of 4". */
    label: { type: String, required: true },
  },
  slots: Object as SlotsType<{ default?: () => VNode[] }>,
  setup(props, { attrs }) {
    const descriptionId = useId();
    const place = () =>
      routeRailPosition(props.progress, props.activeLeg, props.positionMode);

    // The walk cycle turns only while the visitor moves: while the position
    // keeps changing, and for a moment after, so steps between fixes read as
    // one walk. Any change that is not a move (pausing, going static, losing
    // the position) stops it.
    const moving = ref(false);
    let was = place()[1];
    watch(
      [() => place()[1], () => props.positionMode, () => props.motion],
      ([position, positionMode, motion], _, onCleanup) => {
        const walks = railWalks(was, position, positionMode, motion);
        was = position;
        moving.value = walks;
        if (!walks) return;
        const stop = window.setTimeout(
          () => (moving.value = false),
          RAIL_WALK_MS,
        );
        onCleanup(() => window.clearTimeout(stop));
      },
    );

    // Only the step form thins its waypoints by width; the route form's
    // geometry is all CSS, so it never measures. Post, so the rail is in the
    // page; on the server it never runs.
    const rail = ref<HTMLElement | null>(null);
    const width = ref(0);
    watchEffect(
      (onCleanup) => {
        if (!rail.value || props.activeLeg !== undefined) return;
        onCleanup(watchRailWidth(rail.value, (w) => (width.value = w)));
      },
      { flush: "post" },
    );

    const stepForm = (
      position: number | null,
      valid: KozmosRouteProgressWaypoint[],
    ) => [
      h("span", {
        "aria-hidden": "true",
        class: railBarClass(false),
        style: RAIL_TRACK_STYLE,
      }),
      props.showCompletedTrack && position !== null && position > 0
        ? h("span", {
            "aria-hidden": "true",
            "data-testid": "route-completed-track",
            class: railBarClass(true),
            style: railCompletedStyle(position),
          })
        : null,
      h("span", {
        "aria-hidden": "true",
        class: railBarClass(position !== null),
        style: railDotStyle(false),
      }),
      h("span", {
        "aria-hidden": "true",
        class: railBarClass(false),
        style: railDotStyle(true),
      }),
      visibleWaypoints(valid, width.value, position).map((point) =>
        h(
          "span",
          {
            key: point.id,
            "aria-hidden": "true",
            "data-waypoint-id": point.id,
            class: RAIL_WAYPOINT_CLASS,
            style: railWaypointStyle(width.value, point.position),
          },
          [
            h(KozmosDirectionIcon, {
              type: point.type,
              class: RAIL_WAYPOINT_ICON_CLASS,
            }),
          ],
        ),
      ),
      position !== null
        ? h(
            "span",
            {
              "aria-hidden": "true",
              "data-testid": "route-progress-disc",
              class: RAIL_DISC_CLASS,
              style: railDiscStyle(position),
            },
            [
              h("span", { style: RAIL_DISC_SYMBOL_STYLE }, [
                h(KozmosDirectionIcon, {
                  type: props.type,
                  class: RAIL_DISC_ICON_CLASS,
                }),
              ]),
            ],
          )
        : null,
    ];

    return () => {
      const { class: className, style, ...rest } = attrs;
      const routeMode = props.activeLeg !== undefined;
      const [activeLeg, position] = place();
      const valid = validWaypoints(props.waypoints);
      return [
        h(KozmosDensityScope, { density: "touch", asChild: true }, () => [
          h(
            "div",
            {
              ref: rail,
              ...routeRailAria(
                routeMode && props.positionMode === "static",
                props.label,
                props.valueText,
                position,
              ),
              class: cn(ROUTE_RAIL_CLASS, normalizeClass(className)),
              ...styleAttribute(routeRailStyle(routeMode), style),
              ...rest,
              // The app's own description, then the waypoints'.
              "aria-describedby":
                [attrs["aria-describedby"], valid.length > 0 && descriptionId]
                  .filter(Boolean)
                  .join(" ") || undefined,
            },
            routeMode
              ? [
                  routeTrack({
                    activeLeg,
                    progress: position,
                    appearance: props.appearance,
                    waypoints: valid,
                    activeWaypointId: props.activeWaypointId,
                    positionMode: props.positionMode,
                    motion: props.motion,
                    traveller: props.traveller,
                    moving: moving.value,
                  }),
                ]
              : stepForm(position, valid),
          ),
        ]),
        valid.length > 0
          ? h(
              "span",
              { id: descriptionId, hidden: true },
              valid.map((point) => point.label).join("; "),
            )
          : null,
      ];
    };
  },
});
