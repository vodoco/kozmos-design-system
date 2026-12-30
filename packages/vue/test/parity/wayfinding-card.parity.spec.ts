// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref, type Ref } from "vue";
import {
  KozmosMapOverlay,
  KozmosThemeProvider,
  KozmosWayfindingCard,
  KozmosWayfindingInputRow,
} from "../../src/index";
import { typeInto } from "./mounted-both";
import {
  button,
  e,
  mountVue,
  press,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * WayfindingCard and its input row in both: the card with and without its
 * close button, the row's words and an app's own attributes, on a server;
 * and, mounted, what React's tests cover (WayfindingCard.test.tsx) and what
 * each of its stories does: typing in either field, the swap and the close,
 * each heard once and reported once, never as a Button's own click and
 * never with a place in it, and no form submitted. Vue's two models
 * (`v-model:origin-value`, `v-model:destination-value`) hear what React's
 * `onOriginChange` and `onDestinationChange` hear.
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const noop = () => {};
const card = (
  props: Record<string, unknown> = {},
  children: (Drawn | string)[] = ["Route"],
  vueProps?: Record<string, unknown>,
) =>
  slotted(
    KozmosReact.WayfindingCard,
    KozmosWayfindingCard,
    props,
    { default: children },
    vueProps,
  );
const row = (
  props: Record<string, unknown> = {},
  vueProps: Record<string, unknown> = props,
): Drawn => ({
  react: KozmosReact.WayfindingInputRow,
  vue: KozmosWayfindingInputRow,
  props,
  vueProps,
});
const field = (name: string) =>
  document.querySelector<HTMLInputElement>(`input[aria-label="${name}"]`)!;

useOverlayPage();

describe("KozmosWayfindingCard draws what React's WayfindingCard draws", () => {
  it.each<[string, Record<string, unknown>, string | null]>([
    ["nothing listened for: no close button", {}, null],
    ["its close listened for", { onClose: noop }, "Close navigation"],
    [
      "in the app's words",
      { title: "Yol tarifi", closeLabel: "Kapat", onClose: noop },
      "Kapat",
    ],
  ])("%s", async (_name, props, closes) => {
    const { react, vue } = await both(card(props, [row()]));
    // The row's swap, and the close only while it is listened for.
    expect(react.match(/<button/g)).toHaveLength(closes ? 2 : 1);
    if (closes) expect(react).toContain(`aria-label="${closes}"`);
    expect(vue).toBe(react);
  });

  it("an app's own attributes, on the card", async () => {
    const own = { id: "journey", role: "group", "aria-label": "Journey" };
    const { react, vue } = await both(
      card({ ...own, className: "w-full max-w-[360px]" }, ["Route"], {
        ...own,
        class: "w-full max-w-[360px]",
      }),
    );
    expect(react).toContain("max-w-[360px]");
    expect(vue).toBe(react);
  });
});

describe("KozmosWayfindingInputRow draws what React's WayfindingInputRow draws", () => {
  it.each<[string, Record<string, unknown>, string]>([
    ["nothing given: its own words", {}, "Choose starting point..."],
    [
      "both ends",
      { originValue: "Current Location", destinationValue: "Gate 42" },
      "Gate 42",
    ],
    [
      "in the app's words",
      {
        originLabel: "From",
        destinationLabel: "To",
        originPlaceholder: "Where from?",
        destinationPlaceholder: "Where to?",
        swapLabel: "Reverse route",
      },
      'aria-label="Reverse route"',
    ],
    ["an app's own attributes", { id: "ends", "data-testid": "ends" }, "ends"],
  ])("%s", async (_name, props, shows) => {
    const { react, vue } = await both(row(props));
    expect(react).toContain(shows);
    expect(vue).toBe(react);
  });

  it("an app's own classes", async () => {
    const { react, vue } = await both(
      row({ className: "gap-2" }, { class: "gap-2" }),
    );
    expect(react).toContain("gap-2");
    expect(vue).toBe(react);
  });

  it("what it is given to hold is not drawn", async () => {
    const { react } = await both(row());
    const { vue } = await both({
      react: "div",
      vue: {
        setup: () => () =>
          h(KozmosWayfindingInputRow, null, { default: () => "Held" }),
      },
    });
    expect(vue).toBe(react);
  });
});

/** React's stories: a journey's two ends, held by the page. */
const reactJourney =
  (
    hear: (what: string) => void,
    start: [string, string],
    around: (journey: React.ReactElement) => React.ReactElement = (journey) =>
      journey,
  ) =>
  () => {
    const [origin, setOrigin] = React.useState(start[0]);
    const [destination, setDestination] = React.useState(start[1]);
    return e(
      "form",
      { onSubmit: () => hear("submit") },
      around(
        e(
          KozmosReact.WayfindingCard,
          { onClose: () => hear("close"), className: "w-full" },
          e(KozmosReact.WayfindingInputRow, {
            originValue: origin,
            onOriginChange: (value: string) => {
              hear(`origin ${value}`);
              setOrigin(value);
            },
            destinationValue: destination,
            onDestinationChange: (value: string) => {
              hear(`destination ${value}`);
              setDestination(value);
            },
            onSwap: () => {
              hear("swap");
              setOrigin(destination);
              setDestination(origin);
            },
          }),
        ),
      ),
    );
  };
type Node = ReturnType<typeof h>;
const vueJourney = (
  hear: (what: string) => void,
  start: [string, string],
  around: (journey: Node) => Node = (journey) => journey,
) => {
  const origin = ref(start[0]);
  const destination = ref(start[1]);
  return () =>
    h("form", { onSubmit: () => hear("submit") }, [
      around(
        h(
          KozmosWayfindingCard,
          { onClose: () => hear("close"), class: "w-full" },
          () =>
            h(KozmosWayfindingInputRow, {
              originValue: origin.value,
              "onUpdate:originValue": (value: string) => {
                hear(`origin ${value}`);
                origin.value = value;
              },
              destinationValue: destination.value,
              "onUpdate:destinationValue": (value: string) => {
                hear(`destination ${value}`);
                destination.value = value;
              },
              onSwap: () => {
                hear("swap");
                [origin.value, destination.value] = [
                  destination.value,
                  origin.value,
                ];
              },
            }),
        ),
      ),
    ]);
};
const events = (side: { events: Record<string, unknown>[] }) =>
  side.events.map(({ component, eventName }) => `${component} ${eventName}`);

describe(
  "KozmosWayfindingCard's journey, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it.each<
      [
        string,
        [string, string],
        ((journey: React.ReactElement) => React.ReactElement) | undefined,
        ((journey: Node) => Node) | undefined,
      ]
    >([
      ["Default", ["Current Location", "Gate 42"], undefined, undefined],
      [
        "InsideMapOverlay",
        ["My Location", "Terminal C"],
        (journey) =>
          e(KozmosReact.MapOverlay, { position: "top-left" }, journey),
        (journey) =>
          h(KozmosMapOverlay, { position: "top-left" }, () => journey),
      ],
    ])(
      "%s: each field, the swap and the close are heard and reported once",
      async (_story, start, aroundReact, aroundVue) => {
        const shown: string[] = [];
        const show = () =>
          void shown.push(
            `${field("Origin").value} > ${field("Destination").value}`,
          );
        const { react, vue } = await stepsBoth({
          react: (hear) => reactJourney(hear, start, aroundReact),
          vue: (hear) => vueJourney(hear, start, aroundVue),
          steps: [
            show,
            () => typeInto(field("Origin"), "Lobby"),
            () => typeInto(field("Destination"), "Lounge"),
            show,
            () => press(button("Swap origin and destination")!),
            show,
            () => press(button("Close navigation")!),
          ],
        });
        expect(react.heard).toEqual([
          "origin Lobby",
          "destination Lounge",
          "swap",
          "close",
        ]);
        expect(events(react)).toEqual([
          "WayfindingInputRow wayfinding_route_swapped",
          "WayfindingCard wayfinding_card_closed",
        ]);
        expect(JSON.stringify(react.events)).not.toContain("Lobby");
        expect(vue).toEqual(react);
        // Three times shown in React, then three in Vue.
        expect(shown.slice(0, 3)).toEqual([
          start.join(" > "),
          "Lobby > Lounge",
          "Lounge > Lobby",
        ]);
        expect(shown.slice(3)).toEqual(shown.slice(0, 3));
      },
    );

    it("a press with nothing listening reports the swap as React's", async () => {
      const { react, vue } = await stepsBoth({
        react: () => () => e(KozmosReact.WayfindingInputRow),
        vue: () => () => h(KozmosWayfindingInputRow),
        steps: [() => press(button("Swap origin and destination")!)],
      });
      expect(events(react)).toEqual([
        "WayfindingInputRow wayfinding_route_swapped",
      ]);
      expect(vue).toEqual(react);
    });

    it("the close button comes and goes with its listener", async () => {
      const { react, vue } = await stepsBoth({
        react: () => () => {
          const [listens, setListens] = React.useState(false);
          return e(
            "div",
            null,
            e(
              KozmosReact.WayfindingCard,
              listens ? { onClose: noop } : {},
              "Route",
            ),
            e("button", { onClick: () => setListens(!listens) }, "Listen"),
          );
        },
        vue: () => {
          const listens = ref(false);
          return () =>
            h("div", [
              h(
                KozmosWayfindingCard,
                listens.value ? { onClose: noop } : {},
                () => "Route",
              ),
              h(
                "button",
                { onClick: () => (listens.value = !listens.value) },
                "Listen",
              ),
            ]);
        },
        steps: [() => press(button("Listen")!), () => press(button("Listen")!)],
      });
      expect(
        react.drawn.map((html) => html.includes("Close navigation")),
      ).toEqual([false, true, false]);
      expect(vue).toEqual(react);
    });

    it("a change the app refuses is taken back, and one it never holds stays", async () => {
      const shown: string[] = [];
      const { react, vue } = await stepsBoth({
        react: (hear) => () =>
          e(KozmosReact.WayfindingInputRow, {
            originValue: "Lobby",
            onOriginChange: hear,
          }),
        vue: (hear) => () =>
          h(KozmosWayfindingInputRow, {
            originValue: "Lobby",
            onOriginChange: hear,
          }),
        steps: [
          () => typeInto(field("Origin"), "Lobby 2"),
          () => typeInto(field("Destination"), "Gate 42"),
          () =>
            void shown.push(
              `${field("Origin").value} > ${field("Destination").value}`,
            ),
        ],
      });
      expect(react.heard).toEqual(["Lobby 2"]);
      expect(shown).toEqual(["Lobby > Gate 42", "Lobby > Gate 42"]);
      expect(vue).toEqual(react);
    });
  },
);

/** Vue's `v-model:<name>` with a modifier, as a template compiles it. */
const model = (name: string, value: Ref<unknown>, modifiers = {}) => ({
  [name]: value.value,
  [`onUpdate:${name}`]: (next: string) => {
    value.value = next;
  },
  [`${name}Modifiers`]: modifiers,
});

describe("KozmosWayfindingInputRow's two models", () => {
  it("each says its text before React's name for it, and only its own", async () => {
    const heard: string[] = [];
    await mountVue(() =>
      h(KozmosWayfindingInputRow, {
        "onUpdate:originValue": (value: string) =>
          void heard.push(`update origin ${value}`),
        onOriginChange: (value: string) => void heard.push(`origin ${value}`),
        "onUpdate:destinationValue": (value: string) =>
          void heard.push(`update destination ${value}`),
        onDestinationChange: (value: string) =>
          void heard.push(`destination ${value}`),
      }),
    );
    typeInto(field("Origin"), "Lobby");
    typeInto(field("Destination"), "Gate 42");
    expect(heard).toEqual([
      "update origin Lobby",
      "origin Lobby",
      "update destination Gate 42",
      "destination Gate 42",
    ]);
  });

  it.each([
    ["originValue", "Origin"],
    ["destinationValue", "Destination"],
  ])(
    "v-model:%s bound to nothing yet is an empty field the app holds",
    async (name, label) => {
      for (const nothing of [undefined, null]) {
        const value = ref<unknown>(nothing);
        await mountVue(() =>
          h(KozmosWayfindingInputRow, model(name, value) as never),
        );
        expect(field(label).value).toBe("");
        typeInto(field(label), "Lobby");
        await settle();
        expect(value.value).toBe("Lobby");
        value.value = nothing;
        await settle();
        expect(field(label).value).toBe("");
      }
    },
  );

  it.each([
    ["originValue", "Origin"],
    ["destinationValue", "Destination"],
  ])(
    "v-model:%s.trim trims the model and leaves the typing as typed",
    async (name, label) => {
      const value = ref<unknown>("");
      await mountVue(() =>
        h(
          KozmosWayfindingInputRow,
          model(name, value, { trim: true }) as never,
        ),
      );
      typeInto(field(label), " Gate 4 ");
      await settle();
      expect(value.value).toBe("Gate 4");
      expect(field(label).value).toBe(" Gate 4 ");
      expect(document.body.innerHTML).not.toMatch(/modifiers/i);
    },
  );
});
