// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { Flag01 } from "@kozmos-ds/icons";
import { Flag01 as Flag01Vue } from "@kozmos-ds/icons/vue";
import { h } from "vue";
import {
  KozmosLocationPin,
  KozmosLocationPinMove,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import {
  body,
  e,
  mountReact,
  mountVue,
  read,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both: React's Results, Selected, Featured, OnAMap and RightToLeft stand
 * several pins on a stretch of map, with the meta's press and open (so each
 * pin is a button). Then, mounted, what React's tests cover
 * (LocationPin.test.tsx) and what the SDK plan names for S1: the double tap
 * (decisions 71 and 72: the first press is the ordinary press, the second
 * within the platform's time opens once, a quick third does nothing, a
 * counted double click opens, a pin without `open` presses on every tap),
 * the keyboard (Enter opens the current pin or an open-only pin, once
 * however long held, and presses any other; Space always presses), the open
 * hint read only while Enter opens, the double click and a second touch tap
 * kept from the map only while the pin opens, a disabled pin a disabled
 * button that lets pointers through, and the analytics each reports.
 */
const noop = () => {};
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const logo = element("img", {
  alt: "",
  src: `data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="8" fill="#C8102E"/><text x="20" y="26" font-family="Arial, sans-serif" font-size="16" font-weight="700" fill="#fff" text-anchor="middle">HC</text></svg>',
  )}`,
});
const flag: Drawn = { react: Flag01, vue: Flag01Vue };
/** A pin as the stories draw it: the meta's press and open, and its args. */
const pin = (props: Record<string, unknown>): Drawn => {
  const { markerContent, icon, ...rest } = props;
  return slotted(
    KozmosReact.LocationPin,
    KozmosLocationPin,
    { onClick: noop, onOpen: noop, ...rest },
    {
      ...(markerContent ? { markerContent: [logo] } : {}),
      ...(icon ? { icon: [flag] } : {}),
    },
  );
};
/** React's story's MapStandIn, with a Spot for each pin. */
const onTheMap = (pins: Record<string, unknown>[]) =>
  element(
    "div",
    {
      style: {
        display: "flex",
        gap: "8px",
        padding: "72px 16px 24px",
        borderRadius: "16px",
        background: "var(--primitives-colors-background-100)",
      },
    },
    pins.map((each) =>
      element(
        "div",
        { style: { position: "relative", width: "64px", height: "8px" } },
        [
          element(
            "div",
            { style: { position: "absolute", left: "50%", top: "0" } },
            [pin(each)],
          ),
        ],
      ),
    ),
  );
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));

describe("KozmosLocationPin draws what React's LocationPin draws", () => {
  it("Results: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        { label: "Result 1, Harbour Coffee Co.", number: 1 },
        { label: "Result 12, Tessel Shoes", number: 12 },
        { label: "Result 128, Gate B12", number: 128 },
        { label: "Baskin-Robbins" },
      ]),
    );
    expect(react).toContain("kozmos-location-pin-pill-dot");
    expect(react).toContain('"128"');
    expect(vue).toBe(react);
  });

  it("Selected: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        { label: "Result 1, Harbour Coffee Co.", number: 1 },
        {
          label: "Result 2, Tessel Shoes, selected",
          number: 2,
          selected: true,
        },
        { label: "Result 3, Baskin-Robbins", number: 3 },
        { label: "Gate B12, selected", selected: true },
      ]),
    );
    expect(react).toContain('aria-current="location"');
    // Enter opens a selected pin, and says so.
    expect(react).toContain("Press Enter to open details");
    expect(vue).toBe(react);
  });

  it("Featured: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        { featured: true, label: "Harbour Coffee Co.", markerContent: true },
        {
          featured: true,
          label: "Harbour Coffee Co., selected",
          markerContent: true,
          selected: true,
        },
        { featured: true, label: "Tessel Shoes" },
      ]),
    );
    expect(react).toContain('aria-label="Harbour Coffee Co., Featured"');
    expect(react).toContain("data:image/svg+xml");
    expect(vue).toBe(react);
  });

  it("Status: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        { label: "Beacon 11, skipped", number: 11, status: "neutral" },
        { label: "Beacon 12, installed", number: 12, status: "success" },
        {
          label: "Beacon 13, installed but not saved",
          number: 13,
          status: "alert",
        },
        { label: "Beacon 14, not heard", number: 14, status: "danger" },
      ]),
    );
    expect(react.match(/data-kind="status"/g)).toHaveLength(4);
    // Each in its own tone's surface.
    for (const status of ["neutral", "success", "alert", "danger"])
      expect(react).toContain(`--semantics-emotion-${status}-surface`);
    expect(vue).toBe(react);
  });

  it("StatusSelected: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        {
          label: "Beacon 12, installed, selected",
          number: 12,
          selected: true,
          status: "success",
        },
        {
          label: "Beacon 14, not heard, selected",
          selected: true,
          status: "danger",
        },
        {
          icon: true,
          label: "Beacon 15, left for the site team",
          status: "neutral",
        },
        { label: "Beacon 16, skipped", status: "neutral" },
      ]),
    );
    expect(react.match(/data-kind="status"/g)).toHaveLength(2);
    expect(vue).toBe(react);
  });

  it("Route: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        { label: "Start, Door 6", route: "start", externalLabel: "Door 6" },
        { label: "Stop 1, Florist", route: "stop", externalLabel: "Florist" },
        {
          label: "End, Dining Hall",
          route: "end",
          externalLabel: "Dining Hall",
        },
      ]),
    );
    expect(react.match(/data-kind="route"/g)).toHaveLength(3);
    expect(react).toContain("translate(-50%, calc(-100% + 2.37px))");
    expect(vue).toBe(react);
  });

  it("Moved: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { style: { position: "relative" } }, [
        slotted(KozmosReact.LocationPinMove, KozmosLocationPinMove, {
          from: { x: 48, y: 104 },
          to: { x: 208, y: 64 },
          label: "Beacon 7, its old place",
        }),
        element("div", { style: { left: "208px", top: "64px" } }, [
          pin({
            label: "Beacon 7, moved, selected",
            number: 7,
            selected: true,
          }),
        ]),
      ]),
    );
    expect(react).toContain("<line");
    expect(vue).toBe(react);
  });

  it.each([
    ["on the old place still, with no line", { x: 20, y: 20 }],
    ["up and to the left", { x: -40, y: -9 }],
  ])("a move %s", async (_name, to) => {
    const { react, vue } = await both(
      slotted(KozmosReact.LocationPinMove, KozmosLocationPinMove, {
        from: { x: 20, y: 20 },
        to,
        label: "Old place",
        class: undefined,
        "data-beacon": "7",
      }),
    );
    expect(react).toContain('data-beacon="7"');
    expect(vue).toBe(react);
  });

  it("OnAMap: draws what React's story draws", async () => {
    const { react, vue } = await both(
      onTheMap([
        { label: "Result 1, Tessel Shoes", number: 1 },
        { featured: true, label: "Harbour Coffee Co.", markerContent: true },
        {
          label: "Result 3, Baskin-Robbins, selected",
          number: 3,
          selected: true,
        },
        { label: "Result 4, Gate B12", number: 4 },
      ]),
    );
    expect(react).toContain('data-kind="featured"');
    expect(vue).toBe(react);
  });

  it("RightToLeft: draws what React's story draws", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      props: { dir: "rtl", theme: "light" },
      children: [
        onTheMap([
          { label: "النتيجة 1، برجر كنج", number: 1 },
          { label: "النتيجة 2، مقهى هاربور", number: 2, selected: true },
          { featured: true, label: "مقهى هاربور", markerContent: true },
        ]),
      ],
    });
    expect(react).toContain('dir="rtl"');
    expect(vue).toBe(react);
  });

  it.each([
    ["a marker with no action", { label: "Baskin-Robbins" }],
    [
      "a place, over featured and a number",
      { place: true, featured: true, number: 3 },
    ],
    [
      "a featured place, over a number",
      { featured: true, number: 3, featuredLabel: "Empfohlen" },
    ],
    [
      "a result with its card",
      { number: 1, selected: true, resultId: "card-1", onClick: noop },
    ],
    ["disabled, with an action", { number: 5, disabled: true, onOpen: noop }],
    ["disabled, without an action", { number: 5, disabled: true }],
    ["open alone", { number: 4, onOpen: noop, openHint: "Appuyez sur Entrée" }],
    ["press alone", { number: 4, onClick: noop }],
    [
      "a state, over featured",
      { status: "alert", featured: true, label: "Beacon 13, not saved" },
    ],
    [
      "a state, disabled",
      { status: "success", disabled: true, onClick: noop, label: "Beacon 17" },
    ],
    [
      "a place, over a state",
      { status: "success", place: true, label: "Beacon 18" },
    ],
    [
      "a route's point, over a state and featured, with the app's own style",
      {
        route: "stop",
        status: "alert",
        featured: true,
        label: "Stop 1, Florist",
        style: { zIndex: "3" },
      },
    ],
    [
      "a route's end, disabled",
      { route: "end", disabled: true, onClick: noop, label: "End, Gate B12" },
    ],
    [
      "a route's point, chosen",
      { route: "stop", selected: true, label: "Stop 1, Florist" },
    ],
    [
      "a place, over a route's point",
      { route: "end", place: true, label: "End, Dining Hall" },
    ],
    ["a place to open", { place: true, onClick: noop, onOpen: noop }],
    // The words stay at the side asked for, physically, in either direction.
    ...(["top", "right", "bottom", "left"] as const).map(
      (labelPlacement) =>
        [
          `words at the ${labelPlacement}`,
          { number: 2, externalLabel: "Harbour Coffee Co.", labelPlacement },
        ] as [string, Record<string, unknown>],
    ),
  ])("%s", async (_name, props) => {
    const rest = Object.fromEntries(
      Object.entries(props).filter(([key]) => key !== "markerContent"),
    );
    const { react, vue } = await both(
      slotted(KozmosReact.LocationPin, KozmosLocationPin, rest),
    );
    expect(react).toContain('data-kozmos-density="touch"');
    expect(vue).toBe(react);
  });

  it("right to left, the words keep their physical side", async () => {
    for (const labelPlacement of ["left", "right"]) {
      const { react, vue } = await renderBoth({
        react: KozmosReact.ThemeProvider,
        vue: KozmosThemeProvider,
        props: { dir: "rtl" },
        children: [
          slotted(KozmosReact.LocationPin, KozmosLocationPin, {
            number: 2,
            externalLabel: "مقهى هاربور",
            labelPlacement,
          }),
        ],
      });
      expect(react).toContain(`data-placement="${labelPlacement}"`);
      expect(vue).toBe(react);
    }
  });

  it("puts an app's description beside the open hint", async () => {
    const { react, vue } = await renderBoth(
      inTheme(
        slotted(KozmosReact.LocationPin, KozmosLocationPin, {
          number: 2,
          selected: true,
          onClick: noop,
          onOpen: noop,
          "aria-describedby": "caller-note",
        }),
      ),
      { keepIds: ["caller-note"] },
    );
    expect(react).toMatch(/aria-describedby="caller-note id-1"/);
    expect(vue).toBe(react);
  });
});

// --------------------------------------------------------------------------
// Mounted: what a press, a key and a touch do, in both.
// --------------------------------------------------------------------------

/** A click with its own count and time, as a browser stamps them. */
const pressAt = (target: Element, detail: number, timeStamp: number) => {
  const event = new MouseEvent("click", {
    bubbles: true,
    cancelable: true,
    detail,
  });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  target.dispatchEvent(event);
};
const keyDown = (target: Element, key: string, repeat = false) =>
  target.dispatchEvent(
    new KeyboardEvent("keydown", {
      key,
      repeat,
      bubbles: true,
      cancelable: true,
    }),
  );
const touch = (target: Element, type: string, timeStamp: number) => {
  const event = new Event(type, { bubbles: true, cancelable: true });
  Object.defineProperty(event, "timeStamp", { value: timeStamp });
  target.dispatchEvent(event);
};

type Step = (pin: HTMLElement) => void;
interface Heard {
  click: number;
  open: number;
  /** What the map, a listener above the pin, heard. */
  map: Record<string, number>;
  events: Omit<KozmosAnalyticsEvent, "timestamp">[];
  pages: string[];
}

/**
 * The pin mounted with `props` (and a press and an open when asked), alone
 * in the page in each framework; each step run on it, the page read after
 * each, and what the press, the open and a map above the pin heard.
 */
async function run(
  props: Record<string, unknown>,
  listens: { click?: boolean; open?: boolean },
  steps: Step[],
) {
  const once = async (framework: "react" | "vue"): Promise<Heard> => {
    const heard: Heard = { click: 0, open: 0, map: {}, events: [], pages: [] };
    const events: KozmosAnalyticsEvent[] = [];
    const handlers = {
      ...(listens.click && { onClick: () => heard.click++ }),
      ...(listens.open && { onOpen: () => heard.open++ }),
    };
    const page =
      framework === "react"
        ? await mountReact(
            () => e(KozmosReact.LocationPin, { ...props, ...handlers }),
            events,
          )
        : await mountVue(
            // Named, not spread: an absent listener is undefined, which Vue's
            // pin reads as none, as React's does.
            () =>
              h(KozmosLocationPin, {
                ...props,
                onClick: handlers.onClick,
                onOpen: handlers.onOpen,
              }),
            events,
          );
    heard.pages.push(page);
    const map = (event: Event) => {
      heard.map[event.type] = (heard.map[event.type] ?? 0) + 1;
    };
    const types = ["dblclick", "touchstart", "touchend"];
    for (const type of types) document.body.addEventListener(type, map);
    const element = document.querySelector<HTMLElement>(
      ".kozmos-location-pin",
    )!;
    try {
      for (const step of steps) {
        if (framework === "react") await act(async () => step(element));
        else step(element);
        await settle();
        heard.pages.push(body());
      }
    } finally {
      for (const type of types) document.body.removeEventListener(type, map);
    }
    heard.events = read(events);
    return heard;
  };
  const react = await once("react");
  const vue = await once("vue");
  return { react, vue };
}

describe("KozmosLocationPin does what React's LocationPin does", () => {
  useOverlayPage();

  it(
    "open fires as React's onOpen: a double tap is one press, then one open (decision 71)",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await run(
        { label: "Result 1", number: 1 },
        { click: true, open: true },
        [
          (pin) => pressAt(pin, 1, 1_000),
          (pin) => pressAt(pin, 2, 1_200),
          // A quick third tap does nothing, as on SwiftUI and Compose.
          (pin) => pressAt(pin, 1, 1_300),
        ],
      );
      expect(react).toMatchObject({ click: 1, open: 1 });
      expect(react.events).toEqual([
        {
          component: "LocationPin",
          eventName: "location_pin_clicked",
          properties: { kind: "result", number: 1, selected: false },
        },
        {
          component: "LocationPin",
          eventName: "location_pin_opened",
          properties: { kind: "result", number: 1 },
        },
      ]);
      expect(vue).toEqual(react);
    },
  );

  it(
    "times a touch browser's taps, each a click of 1: a second within 300 ms opens, a later one presses",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await run(
        { label: "Result 1", number: 1 },
        { click: true, open: true },
        [
          (pin) => pressAt(pin, 1, 1_000),
          (pin) => pressAt(pin, 1, 1_250),
          (pin) => pressAt(pin, 1, 5_000),
          (pin) => pressAt(pin, 1, 5_400),
          // A triple click's third press runs nothing.
          (pin) => pressAt(pin, 2, 5_500),
          (pin) => pressAt(pin, 3, 5_600),
        ],
      );
      expect(react).toMatchObject({ click: 3, open: 2 });
      expect(vue).toEqual(react);
    },
  );

  it("presses on every tap without an open, as before", async () => {
    const { react, vue } = await run(
      { label: "Result 3", number: 3 },
      { click: true },
      [(pin) => pressAt(pin, 1, 1_000), (pin) => pressAt(pin, 2, 1_100)],
    );
    expect(react).toMatchObject({ click: 2, open: 0 });
    expect(vue).toEqual(react);
  });

  it(
    "opens by keyboard with Enter once it's the current pin, and Space still presses",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const { react, vue } = await run(
        { label: "Result 2", number: 2, selected: true },
        { click: true, open: true },
        [
          (pin) => keyDown(pin, "Enter"),
          // A held Enter opens once.
          (pin) => keyDown(pin, "Enter", true),
          (pin) => keyDown(pin, " "),
          (pin) => keyDown(pin, "x"),
        ],
      );
      expect(react).toMatchObject({ click: 1, open: 1 });
      expect(vue).toEqual(react);
    },
  );

  it.each([
    [
      "before it's selected, Enter presses",
      { number: 3 },
      { click: true, open: true },
    ],
    ["a place opens on Enter", { place: true }, { click: true, open: true }],
    ["an open-only pin opens on Enter", { number: 4 }, { open: true }],
    [
      "a press-only pin presses on Enter and Space",
      { number: 4 },
      { click: true },
    ],
    [
      "a disabled pin never opens or presses",
      { number: 2, selected: true, disabled: true },
      { click: true, open: true },
    ],
    ["a pin with no action takes no key", { number: 2 }, {}],
  ] as const)("%s", async (_name, props, listens) => {
    const { react, vue } = await run({ label: "Pin", ...props }, listens, [
      (pin) => keyDown(pin, "Enter"),
      (pin) => keyDown(pin, " "),
    ]);
    expect(vue).toEqual(react);
  });

  it("activating a disabled pin, as assistive technology does, runs nothing", async () => {
    const { react, vue } = await run(
      { label: "Unavailable", number: 5, disabled: true },
      { click: true, open: true },
      [(pin) => pin.click(), (pin) => pressAt(pin, 2, 2_000)],
    );
    expect(react).toMatchObject({ click: 0, open: 0 });
    expect(react.pages[0]).toContain('aria-disabled="true"');
    expect(react.pages[0]).not.toContain("data-interactive");
    expect(vue).toEqual(react);
  });

  it("keeps the double click from the map while it opens, and only then", async () => {
    const dblclick = (pin: HTMLElement) =>
      pin.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    const opens = await run({ label: "Result 4", number: 4 }, { open: true }, [
      dblclick,
    ]);
    expect(opens.react.map).toEqual({});
    expect(opens.vue).toEqual(opens.react);
    const presses = await run(
      { label: "Result 4", number: 4 },
      { click: true },
      [dblclick],
    );
    expect(presses.react.map).toEqual({ dblclick: 1 });
    expect(presses.vue).toEqual(presses.react);
  });

  it(
    "keeps a second touch tap from the map while it opens (MapLibre's 500 ms), and only then",
    { timeout: STEPS_TIMEOUT },
    async () => {
      const taps: Step[] = [
        (pin) => touch(pin, "touchstart", 1_000),
        (pin) => touch(pin, "touchend", 1_050),
        // Within 500 ms of the first tap's end: kept from the map.
        (pin) => touch(pin, "touchstart", 1_400),
        (pin) => touch(pin, "touchend", 1_450),
        // A third, quick, is a first again: it reaches the map.
        (pin) => touch(pin, "touchstart", 1_500),
        (pin) => touch(pin, "touchend", 1_550),
        // Long after: the map's.
        (pin) => touch(pin, "touchstart", 5_000),
        (pin) => touch(pin, "touchend", 5_050),
      ];
      const opens = await run(
        { label: "Result 4", number: 4 },
        { click: true, open: true },
        taps,
      );
      expect(opens.react.map).toEqual({ touchstart: 3, touchend: 3 });
      expect(opens.vue).toEqual(opens.react);
      const presses = await run(
        { label: "Result 4", number: 4 },
        { click: true },
        taps,
      );
      expect(presses.react.map).toEqual({ touchstart: 4, touchend: 4 });
      expect(presses.vue).toEqual(presses.react);
      const disabled = await run(
        { label: "Result 4", number: 4, disabled: true },
        { open: true },
        taps,
      );
      expect(disabled.react.map).toEqual({ touchstart: 4, touchend: 4 });
      expect(disabled.vue).toEqual(disabled.react);
    },
  );

  it("says how to open it only while Enter opens, beside the caller's description", async () => {
    for (const [props, listens] of [
      [
        { selected: true, "aria-describedby": "caller-note" },
        { click: true, open: true },
      ],
      [
        { openHint: "Appuyez sur Entrée pour ouvrir" },
        { click: true, open: true },
      ],
      [
        { selected: true, openHint: "Appuyez sur Entrée pour ouvrir" },
        { click: true, open: true },
      ],
      [{ selected: true, disabled: true }, { open: true }],
    ] as const) {
      const { react, vue } = await run(
        { label: "Result 2", number: 2, ...props },
        listens,
        [],
      );
      expect(vue.pages).toEqual(react.pages);
    }
    const hinted = await run(
      { label: "Result 2", number: 2, selected: true },
      { open: true },
      [],
    );
    expect(hinted.react.pages[0]).toMatch(
      /aria-describedby="id-1"[\s\S]*<span hidden id="id-1">\s*"Press Enter to open details"/,
    );
  });

  it("a state or a route's point with no label warns where Vue's types can't refuse it", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    try {
      const warned = () =>
        warn.mock.calls.filter(([text]) => /has no label/.test(String(text)))
          .length;
      await mountVue(
        () =>
          h(KozmosLocationPin, {
            label: "Beacon 12, installed",
            status: "success",
          }),
        [],
      );
      expect(warned()).toBe(0);
      await mountVue(() => h(KozmosLocationPin, { status: "success" }), []);
      expect(warned()).toBe(1);
      await mountVue(() => h(KozmosLocationPin, { route: "start" }), []);
      expect(warned()).toBe(2);
    } finally {
      warn.mockRestore();
    }
  });

  it(
    "featured, place, state and route pins report their kind",
    { timeout: STEPS_TIMEOUT },
    async () => {
      for (const props of [
        { featured: true },
        { place: true },
        { status: "success" },
        { route: "stop" },
      ]) {
        const { react, vue } = await run(
          { label: "Harbour Coffee Co.", ...props },
          { click: true, open: true },
          [(pin) => pressAt(pin, 1, 1_000), (pin) => pressAt(pin, 2, 1_100)],
        );
        expect(react.events.map((event) => event.properties)).toEqual([
          {
            kind: Object.keys(props)[0],
            number: undefined,
            selected: false,
          },
          { kind: Object.keys(props)[0], number: undefined },
        ]);
        expect(vue).toEqual(react);
      }
    },
  );
});
