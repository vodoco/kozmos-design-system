// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import type { InstructionPart } from "@kozmos-ds/product-contracts";
import { Fragment, h, type VNode } from "vue";
import { KozmosItinerary, KozmosManoeuvreCard } from "../../src/index";
import {
  e,
  focused,
  press,
  serverBoth,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { $, buttonNamed, run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args (its itinerary
 * is a node, the default slot in Vue), and what React's tests ask
 * (ManoeuvreCard.test.tsx and InstructionParts.test.tsx): the appearance a
 * surface asks for, the whole instruction and its limit, the name a closed
 * card reads, the itinerary's scrolling group, a toggle that asks and never
 * turns by itself, and focus that goes with the disclosure and with nothing
 * else (review T4). The scrollbar the map shell chooses is
 * adaptive-map-shell-keys.parity.spec.ts's, with the real shell.
 */
type Props = Record<string, unknown>;

const escalator = "Take the escalator near Fountain Court up to Level 1";
const parts: readonly InstructionPart[] = [
  { text: "左側の", role: "secondary" },
  { text: "Bean & Leaf Café", lang: "en" },
  { text: "で右折してください" },
];
const base: Props = {
  type: "escalator-up",
  instruction: escalator,
  detail: "40 m",
  expanded: false,
};
const route = {
  origin: "Dunkin'",
  destination: "Airport Shuttles",
  steps: [
    {
      id: "1",
      instruction: escalator,
      type: "escalator-up" as const,
      current: true,
    },
    { id: "2", instruction: "Destination", type: "destination" as const },
  ],
};
const noop = () => {};

const reactCard = (props: Props) =>
  e(
    KozmosReact.ManoeuvreCard,
    { onToggle: noop, ...props } as never,
    e(KozmosReact.Itinerary, route),
  );
const vueCard = (props: Props): VNode =>
  h(KozmosManoeuvreCard, { onToggle: noop, ...props } as never, () => [
    h(KozmosItinerary, route),
  ]);
const both = (props: Props) =>
  serverBoth(reactCard({ ...base, ...props }), () =>
    vueCard({ ...base, ...props }),
  );

describe("KozmosManoeuvreCard draws what React's ManoeuvreCard draws", () => {
  /** Each drawing, with something of React's that shows what it is for. */
  const drawings: Record<string, [Props, string]> = {
    "Closed: the manoeuvre as one button, the grab bar silent": [
      {},
      `aria-label="${escalator}, 40 m"`,
    ],
    "Open: the itinerary in a scrolling group the keyboard reaches": [
      { expanded: true, maxItineraryHeight: 240 },
      "max-height:240px",
    ],
    "Still: the turn as words, nothing to press and no grab bar, where nothing listens":
      [
        { onToggle: undefined, expanded: undefined },
        '<div class="kozmos-manoeuvre-row',
      ],
    "is filled with the theme unless told otherwise": [
      {},
      'data-appearance="theme"',
    ],
    "BackgroundGlass: a surface asks for the background": [
      { surface: "glass" },
      'data-appearance="background"',
    ],
    "an appearance wins over a surface": [
      { surface: "glass", appearance: "theme" },
      'data-appearance="theme"',
    ],
    "Background: solid where no surface is given": [
      { appearance: "background" },
      "kozmos-surface-solid",
    ],
    "reads no detail where there is none": [
      { detail: undefined },
      `aria-label="${escalator}"`,
    ],
    "InstructionLines: a limit, and the whole instruction read": [
      { instructionLines: 2 },
      'data-lines="2"',
    ],
    "a fraction of a line is the whole lines below it": [
      { instructionLines: 2.5 },
      'data-lines="2"',
    ],
    "JapaneseParts: the name is the parts, each in its language": [
      { instruction: parts, lang: "ja" },
      'lang="en"',
    ],
    "CustomContent: the product's own words, closed": [
      { manoeuvreLabel: "Navigation en cours", expandLabel: "Voir le trajet" },
      'aria-label="Voir le trajet"',
    ],
    "CustomContent: the product's own words, open": [
      {
        expanded: true,
        manoeuvreLabel: "Navigation en cours",
        collapseLabel: "Masquer le trajet",
        itineraryLabel: "Trajet",
      },
      'aria-label="Trajet"',
    ],
    "ArabicParts: takes the product's attributes": [
      { dir: "rtl", lang: "ar", id: "now", "data-leg": "2" },
      'dir="rtl"',
    ],
  };
  for (const [name, [props, shows]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both(props);
      expect(react).toContain(shows);
      expect(vue).toBe(react);
    });

  it("shows the whole instruction for a limit that is no whole line", async () => {
    for (const instructionLines of [undefined, 0, -1, Number.NaN, Infinity]) {
      const { react, vue } = await both({ instructionLines });
      expect(react).not.toContain("data-lines");
      expect(vue).toBe(react);
    }
  });

  it("keeps a class of the product's", async () => {
    const { react, vue } = await serverBoth(
      reactCard({ ...base, className: "mt-4" }),
      () => vueCard({ ...base, class: "mt-4" }),
    );
    expect(react).toContain("mt-4");
    expect(vue).toBe(react);
  });
});

describe("KozmosManoeuvreCard does what React's does", () => {
  useOverlayPage();

  /**
   * A product's navigation screen in each framework: a control of its own,
   * and a card it opens (`answers`) or leaves as it is.
   */
  const screen = (answers: boolean) => {
    const app = shared({ expanded: false });
    return {
      app,
      draw: {
        react: (on: (name: string) => (...args: unknown[]) => void) => () => {
          const { expanded } = app.useReact();
          return e(
            React.Fragment,
            null,
            e("button", { type: "button" }, "Next step"),
            reactCard({
              ...base,
              expanded,
              onToggle: () => {
                on("toggle")();
                if (answers) app.set({ expanded: !expanded });
              },
            }),
          );
        },
        vue: (on: (name: string) => (...args: unknown[]) => void) => () => {
          const { expanded } = app.vue();
          return h(Fragment, [
            h("button", { type: "button" }, "Next step"),
            h(
              KozmosManoeuvreCard,
              {
                type: "escalator-up",
                instruction: escalator,
                detail: "40 m",
                expanded,
                onToggle: (...args: unknown[]) => {
                  on("toggle")(...args);
                  if (answers) app.set({ expanded: !expanded });
                },
              },
              () => [h(KozmosItinerary, route)],
            ),
          ]);
        },
      },
    };
  };
  const instruction = () => buttonNamed(escalator);
  const group = () => $('[role="group"]');
  const next = () => buttonNamed("Next step");
  /** The bar, by its place: closed, it is hidden from assistive technology. */
  const bar = () => $("section > button:last-child");
  const named = {
    instruction: `${escalator}, 40 m`,
    itinerary: "Itinerary",
    next: "Next step",
  };

  it("toggle fires as React's onToggle, from the instruction and from the bar, and the card waits for the product", async () => {
    const { app, draw } = screen(false);
    const { react, vue } = await run(
      draw,
      [() => instruction().click(), () => bar().click()],
      app.reset,
    );
    expect(react.calls).toEqual([["toggle"], ["toggle"]]);
    expect(react.pages[2]).toBe(react.pages[0]);
    expect(vue).toEqual(react);
  });

  it(
    "focus goes with the disclosure, opened and closed, twice over",
    async () => {
      const { app, draw } = screen(true);
      const at: string[] = [];
      const see = (step: () => void | Promise<void>) => [
        step,
        () => void at.push(focused()),
      ];
      const { react, vue } = await run(
        draw,
        [
          () => instruction().focus(),
          ...see(() => instruction().click()),
          () => bar().focus(),
          ...see(() => bar().click()),
          ...see(() => instruction().click()),
          // Focus inside the itinerary's group goes back with it too.
          ...see(() => bar().click()),
        ],
        app.reset,
      );
      const once = [
        named.itinerary,
        named.instruction,
        named.itinerary,
        named.instruction,
      ];
      expect(at).toEqual([...once, ...once]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );

  it(
    "a change of the product's moves focus only when it was in the part that went",
    async () => {
      const { app, draw } = screen(true);
      const at: string[] = [];
      const see = (step: () => void | Promise<void>) => [
        step,
        () => void at.push(focused()),
      ];
      const { react, vue } = await run(
        draw,
        [
          () => next().focus(),
          ...see(() => app.set({ expanded: true })),
          ...see(() => app.set({ expanded: false })),
          () => instruction().focus(),
          ...see(() => app.set({ expanded: true })),
          () => group().focus(),
          ...see(() => app.set({ expanded: false })),
        ],
        app.reset,
      );
      const once = [named.next, named.next, named.itinerary, named.instruction];
      expect(at).toEqual([...once, ...once]);
      expect(vue.pages).toEqual(react.pages);
    },
    STEPS_TIMEOUT,
  );

  it(
    "follows a pointer that takes focus, leaves alone focus it did not take, and never rests on the silent bar",
    async () => {
      const { app, draw } = screen(true);
      const at: string[] = [];
      const see = (step: () => void | Promise<void>) => [
        step,
        () => void at.push(focused()),
      ];
      const { react, vue } = await run(
        draw,
        [
          // Chromium's press focuses what it presses.
          ...see(() => press(instruction())),
          ...see(() => press(bar())),
          // WebKit's and Firefox's on macOS leave focus where it was.
          () => next().focus(),
          ...see(() => instruction().click()),
          ...see(() => bar().click()),
          // The closed bar takes no focus from a press, and still opens.
          ...see(() => press(bar())),
        ],
        app.reset,
      );
      const once = [
        named.itinerary,
        named.instruction,
        named.next,
        named.next,
        named.next,
      ];
      expect(at).toEqual([...once, ...once]);
      expect(react.pages.at(-1)).toContain('aria-label="Hide itinerary"');
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );
});
