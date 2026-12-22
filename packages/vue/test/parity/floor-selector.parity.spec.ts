// @vitest-environment jsdom
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
// The shell's popup region is React's own context, not exported: React's
// part is drawn from its source here, beside the context it reads.
import { FloorSelector as ReactFloorSelector } from "../../../react/src/components/FloorSelector/FloorSelector";
import { MapPopupRegionContext } from "../../../react/src/components/AdaptiveMapShell/map-popup-region";
import { MapShellPresentationContext } from "../../../react/src/components/AdaptiveMapShell/map-shell-presentation";
import { ThemeProvider as ReactThemeProvider } from "../../../react/src/components/ThemeProvider/ThemeProvider";
import { defineComponent, h, ref, type PropType } from "vue";
import { KozmosFloorSelector, KozmosThemeProvider } from "../../src/index";
import {
  provideMapPopupRegion,
  provideMapShellPresentation,
  type MapPopupRegion,
  type MapShellPresentation,
} from "../../src/components/shared/mapShell";
import type { KozmosAnalyticsEvent } from "../../src/theme/injection";
import {
  body,
  button,
  e,
  focused,
  key,
  mountReact,
  mountVue,
  press,
  read,
  serverBoth,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";

/**
 * FloorSelector in both, beyond what its stories draw (the stories parity
 * checks draw those): every variant on a server, with counts, the
 * visitor's level, a closed level and an unknown selection; then, mounted,
 * what React's tests cover (FloorSelector.test.tsx): a choice from each
 * variant heard alike (`update:selectedFloor`, then `floor-select`, as
 * React's onFloorSelect), with its analytics; the collapsible's column
 * opening on the current level, its levels sized to the tile, closing on a
 * choice, Escape, a tap outside or the tile again, focus back on the tile,
 * a closed level that cannot be chosen, the opening reported; its hints,
 * which open on a visitor's focus and never on focus it moves itself; the
 * map's popup region (the shell's key, given on its own as React's context
 * is; the real shell gives it in adaptive-map-shell-keys.parity.spec.ts)
 * that keeps the column shut; and GAP-233's closing column, inert and
 * taking no pointer.
 */
type Props = Record<string, unknown>;

const floors = [
  { id: "2", label: "Second floor", shortLabel: "2F" },
  { id: "1", label: "First floor", shortLabel: "1F" },
  { id: "g", label: "Ground floor", shortLabel: "GF" },
];
const switcherLevels = [
  { id: "3", label: "Third floor", shortLabel: "3F" },
  { id: "2", label: "Second floor", shortLabel: "2F", resultCount: 3 },
  { id: "1", label: "First floor", shortLabel: "1F" },
  { id: "g", label: "Ground floor", shortLabel: "GF", disabled: true },
];

const asVue = ({ className, ...rest }: Props) => ({
  ...rest,
  ...(className === undefined ? {} : { class: className }),
});

useOverlayPage();

describe("KozmosFloorSelector draws what React's FloorSelector draws", () => {
  it.each<[string, Props]>([
    ["the vertical list", { floors, selectedFloor: "1" }],
    [
      "the horizontal list, a closed level",
      {
        floors: [
          ...floors,
          { id: "b", label: "Basement", shortLabel: "B", disabled: true },
        ],
        selectedFloor: "g",
        variant: "horizontal-list",
      },
    ],
    [
      "the list's counts, opted in, only above zero",
      {
        floors: [
          { id: "2", label: "Second floor", shortLabel: "2F", resultCount: 1 },
          { id: "1", label: "First floor", shortLabel: "1F", resultCount: 0 },
          { id: "g", label: "Ground floor", shortLabel: "GF", resultCount: -2 },
        ],
        selectedFloor: "2",
        showResultCounts: true,
      },
    ],
    [
      "counts in the product's words",
      {
        floors: [
          { id: "1", label: "Ebene 1", shortLabel: "1", resultCount: 4 },
        ],
        selectedFloor: "1",
        showResultCounts: true,
        resultCountLabel: (count: number) => `${count} Treffer`,
      },
    ],
    [
      "counts supplied but not opted in",
      {
        floors: [
          { id: "1", label: "First floor", shortLabel: "1F", resultCount: 3 },
        ],
        selectedFloor: "1",
      },
    ],
    ["the stepper", { floors, selectedFloor: "1", variant: "compact-stepper" }],
    [
      "the stepper at the top, in the product's words",
      {
        floors,
        selectedFloor: "2",
        variant: "compact-stepper",
        previousFloorLabel: "Etage hoch",
        nextFloorLabel: "Etage runter",
      },
    ],
    [
      "the stepper on an unknown selection",
      { floors, selectedFloor: "x", variant: "compact-stepper" },
    ],
    [
      "the collapsible tile",
      { floors, selectedFloor: "1", variant: "collapsible" },
    ],
    [
      "the tile on the visitor's level",
      { floors, selectedFloor: "1", variant: "collapsible", userFloor: "1" },
    ],
    [
      "the tile off the visitor's level",
      { floors, selectedFloor: "2", variant: "collapsible", userFloor: "1" },
    ],
    [
      "the tile with no direction past closed levels",
      {
        floors: switcherLevels,
        selectedFloor: "1",
        variant: "collapsible",
      },
    ],
    [
      "the tile on an unknown selection",
      { floors, selectedFloor: "x", variant: "collapsible" },
    ],
    [
      "the tile with no levels",
      { floors: [], selectedFloor: "1", variant: "collapsible" },
    ],
    [
      "its own name, class and attributes",
      {
        floors,
        selectedFloor: "1",
        label: "Levels",
        className: "m-2",
        "data-testid": "levels",
        role: "radiogroup",
      },
    ],
  ])("%s, on a server", async (_name, props) => {
    const { react, vue } = await serverBoth(
      e(KozmosReact.FloorSelector, props as never),
      () => h(KozmosFloorSelector, asVue(props) as never),
    );
    // Reka's popover trigger writes an id of its own as it draws, and names
    // the column only while open: Vue's takes the id off once mounted (the
    // mounted drawings below), so a server's HTML still has it.
    expect(vue.replace(/ id="id-\d+"/, "")).toBe(
      react.replace(/ aria-controls="[^"]*"/, ""),
    );
  });
});

/** Both parts, each with the choices and the analytics it sent. */
function harness(props: Props) {
  const heard = { react: [] as unknown[], vue: [] as unknown[] };
  const events = {
    react: [] as KozmosAnalyticsEvent[],
    vue: [] as KozmosAnalyticsEvent[],
  };
  const React_ = () => {
    const [selected, setSelected] = React.useState(
      props.selectedFloor as string,
    );
    return e(KozmosReact.FloorSelector, {
      ...(props as never),
      selectedFloor: selected,
      onFloorSelect: (floor: string) => {
        heard.react.push(["floorSelect", floor]);
        setSelected(floor);
      },
    });
  };
  const Vue_ = defineComponent({
    setup() {
      const selected = ref(props.selectedFloor as string);
      return () =>
        h(KozmosFloorSelector, {
          ...(asVue(props) as never),
          selectedFloor: selected.value,
          "onUpdate:selectedFloor": (floor: string) => {
            heard.vue.push(["update:selectedFloor", floor]);
            selected.value = floor;
          },
          onFloorSelect: (floor: string) =>
            heard.vue.push(["floorSelect", floor]),
        });
    },
  });
  return {
    heard,
    events,
    react: () => mountReact(() => e(React_), events.react),
    vue: () => mountVue(() => h(Vue_), events.vue),
  };
}

const tile = () =>
  document.querySelector<HTMLButtonElement>('[role="group"] > button')!;
/** A level of the column, by its name. */
const level = (name: string) =>
  [
    ...document.querySelectorAll<HTMLButtonElement>('[role="dialog"] button'),
  ].find((b) => b.getAttribute("aria-label") === name)!;

describe("KozmosFloorSelector's choices are heard as React's", () => {
  it.each<[string, Props, (string | undefined)[]]>([
    [
      "the vertical list",
      { floors, selectedFloor: "1" },
      ["Ground floor", "Second floor"],
    ],
    [
      "the horizontal list",
      { floors, selectedFloor: "1", variant: "horizontal-list" },
      ["Second floor"],
    ],
    [
      "the stepper, up and down, and not past the top",
      { floors, selectedFloor: "1", variant: "compact-stepper" },
      ["Floor up", "Floor up", "Floor down", "Floor down"],
    ],
  ])(
    "%s: each choice, its v-model and its analytics",
    async (_name, props, presses) => {
      const both = harness(props);
      const drawn: string[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        for (const name of presses) {
          await act(async () => {
            await press(button(name!)!);
          });
          await settle();
        }
        drawn.push(body());
      }
      expect(drawn[1]).toBe(drawn[0]);
      // The v-model hears each choice React's callback hears, just before
      // the React-named event.
      const chosen = both.heard.react.map(([, floor]) => floor);
      expect(chosen.length).toBeGreaterThan(0);
      expect(both.heard.vue).toEqual(
        chosen.flatMap((floor) => [
          ["update:selectedFloor", floor],
          ["floorSelect", floor],
        ]),
      );
      expect(read(both.events.vue)).toEqual(read(both.events.react));
      expect(read(both.events.react).map((event) => event.eventName)).toContain(
        "floor_selected",
      );
    },
    STEPS_TIMEOUT,
  );
});

describe("KozmosFloorSelector's collapsible behaves as React's", () => {
  const collapsible = {
    floors: switcherLevels,
    selectedFloor: "1",
    variant: "collapsible",
    userFloor: "2",
    showResultCounts: true,
  };

  it(
    "opens on the current level, its levels sized to the tile, and reports it",
    async () => {
      const both = harness(collapsible);
      const drawn: { html: string; focus: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        // The tile's size, as a map control's surface or text zoom gives it.
        Object.defineProperty(tile(), "offsetHeight", {
          value: 52,
          configurable: true,
        });
        Object.defineProperty(tile(), "offsetWidth", {
          value: 48,
          configurable: true,
        });
        await act(async () => {
          await press(tile());
        });
        await settle();
        drawn.push({ html: body(), focus: focused() });
      }
      expect(drawn[0].html).toContain('aria-expanded="true"');
      expect(drawn[0].html).toContain("height:52px");
      expect(drawn[0].focus).toBe("First floor");
      expect(drawn[1]).toEqual(drawn[0]);
      expect(read(both.events.vue)).toEqual(read(both.events.react));
      expect(read(both.events.react).map((event) => event.eventName)).toContain(
        "floor_selector_expanded",
      );
    },
    STEPS_TIMEOUT,
  );

  it.each<[string, () => Promise<void>]>([
    [
      "a choice: closes, hands focus to the tile, which names the new level",
      async () => {
        await press(button("Third floor")!);
      },
    ],
    [
      "Escape: closes without choosing",
      async () => {
        key(document.activeElement!, "Escape");
      },
    ],
    [
      "a closed level: chooses nothing, and stays open",
      async () => {
        // A disabled button takes no pointer: the press lands on the
        // tooltip's focusable wrapper around it.
        await press(button("Ground floor")!.parentElement!);
      },
    ],
    [
      "the tile again: closes, as a screen reader can while the column covers it",
      async () => {
        tile().click();
      },
    ],
    [
      "a tap outside, on the page: closes, focus back on the tile",
      async () => {
        await press(document.body);
      },
    ],
  ])(
    "%s",
    async (_name, act_) => {
      const both = harness(collapsible);
      const drawn: { html: string; focus: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        await act(async () => {
          await press(tile());
        });
        await settle();
        await act(async () => {
          await act_();
        });
        await settle();
        await settle();
        drawn.push({ html: body(), focus: focused() });
      }
      expect(drawn[1]).toEqual(drawn[0]);
      expect(both.heard.vue).toEqual(
        both.heard.react.flatMap(([, floor]) => [
          ["update:selectedFloor", floor],
          ["floorSelect", floor],
        ]),
      );
      expect(read(both.events.vue)).toEqual(read(both.events.react));
    },
    STEPS_TIMEOUT,
  );

  it(
    "leaves focus where a tap outside put it, on another control",
    async () => {
      const drawn: { html: string; focus: string }[] = [];
      const reactTree = () =>
        e(
          "div",
          null,
          e(KozmosReact.FloorSelector, {
            ...(collapsible as never),
            onFloorSelect: () => {},
          }),
          e("input", { "aria-label": "Search" }),
        );
      const vueTree = () =>
        h("div", null, [
          h(KozmosFloorSelector, collapsible as never),
          h("input", { "aria-label": "Search" }),
        ]);
      for (const mount of [
        () => mountReact(reactTree),
        () => mountVue(vueTree),
      ]) {
        await mount();
        await act(async () => {
          await press(tile());
        });
        await settle();
        await act(async () => {
          await press(document.querySelector("input")!);
        });
        await settle();
        await settle();
        drawn.push({ html: body(), focus: focused() });
      }
      expect(drawn[0].focus).toBe("Search");
      expect(drawn[1]).toEqual(drawn[0]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "shows a level's full name on a visitor's focus, never on focus it moves itself",
    async () => {
      const both = harness({
        floors,
        selectedFloor: "1",
        variant: "collapsible",
      });
      const drawn: string[] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        // A visitor arriving at the tile: its hint, which describes nothing.
        await act(async () => {
          tile().focus();
        });
        await settle();
        drawn.push(body());
        // Opening moves focus to the current level: no hint opens there.
        await act(async () => {
          await press(tile());
        });
        await settle();
        drawn.push(body());
        // Escape moves it back to the tile: no hint opens there either.
        await act(async () => {
          key(document.activeElement!, "Escape");
        });
        await settle();
        await settle();
        drawn.push(body());
      }
      expect(drawn[0]).toContain('role="tooltip"');
      expect(drawn[0]).not.toContain("aria-describedby");
      expect(drawn[1]).not.toContain('role="tooltip"');
      expect(drawn.slice(3)).toEqual(drawn.slice(0, 3));
    },
    STEPS_TIMEOUT,
  );
});

/** The map's popup region, as the shell gives it. */
function inRegion(region: MapPopupRegion | null, props: Props) {
  // React's part from its source reads the source's theme: drawn in one,
  // and Vue's in a theme of its own as deep.
  const ReactHost = () =>
    e(
      ReactThemeProvider,
      null,
      e(
        MapPopupRegionContext.Provider,
        { value: region as never },
        e(ReactFloorSelector, { ...(props as never), onFloorSelect: () => {} }),
      ),
    );
  const VueHost = defineComponent({
    props: {
      region: {
        type: Object as PropType<MapPopupRegion | null>,
        default: null,
      },
    },
    setup(hostProps) {
      provideMapPopupRegion(() => hostProps.region);
      return () => h(KozmosFloorSelector, props as never);
    },
  });
  return {
    react: () => mountReact(() => e(ReactHost)),
    vue: () =>
      mountVue(() =>
        h(KozmosThemeProvider, null, () => h(VueHost, { region })),
      ),
  };
}

describe("KozmosFloorSelector's collapsible in the map's popup region, as React's", () => {
  it(
    "no room in the map: the tile does not open, and focus falls back where the region says",
    async () => {
      const drawn: { html: string; focus: string; fallbacks: number }[] = [];
      for (const side of ["react", "vue"] as const) {
        let fallbacks = 0;
        const region: MapPopupRegion = {
          boundary: null,
          available: false,
          focusFallback: () => {
            fallbacks += 1;
          },
        };
        await inRegion(region, {
          floors,
          selectedFloor: "1",
          variant: "collapsible",
        })[side]();
        await act(async () => {
          await press(tile());
        });
        await settle();
        drawn.push({ html: body(), focus: focused(), fallbacks });
      }
      expect(drawn[0].html).toContain('aria-expanded="false"');
      expect(drawn[1]).toEqual(drawn[0]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "room in the map: the column opens, held to the region",
    async () => {
      const drawn: { html: string; focus: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        const region: MapPopupRegion = {
          boundary: document.body,
          available: true,
          focusFallback: () => {},
        };
        await inRegion(region, {
          floors,
          selectedFloor: "1",
          variant: "collapsible",
        })[side]();
        await act(async () => {
          await press(tile());
        });
        await settle();
        drawn.push({ html: body(), focus: focused() });
      }
      expect(drawn[0].html).toContain('aria-expanded="true"');
      expect(drawn[1]).toEqual(drawn[0]);
    },
    STEPS_TIMEOUT,
  );
});

describe("KozmosFloorSelector's closing column, as React's (GAP-233)", () => {
  // jsdom runs no animation, so both would unmount the column as it closes.
  // A stylesheet that names an exit animation keeps it drawn, marked
  // closed, until its animationend, as React's own test holds it: each
  // computed style read fresh, as a browser's is live.
  let sheet: HTMLStyleElement;
  // Both presences read an animation's end by CSS.escape, which jsdom lacks.
  beforeAll(() => {
    if (!globalThis.CSS?.escape)
      Object.assign(globalThis, {
        CSS: { ...globalThis.CSS, escape: (value: string) => value },
      });
  });
  beforeEach(() => {
    const computed = window.getComputedStyle.bind(window);
    vi.spyOn(window, "getComputedStyle").mockImplementation(
      (element, pseudo) =>
        new Proxy({} as CSSStyleDeclaration, {
          get: (_, name) => {
            const live = computed(element, pseudo);
            const value = Reflect.get(live, name);
            return typeof value === "function" ? value.bind(live) : value;
          },
        }),
    );
    sheet = document.createElement("style");
    sheet.textContent =
      ".kozmos-floor-selector-list[data-state='open'] { animation-name: enter; }" +
      ".kozmos-floor-selector-list[data-state='closed'] { animation-name: exit; }";
    document.head.append(sheet);
  });
  afterEach(() => {
    sheet.remove();
    vi.restoreAllMocks();
  });

  /** Where things stand: the column's marks, and where focus is. */
  const state = () => {
    const column = document.querySelector<HTMLElement>('[role="dialog"]');
    return {
      column: column
        ? `${column.dataset.state} inert=${column.hasAttribute("inert")} pointer=${column.style.pointerEvents || "auto"}`
        : "gone",
      focus: focused(),
    };
  };
  const ended = () => {
    const end = new Event("animationend");
    Object.defineProperty(end, "animationName", { value: "exit" });
    document.querySelector('[role="dialog"]')?.dispatchEvent(end);
  };

  it.each<[string, (() => void | Promise<void>)[]]>([
    [
      "closing: inert, no pointer, focus on the tile; a level a key or tap still reaches chooses nothing; then gone",
      [
        () => void key(document.activeElement!, "Escape"),
        () => level("Ground floor").click(),
        () => level("First floor").click(),
        ended,
      ],
    ],
    [
      "opened again before it is gone: takes the pointer, not inert, focus on the current level, chooses as before",
      [
        () => void key(document.activeElement!, "Escape"),
        () => {
          tile().focus();
          tile().click();
        },
        () => level("Ground floor").click(),
      ],
    ],
  ])(
    "%s",
    async (_name, steps) => {
      const both = harness({
        floors,
        selectedFloor: "1",
        variant: "collapsible",
      });
      const drawn: ReturnType<typeof state>[][] = [];
      for (const side of ["react", "vue"] as const) {
        await both[side]();
        await act(async () => {
          await press(tile());
        });
        await settle();
        const shots = [state()];
        for (const step of steps) {
          await act(async () => {
            await step();
          });
          await settle();
          shots.push(state());
        }
        drawn.push(shots);
      }
      expect(drawn[0][1]).toEqual({
        column: "closed inert=true pointer=none",
        focus: "First floor",
      });
      expect(drawn[1]).toEqual(drawn[0]);
      expect(both.heard.vue).toEqual(
        both.heard.react.flatMap(([, floor]) => [
          ["update:selectedFloor", floor],
          ["floorSelect", floor],
        ]),
      );
    },
    STEPS_TIMEOUT,
  );
});

describe("KozmosFloorSelector's open column scrolls as React's", () => {
  // jsdom lays nothing out: the list overflows when the test says so.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("kozmos-floor-selector-scroll")
          ? 400
          : 0;
      },
    );
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("kozmos-floor-selector-scroll")
          ? 200
          : 0;
      },
    );
  });
  afterEach(() => vi.restoreAllMocks());

  it.each<[string, MapShellPresentation | null]>([
    ["beside the map: the thin scrollbar", null],
    ["on a phone (the shell's presentation): no lasting scrollbar", "bottom"],
  ])(
    "overflowing, it is marked scrollable, %s",
    async (_name, presentation) => {
      const drawn: string[] = [];
      const ReactHost = () =>
        e(
          MapShellPresentationContext.Provider,
          { value: presentation as never },
          e(ReactFloorSelector, {
            floors: switcherLevels,
            selectedFloor: "1",
            variant: "collapsible",
            onFloorSelect: () => {},
          }),
        );
      const VueHost = defineComponent({
        setup() {
          provideMapShellPresentation(() => presentation);
          return () =>
            h(KozmosFloorSelector, {
              floors: switcherLevels,
              selectedFloor: "1",
              variant: "collapsible",
            });
        },
      });
      for (const mount of [
        () => mountReact(() => e(ReactThemeProvider, null, e(ReactHost))),
        () => mountVue(() => h(KozmosThemeProvider, null, () => h(VueHost))),
      ]) {
        await mount();
        await act(async () => {
          await press(tile());
        });
        await settle();
        drawn.push(body());
      }
      expect(drawn[0]).toContain('data-scrollable="true"');
      expect(drawn[0]).toContain(
        `data-kozmos-scrollbar="${presentation === "bottom" ? "hidden" : "thin"}"`,
      );
      expect(drawn[1]).toBe(drawn[0]);
    },
    STEPS_TIMEOUT,
  );
});
