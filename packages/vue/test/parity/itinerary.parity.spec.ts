// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, type VNode } from "vue";
import { KozmosItinerary, type KozmosItineraryStep } from "../../src/index";
import { e, serverBoth, useOverlayPage } from "./overlays";
import { buttonNamed, run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args (NoCurrentStep
 * maps its steps, and WithEndpointEdit's callbacks are listeners in Vue),
 * and what React's tests ask (Itinerary.test.tsx): one current step or none,
 * metrics only where given, the endpoints' words, and the Change beside each
 * endpoint: drawn only while it is listened for, named for its endpoint in
 * the product's words, and asking for its own endpoint alone.
 */
type Props = Record<string, unknown>;

const steps: KozmosItineraryStep[] = [
  {
    id: "1",
    instruction: "Take Elevator down to First Floor",
    type: "lift-down",
  },
  {
    id: "2",
    instruction: "Take Corridor to Garage B",
    type: "transition",
    current: true,
  },
  { id: "3", instruction: "Destination", type: "destination" },
];
const base: Props = { origin: "Dunkin'", destination: "Gate 12", steps };
const noop = () => {};

const reactItinerary = (props: Props) =>
  e(KozmosReact.Itinerary, props as never);
const vueItinerary = (props: Props): VNode =>
  h(KozmosItinerary, props as never);
const both = (props: Props) =>
  serverBoth(reactItinerary(props), () => vueItinerary(props));
const count = (html: string, what: string) => html.split(what).length - 1;

describe("KozmosItinerary draws what React's Itinerary draws", () => {
  /** Each drawing, with how many of its steps are current. */
  const drawings: Record<string, [Props, number]> = {
    "lists the origin, every step and the destination, in order": [base, 1],
    "NoCurrentStep: marks none when none is current": [
      { ...base, steps: steps.map((step) => ({ ...step, current: false })) },
      0,
    ],
    "marks none when more than one is current": [
      { ...base, steps: steps.map((step) => ({ ...step, current: true })) },
      0,
    ],
    "has endpoints and no steps": [{ ...base, steps: [] }, 0],
    "takes its own endpoint labels, and its own name": [
      {
        ...base,
        originLabel: "Von",
        destinationLabel: "Nach",
        label: "Wegbeschreibung",
      },
      1,
    ],
    "draws metrics only where given, and keeps an instruction's languages": [
      {
        ...base,
        steps: [
          {
            id: "a",
            type: "left",
            instruction: [
              { text: "Gauche", lang: "fr" },
              { text: " maintenant", role: "secondary" },
            ],
            duration: "0 min",
            current: true,
          },
          { id: "b", type: "right", instruction: "Right", distance: "12 m" },
          {
            id: "c",
            type: "straight",
            instruction: "Ahead",
            distance: "20 m",
            duration: "1 min",
          },
          {
            id: "d",
            type: "destination",
            instruction: "There",
            distance: "",
            duration: "",
          },
        ],
      },
      1,
    ],
    "takes the product's attributes": [
      { ...base, id: "way", "data-route": "one", lang: "de" },
      1,
    ],
    "WithEndpointEdit: has a Change beside each endpoint": [
      { ...base, onEditOrigin: noop, onEditDestination: noop },
      1,
    ],
    "names each Change from the words the product translates": [
      {
        ...base,
        originLabel: "Von",
        destinationLabel: "Nach",
        changeLabel: "Bearbeiten",
        onEditOrigin: noop,
        onEditDestination: noop,
      },
      1,
    ],
    "takes the product's own names for them": [
      {
        ...base,
        changeLabel: "Bearbeiten",
        editOriginLabel: "Bearbeiten: Startpunkt",
        editDestinationLabel: "Bearbeiten: Ziel",
        onEditOrigin: noop,
        onEditDestination: noop,
      },
      1,
    ],
  };
  for (const [name, [props, current]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both(props);
      expect(count(react, "<li")).toBe((props.steps as unknown[]).length + 2);
      expect(count(react, 'aria-current="step"')).toBe(current);
      expect(count(react, "<button")).toBe("onEditOrigin" in props ? 2 : 0);
      expect(vue).toBe(react);
    });

  it("reads each Change as its verb and its endpoint", async () => {
    const { vue } = await both({
      ...base,
      originLabel: "Von",
      changeLabel: "Bearbeiten",
      onEditOrigin: noop,
      onEditDestination: noop,
    });
    expect(vue).toContain('aria-label="Bearbeiten Von"');
    expect(vue).toContain('aria-label="Bearbeiten To"');
  });
});

describe("KozmosItinerary does what React's does", () => {
  useOverlayPage();

  it("editOrigin and editDestination fire as React's onEditOrigin and onEditDestination: each for its own endpoint, once", async () => {
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactItinerary({
            ...base,
            onEditOrigin: () => on("origin")(),
            onEditDestination: () => on("destination")(),
          }),
        vue: (on) => () =>
          h(KozmosItinerary, {
            origin: "Dunkin'",
            destination: "Gate 12",
            steps,
            onEditOrigin: on("origin"),
            onEditDestination: on("destination"),
          }),
      },
      [
        () => buttonNamed("Change To").click(),
        () => buttonNamed("Change From").click(),
      ],
    );
    expect(react.calls).toEqual([["destination"], ["origin"]]);
    expect(vue).toEqual(react);
  });

  it("draws an endpoint's Change while something listens for it", async () => {
    const app = shared({ canEdit: false });
    const { react, vue } = await run(
      {
        react: () => () =>
          reactItinerary({
            ...base,
            onEditDestination: app.useReact().canEdit ? noop : undefined,
          }),
        vue: () => () =>
          vueItinerary({
            ...base,
            ...(app.vue().canEdit ? { onEditDestination: noop } : {}),
          }),
      },
      [() => app.set({ canEdit: true }), () => app.set({ canEdit: false })],
      app.reset,
    );
    expect(react.pages.map((page) => count(page, "<button"))).toEqual([
      0, 1, 0,
    ]);
    expect(vue.pages).toEqual(react.pages);
  });
});
