import type { DirectionKind } from "@kozmos-ds/product-contracts";
import { isProgressSpan, type ProgressSpan } from "./progress";

/**
 * RouteProgressRail's recipe: where the visitor is on it, which waypoints it
 * draws, what it says, when the figure walks, and its classes and places, for
 * every framework that draws one. React's `RouteProgressRail` and Vue's
 * `KozmosRouteProgressRail` draw from it. Two forms: the step form (without
 * `activeLeg`), a disc that travels between two dots, and the route form,
 * whose geometry is owned CSS. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The step form's geometry in pixels (without activeLeg): the end dots, the
 * travelling disc, the track. The route form's lives in the stylesheet. */
export const ROUTE_PROGRESS_RAIL = { dot: 10, disc: 34, track: 6 } as const;

export function clampProgress(progress: number) {
  return Number.isFinite(progress) ? Math.min(Math.max(progress, 0), 1) : 0;
}

/** The end dots' width and the disc's, less of a rail too narrow for them. */
const DOT = "min(10px, 20%)";
const DISC = "min(34px, 60%)";
/** What a progress moves by: the rail less its two dots and the disc. */
const travel = (progress: number) =>
  `max(0px, 100% - min(20px, 40%) - ${DISC}) * ${progress}`;

/**
 * Where the disc's leading edge sits for a progress, as a CSS length: from
 * just after the start dot to just before the end dot.
 */
export function discLeading(progress: number) {
  return `calc(${DOT} + ${travel(clampProgress(progress))})`;
}

/** A waypoint, as the host names it: React's and Vue's `RouteProgressWaypoint`. */
interface Waypoint {
  id: string;
  position: number;
  type: DirectionKind;
  label: string;
}

export function validWaypoints<Point extends Waypoint>(
  points: readonly Point[],
): Point[] {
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
export function visibleWaypoints<Point extends Waypoint>(
  points: readonly Point[],
  width: number,
  progress: number | null,
): Point[] {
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

/**
 * What the route rail draws of its waypoints (decision 237, 3 Dec 2026): the
 * next one with its symbol, the rest ahead as points, none it has passed, and
 * no destination on the bar, which ends in a plain dot. The next is the host's
 * active waypoint when it names one still ahead, otherwise the first ahead; a
 * waypoint the position is at is still ahead, and the marker draws over it.
 * The bar's ends are plain dots, so a waypoint at the start or the end is
 * never drawn there.
 * With no position, the waypoints up to the active leg's start
 * (`passedThrough`) are passed, since the visitor took them to reach the leg,
 * and the rest are ahead; with no leg either, every waypoint is ahead. Every
 * valid label stays available to assistive technology whatever is drawn.
 */
export function railWaypoints<Point extends Waypoint>(
  points: readonly Point[],
  progress: number | null,
  activeWaypointId?: string,
  passedThrough?: number,
): { next: Point | null; rest: Point[] } {
  const ahead = validWaypoints(points).filter(
    (point) =>
      point.position > 0 &&
      point.position < 1 &&
      (progress !== null
        ? point.position >= progress
        : passedThrough === undefined || point.position > passedThrough),
  );
  const next =
    ahead.find((point) => point.id === activeWaypointId) ?? ahead[0] ?? null;
  return { next, rest: ahead.filter((point) => point !== next) };
}

/**
 * The leg a rail draws and where the visitor is on it: the active leg when it
 * is one a track draws, and the position, null where there is none. The step
 * form clamps what it is given; the route form never moves a visitor it was
 * not told of, so live progress outside the leg, and a static rail, have none.
 * A tuple, so React's bundle carries no property names for it.
 */
export function routeRailPosition<Leg extends ProgressSpan>(
  progress: number | null,
  activeLeg: Leg | undefined,
  positionMode: "static" | "live",
): [leg: Leg | undefined, position: number | null] {
  const leg = isProgressSpan(activeLeg) ? activeLeg : undefined;
  if (activeLeg === undefined)
    return [leg, progress === null ? null : clampProgress(progress)];
  return [
    leg,
    positionMode === "live" &&
    leg &&
    progress !== null &&
    Number.isFinite(progress) &&
    progress >= leg.start &&
    progress <= leg.end
      ? progress
      : null,
  ];
}

/**
 * Whether a change is a step of the walk (decision 237; the owner's ruling, 5
 * Dec 2026: the walk is directional motion): a live position that was known,
 * is known and moved. Pausing, going static or losing the position is none.
 */
export const railWalks = (
  was: number | null,
  position: number | null,
  positionMode: "static" | "live",
  motion: "none" | "directional",
): boolean =>
  was !== position &&
  was !== null &&
  position !== null &&
  positionMode === "live" &&
  motion !== "none";

/** How long the walk goes on after a step, so steps between fixes read as one. */
export const RAIL_WALK_MS = 1200;

/**
 * Tells `measured` the step form's width, now and as it changes, for the
 * waypoints it has room for. Returns what stops it. The route form's geometry
 * is all CSS, so it never measures.
 */
export function watchRailWidth(
  rail: HTMLElement,
  measured: (width: number) => void,
): () => void {
  const measure = () => measured(rail.clientWidth);
  measure();
  if (typeof ResizeObserver === "undefined") {
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }
  const observer = new ResizeObserver(measure);
  observer.observe(rail);
  return () => observer.disconnect();
}

/**
 * The rail's role, name and value: a progressbar, whose value is unknown when
 * the position is, or an image of the selected section (`still`: the route
 * form, static), which says no progress. An app's own attributes follow it.
 */
export const routeRailAria = (
  still: boolean,
  label: string,
  valueText: string | undefined,
  position: number | null,
) => ({
  role: still ? "img" : "progressbar",
  "aria-label": still && valueText ? `${label}: ${valueText}` : label,
  "aria-valuemin": still ? undefined : 0,
  "aria-valuemax": still ? undefined : 100,
  "aria-valuenow": position === null ? undefined : Math.round(position * 100),
  "aria-valuetext": still ? undefined : valueText,
});

/** The rail, before a caller's classes, and its height in each form. */
export const ROUTE_RAIL_CLASS = "kozmos-route-rail relative w-full";
export const routeRailStyle = (route: boolean) => ({
  height: route ? "48px" : "34px",
});

/* The step form. */

const MIDDLE = "absolute top-1/2 -translate-y-1/2";
const CENTRED = `${MIDDLE} flex items-center justify-center rounded-pill`;

/** The track, the part of it that is done, and the end dots: grey, or the theme's. */
export const railBarClass = (done: boolean): string =>
  `${MIDDLE} rounded-pill ${done ? "bg-primary" : "bg-muted"}`;
export const RAIL_TRACK_STYLE = { insetInline: DOT, height: "6px" };
export const railCompletedStyle = (progress: number) => ({
  insetInlineStart: DOT,
  height: "6px",
  width: `calc(min(17px, 30%) + ${travel(progress)})`,
});
export const railDotStyle = (end: boolean) => ({
  [end ? "insetInlineEnd" : "insetInlineStart"]: "0",
  width: DOT,
  aspectRatio: "1",
});
/** A waypoint's mark: 24, its symbol 16. */
export const RAIL_WAYPOINT_CLASS = `${CENTRED} bg-muted text-foreground border border-border`;
export const RAIL_WAYPOINT_ICON_CLASS = "h-4 w-4";
export const railWaypointStyle = (width: number, position: number) => ({
  insetInlineStart: `${15 + Math.max(0, width - 54) * position}px`,
  width: "24px",
  height: "24px",
});
/** The disc that carries the manoeuvre's symbol, half its own size. */
export const RAIL_DISC_CLASS = `${CENTRED} bg-primary text-primary-foreground`;
export const railDiscStyle = (progress: number) => ({
  insetInlineStart: discLeading(progress),
  width: DISC,
  aspectRatio: "1",
});
export const RAIL_DISC_SYMBOL_STYLE = {
  width: "50%",
  height: "50%",
  maxWidth: "16px",
  maxHeight: "16px",
};
export const RAIL_DISC_ICON_CLASS = "h-full w-full";

/* The route form (decision 237): each thing's look is owned CSS, by its class
 * (`.kozmos-route-track…`), and its place is here. */

/** A place on the axis, 0 to 1 from its start in the reading direction. */
export const routeTrackPlace = (position: number) => ({
  insetInlineStart: `${position * 100}%`,
});
