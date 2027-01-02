/**
 * An invented campus of two floors for the kiosk and the directions examples:
 * its rooms, its places, and the ways between them. A product has all of it
 * from its map and its routing; nothing here is Kozmos's.
 */

export type Level = 0 | 1;
export type Point = readonly [x: number, y: number];

/** The plan's own units: both floors are this large. */
export const PLAN = { x: 20, y: 20, width: 1560, height: 1010 };
/** Where the kiosk, or the visitor, stands, in the ground floor's corridor. */
export const HERE: Point = [180, 465];
/** Where the stairs and the elevators meet it. */
export const STAIRS: Point = [730, 465];
const CORRIDOR = HERE[1];

export const floors = [
  { id: "1", label: "Level 2", shortLabel: "2" },
  { id: "0", label: "Ground floor", shortLabel: "G" },
];
export const floorLabel = (level: Level) =>
  level ? "Level 2" : "Ground floor";

export interface Room {
  x: number;
  y: number;
  width: number;
  height: number;
  /** Which of the map's few room colours it has. */
  colour: number;
}

/** Two halls of rooms along the corridors, the same each time they are made. */
function roomsOn(level: Level): Room[] {
  let seed = 11 + level * 5;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rooms: Room[] = [];
  for (const [top, foot] of [
    [40, 170],
    [170, 410],
    [520, 700],
    [700, 800],
    [880, 1010],
  ])
    for (const [from, to] of [
      [40, 660],
      [800, 1560],
    ])
      for (let x = from; x < to; ) {
        let width = 70 + Math.round(next() * 9) * 10;
        if (to - x - width < 70) width = to - x;
        const colour = Math.floor(next() * 7);
        rooms.push({ x, y: top, width, height: foot - top, colour });
        x += width;
      }
  return rooms;
}
export const rooms: Record<Level, Room[]> = { 0: roomsOn(0), 1: roomsOn(1) };

export interface Place {
  id: string;
  name: string;
  category: string;
  kind: string;
  level: Level;
  at: Point;
  hours: string;
  about: string;
  goodToKnow?: string[];
}

const placed: Place[] = [
  {
    id: "coffee",
    name: "Coffee House",
    category: "food",
    kind: "Café",
    level: 0,
    at: [430, 610],
    hours: "Open until 20:00",
    about:
      "Coffee, tea and fresh pastries. Seats for forty, and a window to the garden.",
    goodToKnow: ["Takeaway", "Vegetarian"],
  },
  {
    id: "juice",
    name: "Juice Bar",
    category: "food",
    kind: "Drinks",
    level: 0,
    at: [560, 300],
    hours: "Open until 18:00",
    about: "Juices and smoothies, made while you wait.",
    goodToKnow: ["Takeaway", "Vegan"],
  },
  {
    id: "dining",
    name: "Dining Hall",
    category: "food",
    kind: "Restaurant",
    level: 1,
    at: [1080, 300],
    hours: "Open until 21:00",
    about:
      "Hot meals all day, a salad bar, and long tables for groups. The quiet room is at the back.",
    goodToKnow: ["Vegetarian", "Halal", "Highchairs"],
  },
  {
    id: "noodle",
    name: "Noodle Bar",
    category: "food",
    kind: "Restaurant",
    level: 1,
    at: [900, 610],
    hours: "Open until 21:00",
    about: "Noodles and broth, cooked to order.",
  },
  {
    id: "terrace",
    name: "Terrace",
    category: "food",
    kind: "Bar",
    level: 1,
    at: [1330, 610],
    hours: "Opens at 17:00",
    about: "Drinks and small plates on the roof.",
  },
  {
    id: "books",
    name: "Books",
    category: "shops",
    kind: "Shop",
    level: 0,
    at: [200, 300],
    hours: "Open until 19:00",
    about: "Course books, novels and paper.",
  },
  {
    id: "flowers",
    name: "Dina’s Flowers",
    category: "shops",
    kind: "Shop",
    level: 0,
    at: [960, 610],
    hours: "Open until 18:00",
    about: "Cut flowers and plants.",
  },
  {
    id: "pharmacy",
    name: "Pharmacy",
    category: "shops",
    kind: "Shop",
    level: 0,
    at: [930, 300],
    hours: "Open until 22:00",
    about: "Medicine, and advice without an appointment.",
  },
  {
    id: "restrooms-ground",
    name: "Restrooms",
    category: "restrooms",
    kind: "Step-free",
    level: 0,
    at: [620, 610],
    hours: "Always open",
    about: "Step-free, with a changing table.",
  },
  {
    id: "restrooms-level-2",
    name: "Restrooms",
    category: "restrooms",
    kind: "Step-free",
    level: 1,
    at: [560, 300],
    hours: "Always open",
    about: "Step-free.",
  },
  {
    id: "cash",
    name: "Cash machine",
    category: "cash",
    kind: "Bank",
    level: 0,
    at: [430, 300],
    hours: "Always open",
    about: "Takes every card.",
  },
  {
    id: "first-aid",
    name: "First aid",
    category: "first-aid",
    kind: "Help",
    level: 0,
    at: [1200, 300],
    hours: "Always open",
    about: "A nurse is here day and night.",
  },
  {
    id: "elevator",
    name: "Elevator B",
    category: "elevators",
    kind: "To Level 2",
    level: 0,
    at: [730, 590],
    hours: "Always open",
    about: "To every floor.",
  },
  {
    id: "library",
    name: "Library",
    category: "study",
    kind: "Study",
    level: 1,
    at: [420, 300],
    hours: "Open until 23:00",
    about: "Quiet rooms, group rooms and desks with power.",
  },
  {
    id: "studio",
    name: "Studio",
    category: "study",
    kind: "Study",
    level: 1,
    at: [300, 610],
    hours: "Open until 22:00",
    about: "Drawing tables and printers.",
  },
  {
    id: "door-1",
    name: "Door 1",
    category: "exits",
    kind: "Main street",
    level: 0,
    at: [1500, 610],
    hours: "Always open",
    about: "To the main street and the buses.",
  },
];

/** Each place in the middle of the room it is in. */
export const places: Place[] = placed.map((place) => {
  const [x, y] = place.at;
  const room = rooms[place.level].find(
    (each) =>
      x >= each.x &&
      x < each.x + each.width &&
      y >= each.y &&
      y < each.y + each.height,
  );
  if (!room) return place;
  return {
    ...place,
    at: [room.x + room.width / 2, room.y + room.height / 2] as const,
  };
});

export interface Way {
  /** The line on each floor it goes over. */
  lines: Record<Level, Point[]>;
  metres: number;
  minutes: number;
  stepFree: boolean;
  steps: {
    id: string;
    type:
      | "walking"
      | "left"
      | "right"
      | "lift-up"
      | "lift-down"
      | "stairs-up"
      | "stairs-down";
    instruction: string;
    distance?: string;
    /** The floor it is walked on, and the part of its line. */
    level: Level;
    line: Point[];
  }[];
}

/**
 * From where the visitor is, or from a place, to another: along the corridor,
 * and up or down when it is on the other floor.
 */
export function wayTo(place: Place, stepFree: boolean, from?: Place): Way {
  const level = from?.level ?? 0;
  const [startX, startY] = from?.at ?? HERE;
  const [x, y] = place.at;
  const metres = (one: number, other: number) =>
    Math.round(Math.abs(one - other) * 0.105);
  /** The side a room is on, and the side to turn out of it, going `along`. */
  const side = (along: number, roomY: number) =>
    along > 0 === roomY < CORRIDOR ? "left" : "right";
  const door = ([roomX, roomY]: Point): Point => [
    roomX,
    roomY < CORRIDOR ? 410 : 520,
  ];
  const out: Point[] = from
    ? [door(from.at), [startX, CORRIDOR]]
    : [[startX, CORRIDOR]];
  const end: Point[] = [[x, CORRIDOR], door(place.at)];
  const follow = (to: number, where = "") =>
    from
      ? ({
          type: side(to - startX, startY),
          instruction: `Turn ${side(to - startX, startY)} and follow the corridor${where}`,
        } as const)
      : ({
          type: "walking",
          instruction: `Follow the corridor${where}`,
        } as const);

  if (place.level === level) {
    const along = metres(startX, x);
    const its = side(x - startX, y);
    const line = [...out, ...end];
    return {
      lines: { 0: level ? [] : line, 1: level ? line : [] },
      metres: along + 6,
      minutes: Math.max(1, Math.ceil((along + 6) / 60 - 0.2)),
      stepFree: true,
      steps: [
        {
          id: "corridor",
          ...follow(x),
          distance: `${along} m`,
          level,
          line: line.slice(0, -1),
        },
        {
          id: "door",
          type: its,
          instruction: `It is on your ${its}`,
          level,
          line: end,
        },
      ],
    };
  }
  const before = metres(startX, STAIRS[0]);
  const after = metres(STAIRS[0], x);
  const total = before + after + 18;
  // Out of the elevator a visitor faces the other way than off the stairs.
  const turn = x > STAIRS[0] === stepFree ? "right" : "left";
  const way = place.level ? "up" : "down";
  const first = [...out, STAIRS];
  const last = [STAIRS, ...end];
  return {
    lines: { 0: level ? last : first, 1: level ? first : last },
    metres: total,
    minutes: Math.ceil(total / 60 + (stepFree ? 1.5 : 0.6)),
    stepFree,
    steps: [
      {
        id: "corridor",
        ...follow(STAIRS[0], ` to the ${stepFree ? "elevator" : "stairs"}`),
        distance: `${before} m`,
        level,
        line: first,
      },
      {
        id: way,
        type: `${stepFree ? "lift" : "stairs"}-${way}`,
        instruction: `${stepFree ? "Take the elevator" : `Go ${way} the stairs`} to ${place.level ? "Level 2" : "the ground floor"}`,
        level,
        line: [STAIRS],
      },
      {
        id: "turn",
        type: turn,
        instruction: `Turn ${turn}. It is on your ${side(x - STAIRS[0], y)}`,
        distance: `${after} m`,
        level: place.level,
        line: last,
      },
    ],
  };
}

/** Nearest first. */
export const byWalk = (one: Place, other: Place) =>
  wayTo(one, false).metres - wayTo(other, false).metres;
