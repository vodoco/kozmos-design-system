import type { ComboboxOption } from "../Combobox";
import type { RoutePoint } from "./RoutingInputGroup";

/**
 * A small app's side of choosing a route's points, for the stories and the
 * tests of both frameworks: what it holds, and what it does when the group
 * asks.
 */
export interface HeldRoute {
  points: RoutePoint[];
  editing: string | null;
  query: string;
}

const PLACES = [
  ["door-6", "Door 6", "Ground floor"],
  ["coffee", "Coffee", "Ground floor", "+1 min"],
  ["pharmacy", "Pharmacy", "Ground floor", "+2 min"],
  ["library", "Library", "Level 2", "+3 min"],
  ["dining-hall", "Dining Hall", "Level 2"],
  ["lecture-theatre", "Lecture theatre", "Level 1"],
] as const;

const pointAt = (id: string, place: string): RoutePoint => {
  const [, value, description] = PLACES.find(([key]) => key === place)!;
  return { id, value, description };
};

/** From Door 6 to the Dining Hall, with the stops named. */
export const heldRoute = (...stops: string[]): HeldRoute => ({
  points: [
    pointAt("from", "door-6"),
    ...stops.map((place, index) => pointAt(`stop-${index + 1}`, place)),
    pointAt("to", "dining-hall"),
  ],
  editing: null,
  query: "",
});

/** What is offered: on the way while nothing is typed, then what is called that. */
export const placesFor = ({ query }: HeldRoute): ComboboxOption[] => {
  const words = query.trim().toLowerCase();
  return PLACES.filter(([, name, , adds]) =>
    words ? name.toLowerCase().includes(words) : adds,
  ).map(([value, label, description, adds]) => ({
    value,
    label,
    description,
    trailing: adds,
    group: words ? undefined : "On your way",
  }));
};

const closed = { editing: null, query: "" };

export const routeActions = {
  edit: (held: HeldRoute, id: string): HeldRoute => ({
    ...held,
    editing: id,
    query: "",
  }),
  type: (held: HeldRoute, query: string): HeldRoute => ({ ...held, query }),
  choose: (held: HeldRoute, id: string, place: string): HeldRoute => ({
    points: held.points.map((point) =>
      point.id === id ? pointAt(id, place) : point,
    ),
    ...closed,
  }),
  /** A stop that never had a place goes with its search. */
  cancel: (held: HeldRoute, id: string): HeldRoute => ({
    points: held.points.filter((point) => point.id !== id || point.value),
    ...closed,
  }),
  swap: (held: HeldRoute): HeldRoute => ({
    ...held,
    points: [...held.points].reverse(),
  }),
  add: (held: HeldRoute): HeldRoute => {
    let number = 1;
    while (held.points.some((point) => point.id === `stop-${number}`)) number++;
    const id = `stop-${number}`;
    return {
      points: [
        ...held.points.slice(0, -1),
        { id, value: "" },
        ...held.points.slice(-1),
      ],
      editing: id,
      query: "",
    };
  },
  remove: (held: HeldRoute, id: string): HeldRoute => ({
    ...held,
    points: held.points.filter((point) => point.id !== id),
  }),
  move: (held: HeldRoute, id: string, index: number): HeldRoute => {
    const points = held.points.filter((point) => point.id !== id);
    points.splice(index, 0, held.points.find((point) => point.id === id)!);
    return { ...held, points };
  },
};
