import React from "react";
import { cn } from "../../utils";
import {
  RAIL_DISC_CLASS,
  RAIL_DISC_ICON_CLASS,
  RAIL_DISC_SYMBOL_STYLE,
  RAIL_TRACK_STYLE,
  RAIL_WALK_MS,
  RAIL_WAYPOINT_CLASS,
  RAIL_WAYPOINT_ICON_CLASS,
  ROUTE_RAIL_CLASS,
  railBarClass,
  railCompletedStyle,
  railDiscStyle,
  railDotStyle,
  railWalks,
  railWaypointStyle,
  routeRailAria,
  routeRailPosition,
  routeRailStyle,
  watchRailWidth,
} from "../../recipes/route-progress-rail";
import type { ProgressRange } from "../Progress/Progress";
import { RouteTrack } from "./RouteTrack";
import {
  validWaypoints,
  visibleWaypoints,
  type RouteProgressWaypoint,
} from "./waypoints";
export type { RouteProgressWaypoint } from "./waypoints";
import {
  DirectionIcon,
  type DirectionType,
} from "../DirectionStep/DirectionStep";
import { DensityScope } from "../../theme/DensityScope";

export interface RouteProgressRailProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Absolute route position, 0 to 1. With activeLeg, null/nonfinite/outside
   * that interval means unknown; static mode ignores it. Legacy calls clamp. */
  progress: number | null;
  /** Localized progress description, particularly when progress is unknown (null). */
  valueText?: string;
  /** Optional transition markers. Invalid/ambiguous IDs or positions are omitted. */
  waypoints?: readonly RouteProgressWaypoint[];
  /** Opt into a static completed segment. Unknown progress never paints completion. */
  showCompletedTrack?: boolean;
  /** Opt into distance-based route presentation. Host advances this interval explicitly,
   * atomically with waypoints and progress on reroute; omitting it retains the legacy step disc. */
  activeLeg?: ProgressRange;
  /**
   * The host's next transition: drawn as the next waypoint while it is still
   * ahead, otherwise the first waypoint ahead is. Disambiguates coincident
   * transitions; it never moves a waypoint.
   */
  activeWaypointId?: string;
  /** Gradient spans the selected static section, or journey start to the live position. */
  appearance?: "theme" | "gradient";
  /** Explicitly distinguish manual section selection from unavailable live positioning. */
  positionMode?: "static" | "live";
  /**
   * Opt-in directional flow, which also lets the walking figure's walk cycle
   * turn while the position moves; with none (the default) the figure stands
   * still. Set none for paused, unreliable or completed guidance.
   */
  motion?: "none" | "directional";
  /** The current manoeuvre, carried on the disc. */
  type: DirectionType;
  /**
   * Who the route form's marker shows (decision 237): the walking figure,
   * whose walk cycle turns while the position moves and motion is
   * directional, or, on a step-free
   * route, the wheelchair (the Accessible Icon), which stays still.
   */
  traveller?: "walking" | "wheelchair";
  /** What the rail is called to assistive technology: "Step 2 of 4". */
  label: string;
}

// Shared with @kozmos-ds/vue (recipes/route-progress-rail.ts).
export {
  ROUTE_PROGRESS_RAIL,
  clampProgress,
  discLeading,
} from "../../recipes/route-progress-rail";

/**
 * How far along the route the visitor is, as a rail: a dot where it starts,
 * a disc carrying the current manoeuvre's arrow that travels the track, a
 * dot where it ends. Assistive technology hears the label and the progress
 * as a percentage.
 */
const RouteProgressRail = React.forwardRef<
  HTMLDivElement,
  RouteProgressRailProps
>(
  (
    {
      className,
      style,
      progress,
      type,
      label,
      valueText,
      waypoints = [],
      showCompletedTrack = false,
      activeLeg,
      activeWaypointId,
      appearance = "theme",
      positionMode = "live",
      motion = "none",
      traveller = "walking",
      ...props
    },
    ref,
  ) => {
    const routeMode = activeLeg !== undefined;
    const still = routeMode && positionMode === "static";
    const [range, position] = routeRailPosition(
      progress,
      activeLeg,
      positionMode,
    );
    // The walk cycle turns only while the visitor moves: while the position
    // keeps changing, and for a moment after, so steps between fixes read as
    // one walk. A static or paused rail, no position, or motion none stands
    // still (the owner's ruling, 5 Dec 2026: the walk is directional motion).
    const [moving, setMoving] = React.useState(false);
    const previous = React.useRef(position);
    // Any change that is not a move (pausing, going static) stops the walk:
    // the effect's cleanup has cancelled the pending stop, so it must.
    React.useEffect(() => {
      const was = previous.current;
      previous.current = position;
      const walks = railWalks(was, position, positionMode, motion);
      setMoving(walks);
      if (!walks) return;
      const stop = window.setTimeout(() => setMoving(false), RAIL_WALK_MS);
      return () => window.clearTimeout(stop);
    }, [position, positionMode, motion]);
    const nodeRef = React.useRef<HTMLDivElement | null>(null);
    const [width, setWidth] = React.useState(0);
    const waypointDescription = React.useId();
    const valid = validWaypoints(waypoints);
    const setRef = React.useCallback(
      (node: HTMLDivElement | null) => {
        nodeRef.current = node;
        if (typeof ref === "function") ref(node);
        else if (ref) ref.current = node;
      },
      [ref],
    );
    // Only the step form thins its waypoints by width; the route form's
    // geometry is all CSS, so it never measures.
    React.useEffect(() => {
      const node = nodeRef.current;
      if (!node || routeMode) return;
      return watchRailWidth(node, setWidth);
    }, [routeMode]);
    return (
      <>
        {/* The SDK's touch geometry under any density (decision 89). */}
        <DensityScope density="touch" asChild>
          <div
            ref={setRef}
            {...routeRailAria(still, label, valueText, position)}
            className={cn(ROUTE_RAIL_CLASS, className)}
            style={{ ...routeRailStyle(routeMode), ...style }}
            {...props}
            aria-describedby={
              [
                props["aria-describedby"],
                valid.length > 0 && waypointDescription,
              ]
                .filter(Boolean)
                .join(" ") || undefined
            }
          >
            {routeMode ? (
              <RouteTrack
                activeLeg={range}
                activeWaypointId={activeWaypointId}
                progress={position}
                appearance={appearance}
                positionMode={positionMode}
                motion={motion}
                waypoints={valid}
                traveller={traveller}
                moving={moving}
              />
            ) : (
              <>
                <span
                  aria-hidden="true"
                  className={railBarClass(false)}
                  style={RAIL_TRACK_STYLE}
                />
                {showCompletedTrack && position !== null && position > 0 && (
                  <span
                    aria-hidden="true"
                    data-testid="route-completed-track"
                    className={railBarClass(true)}
                    style={railCompletedStyle(position)}
                  />
                )}
                <span
                  aria-hidden="true"
                  className={railBarClass(position !== null)}
                  style={railDotStyle(false)}
                />
                <span
                  aria-hidden="true"
                  className={railBarClass(false)}
                  style={railDotStyle(true)}
                />
                {visibleWaypoints(valid, width, position).map((point) => (
                  <span
                    key={point.id}
                    aria-hidden="true"
                    data-waypoint-id={point.id}
                    className={RAIL_WAYPOINT_CLASS}
                    style={railWaypointStyle(width, point.position)}
                  >
                    <DirectionIcon
                      type={point.type}
                      className={RAIL_WAYPOINT_ICON_CLASS}
                    />
                  </span>
                ))}
                {position !== null && (
                  <span
                    aria-hidden="true"
                    data-testid="route-progress-disc"
                    className={RAIL_DISC_CLASS}
                    style={railDiscStyle(position)}
                  >
                    <span style={RAIL_DISC_SYMBOL_STYLE}>
                      <DirectionIcon
                        type={type}
                        className={RAIL_DISC_ICON_CLASS}
                      />
                    </span>
                  </span>
                )}
              </>
            )}
          </div>
        </DensityScope>
        {valid.length > 0 && (
          <span id={waypointDescription} hidden>
            {valid.map((point) => point.label).join("; ")}
          </span>
        )}
      </>
    );
  },
);
RouteProgressRail.displayName = "RouteProgressRail";

export { RouteProgressRail };
