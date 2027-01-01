import { LocationPin, UserLocationMarker } from "@kozmos-ds/react";
import type { AdaptiveMapLayoutSnapshot } from "@kozmos-ds/react";
import { ElevatorUpAndDown, MarkerPin01, StairsUp } from "@kozmos-ds/icons";
import {
  KIOSK,
  PLAN,
  places,
  rooms,
  STAIRS,
  type Level,
  type Place,
  type Point,
  type Way,
} from "./kioskPlan";

/** How many of the page's pixels a kiosk's is: the map is in the page's. */
const KIOSK_SIZE = 1.8;

/** The map's colours: the product's, mixed from Kozmos's so they follow the theme. */
const PAPER = "var(--primitives-colors-background-0)";
const mixed = (colour: string, share: number) =>
  `color-mix(in srgb, ${colour} ${share}%, ${PAPER})`;
const ROOMS = ["navy", "blue", "orange", "green", "pink", "navy", "navy"].map(
  (colour) => mixed(`var(--semantics-category-accent-${colour})`, 9),
);
const OUTSIDE = "var(--primitives-colors-background-100)";
const WALL = "var(--primitives-colors-background-200)";
const ROUTE = "var(--primitives-colors-theme-500)";

export interface KioskMapProps {
  size: { width: number; height: number };
  /** What the shell's card and controls cover, as `onCollisionInsetsChange` gives it. */
  insets: AdaptiveMapLayoutSnapshot["collisionInsets"];
  level: Level;
  /** The places with a pin, numbered when there are several. */
  pinned: Place[];
  chosen?: Place;
  way?: Way;
  onPin: (placeId: string) => void;
  onMap: () => void;
}

/**
 * The example's map: an SVG of the plan, moved so that what matters is in the
 * room the card leaves. A product gives the shell its own map engine here.
 */
export function KioskMap({
  size,
  insets,
  level,
  pinned,
  chosen,
  way,
  onPin,
  onMap,
}: KioskMapProps) {
  const line = way?.lines[level] ?? [];
  const inView: Point[] = way
    ? line
    : chosen
      ? [chosen.at]
      : pinned.length
        ? [
            KIOSK,
            ...pinned.filter((each) => each.level === level).map((p) => p.at),
          ]
        : [
            [60, 230],
            // As much of the ground floor as there is room for.
            [size.width > size.height ? 1500 : 1020, 690],
          ];
  const xs = inView.map(([x]) => x);
  const ys = inView.map(([, y]) => y);
  const room = {
    width: size.width - insets.left - insets.right,
    height: size.height - insets.top - insets.bottom,
  };
  const middle = [
    (Math.min(...xs) + Math.max(...xs)) / 2,
    (Math.min(...ys) + Math.max(...ys)) / 2,
  ];
  /** A pin stands on its place, its name under it: it reaches up more than down. */
  const listed = !way && !chosen && pinned.length > 0;
  const scale =
    KIOSK_SIZE *
    Math.max(
      listed ? 0.32 : 0.42,
      Math.min(
        way ? 1.3 : chosen ? 0.95 : 0.72,
        (room.width / KIOSK_SIZE - 150) /
          Math.max(Math.max(...xs) - Math.min(...xs), 1),
        (room.height / KIOSK_SIZE - (listed ? 90 : 130)) /
          Math.max(Math.max(...ys) - Math.min(...ys), 1),
      ),
    );
  const origin = {
    x: insets.left + room.width / 2 - middle[0] * scale,
    y:
      insets.top +
      room.height / 2 +
      (listed ? 16 * KIOSK_SIZE : 0) -
      middle[1] * scale,
  };
  const at = ([x, y]: Point): Point => [
    origin.x + x * scale,
    origin.y + y * scale,
  ];
  const path = line.map((point) => at(point).join(" ")).join("L");
  const named = new Set(pinned.map(({ id }) => id));
  const change = way?.lines[1].length ? at(STAIRS) : undefined;
  const Change = way?.stepFree ? ElevatorUpAndDown : StairsUp;
  return (
    // A press on the map itself, under everything that stands on it.
    <div
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        background: OUTSIDE,
      }}
      onClick={onMap}
    >
      <svg width="100%" height="100%" aria-hidden="true">
        <g transform={`translate(${origin.x} ${origin.y}) scale(${scale})`}>
          <rect {...PLAN} rx={6} fill={PAPER} stroke={WALL} strokeWidth={3} />
          {rooms[level].map((each) => (
            <rect
              key={`${each.x} ${each.y}`}
              x={each.x + 2}
              y={each.y + 2}
              width={each.width - 4}
              height={each.height - 4}
              fill={ROOMS[each.colour]}
              stroke={WALL}
              strokeWidth={1}
            />
          ))}
          {[180, 560].map((y) => (
            <rect
              key={y}
              x={690}
              y={y}
              width={80}
              height={60}
              fill={OUTSIDE}
              stroke={WALL}
            />
          ))}
        </g>
        {places
          .filter((each) => each.level === level && !named.has(each.id))
          .filter((each) => each.id !== "elevator" || scale > 1)
          .map((each) => {
            const [x, y] = at(each.at);
            const words = each.name.split(" ");
            return (
              <text
                key={each.id}
                textAnchor="middle"
                fontSize={20}
                fontWeight={600}
                fill="var(--primitives-colors-foreground-400)"
                stroke={PAPER}
                strokeWidth={5}
                paintOrder="stroke"
              >
                {words.map((word, index) => (
                  <tspan
                    key={word}
                    x={x}
                    y={y + 7 + (index - (words.length - 1) / 2) * 23}
                  >
                    {word}
                  </tspan>
                ))}
              </text>
            );
          })}
        {path &&
          [
            [PAPER, 20],
            [ROUTE, 13],
          ].map(([colour, width]) => (
            <path
              key={colour}
              d={`M${path}`}
              fill="none"
              stroke={colour as string}
              strokeWidth={width}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        {change && (
          <g transform={`translate(${change[0] - 31} ${change[1] - 31})`}>
            <rect
              width={62}
              height={62}
              rx={22}
              fill={PAPER}
              stroke={ROUTE}
              strokeWidth={4}
            />
            <Change x={13} y={13} width={36} height={36} color={ROUTE} />
          </g>
        )}
        {level === 0 && (
          <text
            x={at(KIOSK)[0]}
            y={at(KIOSK)[1] + 47}
            textAnchor="middle"
            fontSize={23}
            fontWeight={700}
            fill="var(--primitives-colors-theme-600)"
            stroke={PAPER}
            strokeWidth={6}
            paintOrder="stroke"
          >
            You are here
          </text>
        )}
      </svg>
      {level === 0 && (
        <Spot at={at(KIOSK)} centred>
          <UserLocationMarker compact showHeading={false} label="This kiosk" />
        </Spot>
      )}
      {pinned.map((each, index) => {
        if (each.level !== level) return null;
        if (way)
          return (
            <Spot key={each.id} at={at(line[line.length - 1]!)}>
              <LocationPin
                route="end"
                label={each.name}
                externalLabel={each.name}
                labelPlacement="right"
              />
            </Spot>
          );
        const alone = each === chosen;
        return (
          <Spot key={each.id} at={at(each.at)}>
            <LocationPin
              label={each.name}
              number={alone ? undefined : index + 1}
              markerContent={alone ? <MarkerPin01 /> : undefined}
              selected={alone}
              externalLabel={each.name}
              onClick={(event) => {
                event.stopPropagation();
                onPin(each.id);
              }}
            />
          </Spot>
        );
      })}
    </div>
  );
}

/** A point of the map, for a part that stands on it. */
function Spot({
  at: [left, top],
  centred = false,
  children,
}: {
  at: Point;
  centred?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{
        position: "absolute",
        left,
        top,
        transform: centred ? "translate(-50%, -50%)" : undefined,
      }}
    >
      {children}
    </div>
  );
}
