// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import {
  KozmosRoutingInputGroup,
  KozmosThemeProvider,
  type KozmosRoutePoint,
} from "../../src/index";
import { typeInto } from "./mounted-both";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth } from "./render";
import { stepsBoth } from "./steps-both";

/**
 * RoutingInputGroup in both: its fields' and buttons' names, its marks for
 * one point to four, what each listener draws, its surfaces and an app's own
 * attributes, on a server; and, mounted, what React's tests cover
 * (RoutingInputGroup.test.tsx) and what its stories do: typing in a field,
 * the swap, a stop added and removed, each heard once and reported once,
 * never as a Button's own click, and no form submitted.
 */
const both = (
  props: Record<string, unknown>,
  vueProps: Record<string, unknown> = props,
) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.RoutingInputGroup,
        vue: KozmosRoutingInputGroup,
        props,
        vueProps,
      },
    ],
  });
const noop = () => {};
const origin: KozmosRoutePoint = {
  id: "origin",
  value: "Current location",
  placeholder: "Choose starting point",
};
const destination: KozmosRoutePoint = {
  id: "destination",
  value: "Gate A12",
  placeholder: "Choose destination",
};
const stop: KozmosRoutePoint = {
  id: "stop",
  value: "Coffee bar",
  placeholder: "Add stop",
};
const everything = { onSwap: noop, onAddPoint: noop, onRemovePoint: noop };

useOverlayPage();

describe("KozmosRoutingInputGroup draws what React's RoutingInputGroup draws", () => {
  it.each<[string, Record<string, unknown>, string[], string[]]>([
    [
      "Default: two points, the swap and the add listened for",
      { points: [origin, destination], onSwap: noop, onAddPoint: noop },
      [
        "Origin",
        "Destination",
        "Swap route points",
        "Add route point",
        '<label class="kozmos-routing-field">',
      ],
      ["Remove", "bg-black/", "bg-white/"],
    ],
    [
      "WithStop: a stop between the ends, its remove listened for",
      { points: [origin, stop, destination], onRemovePoint: noop },
      ["Stop 1", "Remove Add stop"],
      ["Swap route points", "Remove Choose"],
    ],
    [
      "nothing listened for: no button",
      { points: [origin, stop, destination] },
      ["Stop 1"],
      ["<button"],
    ],
    ["no points", { points: [], ...everything }, ["Add route point"], ["Swap"]],
    ["one point", { points: [origin], ...everything }, ["Origin"], ["Swap"]],
    [
      "four points",
      {
        points: [origin, stop, { ...stop, id: "stop-2" }, destination],
        ...everything,
      },
      ["Stop 1", "Stop 2"],
      ["Swap"],
    ],
    [
      "points with no words but their place's",
      {
        points: [
          { id: "a", value: "" },
          { id: "b", value: "" },
          { id: "c", value: "" },
        ],
        ...everything,
      },
      ["Choose Starting Point", "Choose Destination", "Remove route point"],
      [],
    ],
    [
      "a stop removed by its value, with no placeholder",
      {
        points: [origin, { id: "stop", value: "Coffee bar" }, destination],
        ...everything,
      },
      ["Remove Coffee bar"],
      [],
    ],
    [
      "in the app's words",
      {
        points: [
          { ...origin, label: "Desde" },
          { ...stop, label: "Parada" },
          { ...destination, label: "Hasta" },
        ],
        ...everything,
        addPointLabel: "Añadir parada",
        removePointLabel: (point: KozmosRoutePoint) => `Quitar ${point.label}`,
      },
      ["Desde", "Parada", "Hasta", "Añadir parada", "Quitar Parada"],
      [],
    ],
    [
      "the swap in the app's words, on glass",
      {
        points: [origin, destination],
        onSwap: noop,
        swapLabel: "Intercambiar",
        surface: "glass",
      },
      ["Intercambiar", "kozmos-surface-glass"],
      [],
    ],
  ])("%s", async (_name, props, shows, hides) => {
    const { react, vue } = await both({ onPointChange: noop, ...props });
    for (const what of shows) expect(react).toContain(what);
    for (const what of hides) expect(react).not.toContain(what);
    expect(vue).toBe(react);
  });

  it("an app's own attributes, on the card", async () => {
    const own = { id: "points", role: "group", "aria-label": "Route" };
    const { react, vue } = await both(
      {
        ...own,
        points: [origin, destination],
        onPointChange: noop,
        className: "w-full",
        style: { width: "min(420px, calc(100vw - 32px))" },
      },
      {
        ...own,
        points: [origin, destination],
        class: "w-full",
        style: { width: "min(420px, calc(100vw - 32px))" },
      },
    );
    expect(react).toContain("min(420px");
    expect(vue).toBe(react);
  });
});

const field = (name: string) =>
  document.querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!;
const values = () =>
  [...document.querySelectorAll("input")].map((input) => input.value);
type Points = KozmosRoutePoint[];
const changed = (points: Points, id: string, value: string) =>
  points.map((point) => (point.id === id ? { ...point, value } : point));
const withStop = (points: Points): Points => [
  ...points.slice(0, -1),
  { id: `stop-${points.length}`, value: "", placeholder: "Add stop" },
  points[points.length - 1],
];

describe(
  "KozmosRoutingInputGroup's points, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("typing, the swap, a stop added and removed are each heard and reported once", async () => {
      const shown: string[][] = [];
      const show = () => void shown.push(values());
      const { react, vue } = await stepsBoth({
        react: (hear) => () => {
          const [points, setPoints] = React.useState([origin, destination]);
          return e(
            "form",
            { onSubmit: () => hear("submit") },
            e(KozmosReact.RoutingInputGroup, {
              points,
              onPointChange: (id: string, value: string) => {
                hear(`${id} ${value}`);
                setPoints((now) => changed(now, id, value));
              },
              onSwap: () => {
                hear("swap");
                setPoints(([first, second]) => [second, first]);
              },
              onAddPoint: () => {
                hear("add");
                setPoints(withStop);
              },
              onRemovePoint: (id: string) => {
                hear(`remove ${id}`);
                setPoints((now) => now.filter((point) => point.id !== id));
              },
            }),
          );
        },
        vue: (hear) => {
          const points = ref([origin, destination]);
          return () =>
            h("form", { onSubmit: () => hear("submit") }, [
              h(KozmosRoutingInputGroup, {
                points: points.value,
                onPointChange: (id: string, value: string) => {
                  hear(`${id} ${value}`);
                  points.value = changed(points.value, id, value);
                },
                onSwap: () => {
                  hear("swap");
                  points.value = [points.value[1], points.value[0]];
                },
                onAddPoint: () => {
                  hear("add");
                  points.value = withStop(points.value);
                },
                onRemovePoint: (id: string) => {
                  hear(`remove ${id}`);
                  points.value = points.value.filter(
                    (point) => point.id !== id,
                  );
                },
              }),
            ]);
        },
        steps: [
          () => typeInto(field("Origin"), "Lobby"),
          () => press(button("Swap route points")!),
          show,
          () => press(button("Add route point")!),
          () => typeInto(field("Stop 1"), "Coffee bar"),
          show,
          () => press(button("Remove Add stop")!),
          show,
        ],
      });
      expect(react.heard).toEqual([
        "origin Lobby",
        "swap",
        "add",
        "stop-2 Coffee bar",
        "remove stop-2",
      ]);
      expect(
        react.events.map(({ component, eventName, properties }) => [
          component,
          eventName,
          properties,
        ]),
      ).toEqual([
        ["RoutingInputGroup", "points_swapped", {}],
        ["RoutingInputGroup", "point_added", {}],
        ["RoutingInputGroup", "point_removed", { pointId: "stop-2" }],
      ]);
      expect(vue).toEqual(react);
      expect(shown.slice(0, 3)).toEqual([
        ["Gate A12", "Lobby"],
        ["Gate A12", "Coffee bar", "Lobby"],
        ["Gate A12", "Lobby"],
      ]);
      expect(shown.slice(3)).toEqual(shown.slice(0, 3));
    });

    it("focus stays in a field as a stop is added before it", async () => {
      const focused: (string | null)[] = [];
      const { react, vue } = await stepsBoth({
        react: () => () => {
          const [points, setPoints] = React.useState([origin, destination]);
          return e(
            "div",
            null,
            e(KozmosReact.RoutingInputGroup, { points, onPointChange: noop }),
            e("button", { onClick: () => setPoints(withStop) }, "Grow"),
          );
        },
        vue: () => {
          const points = ref([origin, destination]);
          return () =>
            h("div", [
              h(KozmosRoutingInputGroup, { points: points.value }),
              h(
                "button",
                { onClick: () => (points.value = withStop(points.value)) },
                "Grow",
              ),
            ]);
        },
        steps: [
          () => field("Destination").focus(),
          // The browser's own click, which moves no focus.
          () => button("Grow")!.click(),
          () =>
            void focused.push(
              (document.activeElement as HTMLInputElement).value,
            ),
        ],
      });
      expect(focused).toEqual(["Gate A12", "Gate A12"]);
      expect(vue).toEqual(react);
    });

    it("a change the app refuses is taken back", async () => {
      const { react, vue } = await stepsBoth({
        react: (hear) => () =>
          e(KozmosReact.RoutingInputGroup, {
            points: [origin, destination],
            onPointChange: (id: string, value: string) =>
              hear(`${id} ${value}`),
          }),
        vue: (hear) => () =>
          h(KozmosRoutingInputGroup, {
            points: [origin, destination],
            onPointChange: (id: string, value: string) =>
              hear(`${id} ${value}`),
          }),
        steps: [
          () => typeInto(field("Origin"), "Lobby"),
          () => expect(values()).toEqual(["Current location", "Gate A12"]),
        ],
      });
      expect(react.heard).toEqual(["origin Lobby"]);
      expect(vue).toEqual(react);
    });

    it("its buttons come and go with their listeners", async () => {
      const points = [origin, destination];
      const { react, vue } = await stepsBoth({
        react: () => () => {
          const [listens, setListens] = React.useState(false);
          return e(
            "div",
            null,
            e(KozmosReact.RoutingInputGroup, {
              points,
              onPointChange: noop,
              ...(listens ? everything : {}),
            }),
            e("button", { onClick: () => setListens(!listens) }, "Listen"),
          );
        },
        vue: () => {
          const listens = ref(false);
          return () =>
            h("div", [
              h(KozmosRoutingInputGroup, {
                points,
                ...(listens.value ? everything : {}),
              }),
              h(
                "button",
                { onClick: () => (listens.value = !listens.value) },
                "Listen",
              ),
            ]);
        },
        steps: [() => press(button("Listen")!), () => press(button("Listen")!)],
      });
      expect(react.drawn.map((html) => html.match(/<button/g)!.length)).toEqual(
        [1, 3, 1],
      );
      expect(vue).toEqual(react);
    });
  },
);
