import { h, type VNode } from "vue";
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
} from "@kozmos-ds/icons/vue";
import {
  RAIL_WAYPOINT_ICON_CLASS,
  railWaypoints,
  routeTrackPlace,
} from "#kozmos-recipes";
import { KozmosDirectionIcon } from "../DirectionStep/DirectionStep";
import { KozmosProgressTrack } from "../Progress/Progress";
import type {
  KozmosProgressRange,
  KozmosProgressTrackAppearance,
  KozmosProgressTrackMotion,
  KozmosProgressTrackPositionMode,
} from "../Progress/types";
import type { KozmosRouteProgressWaypoint } from "./types";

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
 * The rail's route form, as React's `RouteTrack` draws it (decision 237): the
 * leg on KozmosProgressTrack, the next waypoint with its symbol, the rest
 * ahead as points, a passed one gone, a plain dot at each end, and the
 * visitor over all of them: the walking figure, its walk cycle turning while
 * they move, or the wheelchair, still, on a step-free route. Each look is
 * owned CSS, by its class; each place is the recipe's.
 */
export function routeTrack(track: {
  activeLeg: KozmosProgressRange | undefined;
  progress: number | null;
  appearance: KozmosProgressTrackAppearance;
  waypoints: readonly KozmosRouteProgressWaypoint[];
  activeWaypointId: string | undefined;
  positionMode: KozmosProgressTrackPositionMode;
  motion: KozmosProgressTrackMotion;
  traveller: "walking" | "wheelchair";
  moving: boolean;
}): VNode {
  const { activeLeg, progress, traveller } = track;
  const { next, rest } = railWaypoints(
    track.waypoints,
    progress,
    track.activeWaypointId,
    activeLeg?.start,
  );
  return h("div", { class: "kozmos-route-track", "aria-hidden": "true" }, [
    h("div", { class: "kozmos-route-track-axis" }, [
      h(KozmosProgressTrack, {
        activeRange: activeLeg,
        value: progress,
        appearance: track.appearance,
        positionMode: track.positionMode,
        motion: track.motion,
      }),
      h("span", {
        class: "kozmos-route-track-endpoint",
        style: routeTrackPlace(0),
      }),
      h("span", {
        class: "kozmos-route-track-endpoint",
        style: routeTrackPlace(1),
      }),
      rest.map((point) =>
        h("span", {
          key: point.id,
          "data-waypoint-id": point.id,
          class: "kozmos-route-track-point",
          style: routeTrackPlace(point.position),
        }),
      ),
      next
        ? h(
            "span",
            {
              key: next.id,
              "data-waypoint-id": next.id,
              class: "kozmos-route-track-waypoint",
              style: routeTrackPlace(next.position),
            },
            [
              h(KozmosDirectionIcon, {
                type: next.type,
                class: RAIL_WAYPOINT_ICON_CLASS,
              }),
            ],
          )
        : null,
      progress !== null
        ? h(
            "span",
            {
              "data-testid": "route-user-location",
              "data-position": progress,
              "data-traveller": traveller,
              "data-moving":
                track.moving && traveller === "walking" ? "" : undefined,
              class: "kozmos-route-track-location",
              style: routeTrackPlace(progress),
            },
            [
              traveller === "wheelchair"
                ? h(WheelchairAccessible, {
                    class: "kozmos-route-track-figure",
                  })
                : h("span", { class: "kozmos-route-track-walk" }, [
                    h(
                      "span",
                      { class: "kozmos-route-track-walk-strip" },
                      WALK.map((frame) => h(frame)),
                    ),
                  ]),
            ],
          )
        : null,
    ]),
  ]);
}
