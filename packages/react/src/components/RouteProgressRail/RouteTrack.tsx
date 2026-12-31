import {
  WalkCycle1,
  WalkCycle2,
  WalkCycle3,
  WalkCycle4,
  WalkCycle5,
  WalkCycle6,
  WalkCycle7,
  WalkCycle8,
  WheelchairAccessible,
} from "@kozmos-ds/icons";
import { ProgressTrack, type ProgressRange } from "../Progress/Progress";
import { DirectionIcon } from "../DirectionStep/DirectionStep";
import {
  RAIL_WAYPOINT_ICON_CLASS,
  routeTrackPlace,
} from "../../recipes/route-progress-rail";
import { railWaypoints, type RouteProgressWaypoint } from "./waypoints";

/** The walk cycle's eight frames, in order (decision 237). */
const WALK = [
  WalkCycle1,
  WalkCycle2,
  WalkCycle3,
  WalkCycle4,
  WalkCycle5,
  WalkCycle6,
  WalkCycle7,
  WalkCycle8,
];

/**
 * SDK layout only: the reusable Core track owns its rendering. Decision 237
 * (3 Dec 2026): the next waypoint carries its symbol, the rest ahead are
 * points, a passed one is gone, the bar ends in a plain dot, and the visitor
 * is a marker drawn over all of them: the walking figure, its walk cycle
 * turning while they move, or the wheelchair, still, in step-free.
 */
export function RouteTrack({
  activeLeg,
  progress,
  appearance,
  waypoints,
  activeWaypointId,
  positionMode,
  motion,
  traveller,
  moving,
}: {
  activeLeg?: ProgressRange;
  progress: number | null;
  appearance: "theme" | "gradient";
  waypoints: readonly RouteProgressWaypoint[];
  activeWaypointId?: string;
  positionMode: "static" | "live";
  motion: "none" | "directional";
  traveller: "walking" | "wheelchair";
  moving: boolean;
}) {
  const { next, rest } = railWaypoints(
    waypoints,
    progress,
    activeWaypointId,
    activeLeg?.start,
  );
  return (
    <div className="kozmos-route-track" aria-hidden="true">
      <div className="kozmos-route-track-axis">
        <ProgressTrack
          activeRange={activeLeg}
          value={progress}
          appearance={appearance}
          positionMode={positionMode}
          motion={motion}
        />
        <span
          className="kozmos-route-track-endpoint"
          style={routeTrackPlace(0)}
        />
        <span
          className="kozmos-route-track-endpoint"
          style={routeTrackPlace(1)}
        />
        {rest.map((point) => (
          <span
            key={point.id}
            data-waypoint-id={point.id}
            className="kozmos-route-track-point"
            style={routeTrackPlace(point.position)}
          />
        ))}
        {next && (
          <span
            key={next.id}
            data-waypoint-id={next.id}
            className="kozmos-route-track-waypoint"
            style={routeTrackPlace(next.position)}
          >
            <DirectionIcon
              type={next.type}
              className={RAIL_WAYPOINT_ICON_CLASS}
            />
          </span>
        )}
        {progress !== null && (
          <span
            data-testid="route-user-location"
            data-position={progress}
            data-traveller={traveller}
            data-moving={moving && traveller === "walking" ? "" : undefined}
            className="kozmos-route-track-location"
            style={routeTrackPlace(progress)}
          >
            {traveller === "wheelchair" ? (
              <WheelchairAccessible className="kozmos-route-track-figure" />
            ) : (
              <span className="kozmos-route-track-walk">
                <span className="kozmos-route-track-walk-strip">
                  {WALK.map((Frame, index) => (
                    <Frame key={index} />
                  ))}
                </span>
              </span>
            )}
          </span>
        )}
      </div>
    </div>
  );
}
