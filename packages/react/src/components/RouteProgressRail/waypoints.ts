import type { DirectionType } from "../DirectionStep/DirectionStep";

/** A host-owned transition; positions share the rail's distance/time basis. */
export interface RouteProgressWaypoint {
  id: string;
  position: number;
  type: DirectionType;
  /** Localized transport, destination floor and/or landmark description. */
  label: string;
}

export function validWaypoints(points: readonly RouteProgressWaypoint[]) {
  const counts = new Map<string, number>();
  points.forEach((point) =>
    counts.set(point.id, (counts.get(point.id) ?? 0) + 1),
  );
  return points
    .filter(
      (p) =>
        p.id.trim() &&
        p.label.trim() &&
        counts.get(p.id) === 1 &&
        Number.isFinite(p.position) &&
        p.position >= 0 &&
        p.position <= 1,
    )
    .sort((a, b) => a.position - b.position);
}

/** Deterministic visual thinning only: every valid label remains available to AT. */
export function visibleWaypoints(
  points: readonly RouteProgressWaypoint[],
  width: number,
  progress: number | null,
) {
  if (width < 54) return [];
  const travel = width - 54;
  let last = -Infinity;
  return validWaypoints(points).filter((point) => {
    const x = 27 + travel * point.position;
    const current = progress === null ? null : 27 + travel * progress;
    if ((current !== null && Math.abs(current - x) < 33) || x - last < 28)
      return false;
    last = x;
    return true;
  });
}

/** Route markers share one coordinate system. The active end gets first priority;
 * the location dot lives on a separate row and never hides a transition. */
export function visibleRouteWaypoints(
  points: readonly RouteProgressWaypoint[],
  width: number,
  activeEnd?: number,
  activeWaypointId?: string,
) {
  if (width < 24) return [];
  const travel = Math.max(0, width - 24);
  const selected: RouteProgressWaypoint[] = [];
  const sorted = validWaypoints(points).sort(
    (a, b) =>
      Number(b.position === activeEnd) * (b.id === activeWaypointId ? 2 : 1) -
      Number(a.position === activeEnd) * (a.id === activeWaypointId ? 2 : 1),
  );
  for (const point of sorted) {
    if (
      selected.every(
        (other) => Math.abs(point.position - other.position) * travel >= 28,
      )
    )
      selected.push(point);
  }
  return selected.sort((a, b) => a.position - b.position);
}

/**
 * What the route rail draws of its waypoints (decision 237, 3 Dec 2026): the
 * next one with its symbol, the rest ahead as points, none it has passed, and
 * no destination on the bar, which ends in a plain dot. The next is the host's
 * active waypoint when it names one still ahead, otherwise the first ahead; a
 * waypoint the position is at is still ahead, and the marker draws over it.
 * The bar's ends are plain dots, so a waypoint at the start or the end is
 * never drawn there.
 * With no position, every waypoint is ahead. Every valid label stays
 * available to assistive technology whatever is drawn.
 */
export function railWaypoints(
  points: readonly RouteProgressWaypoint[],
  progress: number | null,
  activeWaypointId?: string,
) {
  const ahead = validWaypoints(points).filter(
    (point) =>
      point.position > 0 &&
      point.position < 1 &&
      (progress === null || point.position >= progress),
  );
  const next =
    ahead.find((point) => point.id === activeWaypointId) ?? ahead[0] ?? null;
  return { next, rest: ahead.filter((point) => point !== next) };
}
