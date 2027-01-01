// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import {
  KozmosRoutingInputGroup,
  KozmosThemeProvider,
  type KozmosComboboxOption,
} from "../../src/index";
import {
  heldRoute,
  placesFor,
  routeActions,
  type HeldRoute,
} from "../../../react/src/components/RoutingInputGroup/RoutingInputGroup.fixtures";
import { typeInto } from "./mounted-both";
import {
  button,
  byRole,
  e,
  focused,
  key,
  press,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth } from "./render";
import { stepsBoth } from "./steps-both";

/**
 * RoutingInputGroup with each point a place (decision 345), in both: what
 * each listener draws on a server, and, mounted, what React's tests cover
 * (RoutePointFields.test.tsx): a place changed, a stop added, given up, taken
 * out and moved, each heard once and reported once, and where the focus goes.
 */
const noop = () => {};
const both = (props: Record<string, unknown>) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.RoutingInputGroup,
        vue: KozmosRoutingInputGroup,
        props: { onPointChange: noop, onEditPoint: noop, ...props },
      },
    ],
  });
const everything = {
  onSwap: noop,
  onAddPoint: noop,
  onRemovePoint: noop,
  onMovePoint: noop,
  onCancelEdit: noop,
  onSelectPlace: noop,
};
const { points } = heldRoute("coffee", "library");
const adding = routeActions.add(heldRoute());
const searching = {
  points: adding.points,
  editingPointId: adding.editing,
  options: placesFor(adding),
};

useOverlayPage();

describe("KozmosRoutingInputGroup draws React's points as places", () => {
  it.each<[string, Record<string, unknown>, string[], string[]]>([
    [
      "two places, everything listened for",
      { points: heldRoute().points, ...everything },
      [
        'aria-label="From, Door 6, Ground floor"',
        "To · Level 2",
        "Swap route points",
        "Add a stop",
      ],
      ["<input", "Remove", "Move"],
    ],
    [
      "two stops, everything listened for",
      { points, ...everything },
      ["Stop 1 · Ground floor", "Remove Library", "Move Dining Hall"],
      ["Swap", "Remove Door 6", "Remove Dining Hall"],
    ],
    ["nothing else listened for", { points }, ["Stop 1"], ["Remove", "Move"]],
    [
      "only the remove",
      { points, onRemovePoint: noop },
      ["Remove Coffee"],
      ["Move", "Add"],
    ],
    [
      "a stop looked for",
      { ...searching, ...everything },
      [
        'role="combobox"',
        "Search for a stop",
        "On your way",
        "+1 min",
        "Cancel Stop",
      ],
      ["Swap", "Add a stop", "Remove", "Move"],
    ],
    [
      "a search that cannot be given up, with nothing found",
      { ...searching, options: [], query: "zoo", statusText: "Nothing found" },
      ["Nothing found", 'aria-expanded="false"'],
      ["Cancel", "listbox"],
    ],
    [
      "in the app's words, hosted",
      {
        points: [{ id: "a", value: "" }, ...points.slice(1)],
        ...everything,
        presentation: "hosted",
        pointLabel: (index: number, count: number) => `${index + 1}/${count}`,
        addPointLabel: "Parada",
        removePointLabel: (point: { value: string }) => `Quitar ${point.value}`,
        movePointLabel: (point: { value: string }) => `Mover ${point.value}`,
      },
      ["1/4", "Parada", "Quitar Coffee", "Mover Library"],
      ["shadow-overlay", "Stop 1"],
    ],
    [
      "on glass, with a label of a point's own",
      {
        points: [{ ...points[0], label: "Start" }, points[3]],
        surface: "glass",
      },
      ["Start · Ground floor", "kozmos-surface-glass"],
      ["From"],
    ],
    ["no points", { points: [], ...everything }, ["Add a stop"], ["Swap"]],
  ])("%s", async (_name, props, shows, hides) => {
    const { react, vue } = await both(props);
    for (const what of shows) expect(react).toContain(what);
    for (const what of hides) expect(react).not.toContain(what);
    expect(vue).toBe(react);
  });
});

const field = () => document.querySelector<HTMLInputElement>("input")!;
const active = () => document.activeElement!;
const option = (words: string) =>
  byRole("option").find((row) => row.textContent?.includes(words))!;
const order = () =>
  byRole("listitem").map(
    (row) => row.querySelector("button")?.getAttribute("aria-label") ?? "?",
  );

describe(
  "KozmosRoutingInputGroup's places, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    /** The app in both, and the steps run on each; what is focused is kept after every step. */
    const run = async (start: HeldRoute, steps: (() => unknown)[]) => {
      const focus: unknown[][] = [];
      const orders: string[][] = [];
      const sides = await stepsBoth({
        react: (hear) => () => {
          const [route, setRoute] = React.useState(start);
          const on =
            <Args extends unknown[]>(
              name: string,
              act: (held: HeldRoute, ...args: Args) => HeldRoute,
            ) =>
            (...args: Args) => {
              hear(JSON.stringify([name, ...args]));
              setRoute((held) => act(held, ...args));
            };
          return e(KozmosReact.RoutingInputGroup, {
            points: route.points,
            editingPointId: route.editing,
            query: route.query,
            options: placesFor(route),
            onEditPoint: on("edit", routeActions.edit),
            onPointChange: on("type", (held, _: string, words: string) =>
              routeActions.type(held, words),
            ),
            onSelectPlace: on(
              "choose",
              (held, id: string, place: KozmosComboboxOption) =>
                routeActions.choose(held, id, place.value),
            ),
            onCancelEdit: on("cancel", routeActions.cancel),
            onSwap: on("swap", routeActions.swap),
            onAddPoint: on("add", routeActions.add),
            onRemovePoint: on("remove", routeActions.remove),
            onMovePoint: on("move", routeActions.move),
          });
        },
        vue: (hear) => {
          const route = ref(start);
          const on =
            <Args extends unknown[]>(
              name: string,
              act: (held: HeldRoute, ...args: Args) => HeldRoute,
            ) =>
            (...args: Args) => {
              hear(JSON.stringify([name, ...args]));
              route.value = act(route.value, ...args);
            };
          return () =>
            h(KozmosRoutingInputGroup, {
              points: route.value.points,
              editingPointId: route.value.editing,
              query: route.value.query,
              options: placesFor(route.value),
              onEditPoint: on("edit", routeActions.edit),
              onPointChange: on("type", (held, _: string, words: string) =>
                routeActions.type(held, words),
              ),
              onSelectPlace: on(
                "choose",
                (held, id: string, place: KozmosComboboxOption) =>
                  routeActions.choose(held, id, place.value),
              ),
              onCancelEdit: on("cancel", routeActions.cancel),
              onSwap: on("swap", routeActions.swap),
              onAddPoint: on("add", routeActions.add),
              onRemovePoint: on("remove", routeActions.remove),
              onMovePoint: on("move", routeActions.move),
            });
        },
        steps: steps.flatMap((step) => [
          step,
          () => {
            focus.push([focused()]);
            orders.push(order());
          },
        ]),
      });
      const half = focus.length / 2;
      expect(focus.slice(half)).toEqual(focus.slice(0, half));
      expect(orders.slice(half)).toEqual(orders.slice(0, half));
      expect(sides.vue).toEqual(sides.react);
      return { ...sides.react, last: orders[half - 1] };
    };

    it("a stop is added, given up, looked for and chosen, by keys and by a press", async () => {
      const { heard, events, last } = await run(heldRoute(), [
        () => press(button("Add a stop")!),
        () => key(active(), "Escape"),
        () => press(button("Add a stop")!),
        () => key(active(), "ArrowDown"),
        () => key(active(), "ArrowDown"),
        () => key(active(), "Enter"),
        () => press(button("Add a stop")!),
        () => typeInto(field(), "lib"),
        () => press(option("Library")),
        () => press(button("To, Dining Hall, Level 2")!),
        () => typeInto(field(), "lect"),
        () => key(active(), "Enter"),
      ]);
      expect(heard.map((one) => JSON.parse(one).slice(0, 2))).toEqual([
        ["add"],
        ["cancel", "stop-1"],
        ["add"],
        ["choose", "stop-1"],
        ["add"],
        ["type", "stop-2"],
        ["choose", "stop-2"],
        ["edit", "to"],
        ["type", "to"],
        ["choose", "to"],
      ]);
      expect(events.map(({ eventName }) => eventName)).toEqual([
        "point_added",
        "point_added",
        "point_added",
      ]);
      expect(last).toEqual([
        "From, Door 6, Ground floor",
        "Stop 1, Pharmacy, Ground floor",
        "Stop 2, Library, Level 2",
        "To, Lecture theatre, Level 1",
      ]);
    });

    it("each search starts with no place picked, whatever the last one had", async () => {
      const picked: (string | null)[] = [];
      const pick = () =>
        picked.push(active().getAttribute("aria-activedescendant"));
      const { heard } = await run(heldRoute(), [
        () => press(button("Add a stop")!),
        () => key(active(), "ArrowDown"),
        () => key(active(), "Escape"),
        // Another point's, and then the same point's again.
        () => press(button("From, Door 6, Ground floor")!),
        pick,
        () => key(active(), "Enter"),
        () => key(active(), "ArrowDown"),
        () => key(active(), "Escape"),
        () => press(button("From, Door 6, Ground floor")!),
        pick,
        () => key(active(), "Enter"),
        // Words typed and taken out again are a search of their own too.
        () => key(active(), "ArrowDown"),
        () => typeInto(field(), "zz"),
        () => typeInto(field(), ""),
        pick,
        () => key(active(), "Enter"),
      ]);
      expect(picked).toEqual(Array(6).fill(null));
      expect(heard.filter((one) => one.startsWith('["choose"'))).toEqual([]);
    });

    it("a point is moved by its handle's arrows and its steps, then taken out", async () => {
      const { heard, events, drawn, last } = await run(
        heldRoute("coffee", "library"),
        [
          () => button("Move Coffee")!.focus(),
          () => key(active(), "ArrowDown"),
          () => key(active(), "ArrowDown"),
          () => key(active(), "ArrowDown"),
          () => key(active(), "ArrowUp"),
          () => press(button("Move Door 6")!),
          () => press(button("Move down")!),
          () => key(active(), "Escape"),
          () => press(button("Remove Coffee")!),
          () => press(button("Remove Door 6")!),
          () => press(button("Swap route points")!),
        ],
      );
      expect(heard.map((one) => JSON.parse(one))).toEqual([
        ["move", "stop-1", 2],
        ["move", "stop-1", 3],
        ["move", "stop-1", 2],
        ["move", "from", 1],
        ["remove", "stop-1"],
        ["remove", "from"],
        ["swap"],
      ]);
      expect(drawn.join()).toContain("Coffee moved to 4 of 4");
      expect(drawn.join()).toContain("Door 6 moved to 2 of 4");
      expect(events.map(({ eventName }) => eventName)).toEqual([
        ...Array<string>(4).fill("point_moved"),
        "point_removed",
        "point_removed",
        "points_swapped",
      ]);
      expect(last).toEqual([
        "From, Dining Hall, Level 2",
        "To, Library, Level 2",
      ]);
    });
  },
);
