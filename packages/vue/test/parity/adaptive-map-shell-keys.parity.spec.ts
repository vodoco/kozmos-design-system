// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  KozmosAICompanionPanel,
  KozmosCombobox,
  KozmosFloorSelector,
  KozmosLanguageSwitcher,
  KozmosManoeuvreCard,
  KozmosMapAttribution,
  KozmosMultiSelect,
  KozmosRouteSummary,
} from "../../src/index";
import {
  focused,
  press,
  STEPS_TIMEOUT,
  unmountAll,
  useOverlayPage,
} from "./overlays";
import {
  FakeResizeObserver,
  layOut,
  observers,
  resized,
  shellBoth,
  type Shell,
} from "./map-shell";
import type { Drawn } from "./render";
import { element } from "./slotted";

/**
 * The six keys the native shell gives what it hosts (shared/mapShell.ts),
 * each read by its own consumer inside the real shell, drawn beside React's
 * consumer inside React's: one test for each, which fails when the shell
 * does not provide its key, and each has the shell change under it (a
 * resize, a turn of the frame, a detent), which the consumer follows. No
 * test gives a key by hand: the consumers' own specs do.
 */
useOverlayPage();

const $ = (selector: string) => document.querySelector<HTMLElement>(selector);
const map = [element("div")];
const part = (
  react: unknown,
  vue: unknown,
  props: Record<string, unknown>,
  vueProps = props,
): Drawn => ({
  react: react as Drawn["react"],
  vue: vue as Drawn["vue"],
  props,
  vueProps,
});

const size = { width: 390, height: 600 };
/** What a part of the spec's says it measures, by selector. */
const tall: Record<string, number> = {};
const sizeOf = (node: HTMLElement) =>
  Object.entries(tall).find(
    ([selector]) =>
      node.matches(selector) || node.firstElementChild?.matches(selector),
  )?.[1] ?? 0;
beforeEach(() => {
  for (const each of Object.keys(tall)) delete tall[each];
  vi.stubGlobal("ResizeObserver", FakeResizeObserver);
  layOut({
    clientWidth: () => size.width,
    clientHeight: () => size.height,
    offsetHeight: sizeOf,
  });
});
afterEach(() => {
  unmountAll();
  observers.clear();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
const phone = () => void Object.assign(size, { width: 390, height: 600 });
const frame = (width: number, height: number) => () => {
  Object.assign(size, { width, height });
  resized();
};
const detent = (panelDetent: string): Shell => ({ props: { panelDetent } });

describe("the presentation, provided by the shell", () => {
  const list = [
    { value: "gate-4", label: "Gate 4" },
    { value: "gate-5", label: "Gate 5" },
  ];
  // React's fields are named by their label; what opens each is its field
  // or its button.
  it.each([
    [
      "Combobox",
      part(KozmosReact.Combobox, KozmosCombobox, {
        options: list,
        label: "Gate",
      }),
    ],
    [
      "MultiSelect",
      part(KozmosReact.MultiSelect, KozmosMultiSelect, {
        options: list,
        label: "Gates",
      }),
    ],
  ])(
    "%s: its open list draws no lasting scrollbar in a phone's sheet, and the thin one beside the map",
    async (_, field) => {
      const open = () => press($("aside [role=combobox], aside button")!);
      const { react, vue } = await shellBoth(
        { slots: { map, panel: [field] } },
        [open, frame(1024, 600), frame(390, 600)],
        {
          reset: phone,
          // The list's, not the panel's own content's.
          see: () =>
            [...document.querySelectorAll("[data-kozmos-scrollbar]")]
              .filter((each) => !each.matches("aside > *"))
              .map((each) => each.getAttribute("data-kozmos-scrollbar")),
        },
      );
      expect(react.seen).toEqual([[], ["hidden"], ["thin"], ["hidden"]]);
      expect(vue.seen).toEqual(react.seen);
    },
    STEPS_TIMEOUT,
  );

  it(
    "FloorSelector: its open column draws no lasting scrollbar on a phone, and the thin one beside a panel",
    async () => {
      const scroll = ".kozmos-floor-selector-scroll";
      vi.restoreAllMocks();
      layOut({
        clientWidth: () => size.width,
        clientHeight: (node) => (node.matches(scroll) ? 200 : size.height),
        scrollHeight: (node) => (node.matches(scroll) ? 500 : 0),
      });
      const { react, vue } = await shellBoth(
        {
          slots: { map, panel: ["Places"], controlsBottomEnd: [floors()] },
          props: { panelDetent: "collapsed" },
        },
        [openFloors, resized, frame(1024, 600), frame(390, 600)],
        {
          reset: phone,
          see: () => $(scroll)?.getAttribute("data-kozmos-scrollbar") ?? null,
        },
      );
      expect(react.seen).toEqual([null, "hidden", "hidden", "thin", "hidden"]);
      expect(vue.seen).toEqual(react.seen);
    },
    STEPS_TIMEOUT,
  );

  it(
    "MapAttribution: the logo alone on a phone, and the credits beside it on a wider frame (decision 246)",
    async () => {
      const { react, vue } = await shellBoth(
        { slots: { map, panel: ["Places"], attribution: [credits] } },
        [frame(1024, 600), frame(390, 600)],
        { reset: phone, see: drawnCredits },
      );
      expect(react.seen).toEqual([
        ["Pointr"],
        ["Pointr", "© Example"],
        ["Pointr"],
      ]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );
});

/** The presentation's last consumer, SDK S7's, in the slot the products give it. */
describe("the presentation, provided to the top bar too", () => {
  it(
    "ManoeuvreCard: its open itinerary draws no lasting scrollbar on a phone, and the thin one beside a panel (decision 75)",
    async () => {
      const card = part(KozmosReact.ManoeuvreCard, KozmosManoeuvreCard, {
        type: "left",
        instruction: "Turn left",
        expanded: true,
        onToggle: () => {},
      });
      const { react, vue } = await shellBoth(
        { slots: { map, topBar: [card], panel: ["Directions"] } },
        [frame(1024, 600), frame(390, 600)],
        {
          reset: phone,
          see: () =>
            $('[role="group"][aria-label="Itinerary"]')?.getAttribute(
              "data-kozmos-scrollbar",
            ),
        },
      );
      expect(react.seen).toEqual(["hidden", "thin", "hidden"]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );
});

const credits = part(KozmosReact.MapAttribution, KozmosMapAttribution, {
  credits: [{ id: "owner", label: "© Example" }],
});
/** What the attribution says: its logo's name, where it shows, and its credits. */
const drawnCredits = () => {
  const section = $('section[aria-label="Map attribution"]');
  const brand = $("[data-kozmos-attribution-brand]");
  return [
    ...(brand && !brand.hasAttribute("inert")
      ? [brand.querySelector("img")?.alt]
      : []),
    ...[...(section?.querySelectorAll("li, [data-credit]") ?? [])].map(
      (each) => each.textContent,
    ),
  ];
};
const floors = () =>
  part(KozmosReact.FloorSelector, KozmosFloorSelector, {
    floors: [
      { id: "1", label: "Level 1", shortLabel: "L1" },
      { id: "g", label: "Ground floor", shortLabel: "GF" },
    ],
    selectedFloor: "g",
    variant: "collapsible",
    onFloorSelect: () => {},
  });
const tile = () => $('[aria-label="Map corner controls"] button')!;
const openFloors = () => press(tile());

describe("the attribution giving way, provided by its slot", () => {
  it(
    "MapAttribution: leaves its logo out where the frame has no room for it, and draws it again where it has",
    async () => {
      const { react, vue } = await shellBoth(
        {
          slots: {
            map,
            topBar: [element("div", { id: "bar" }, ["Search"])],
            attribution: [credits],
          },
        },
        [frame(390, 90), frame(390, 600)],
        {
          reset: () => {
            phone();
            tall["[data-kozmos-attribution-brand], #bar"] = 40;
          },
          see: () => [
            $("[data-kozmos-attribution-brand]")!.hasAttribute("inert"),
          ],
        },
      );
      expect(react.seen).toEqual([[false], [true], [false]]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );
});

describe("the kind of screen, provided to the attribution's slot", () => {
  it(
    "MapAttribution: the logo alone on a phone on its side, with a panel and with none, and the credits beside a desktop's",
    async () => {
      const { react, vue } = await shellBoth(
        { slots: { map, panel: ["Places"], attribution: [credits] } },
        [frame(1210, 834), frame(874, 402), { slots: { panel: null } }],
        {
          reset: () => void Object.assign(size, { width: 874, height: 402 }),
          see: () => [
            $("[data-map-screen]")!.dataset.mapScreen,
            $("[data-map-screen]")!.dataset.panelPresentation,
            ...drawnCredits(),
          ],
        },
      );
      expect(react.seen).toEqual([
        ["phone", "bottom", "Pointr"],
        ["desktop", "side", "Pointr", "© Example"],
        ["phone", "bottom", "Pointr"],
        ["phone", "bottom", "Pointr"],
      ]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );
});

describe("a corner's popup region, provided by the corner", () => {
  const region = () => $('section[aria-label="Map"]');
  /** Where the focus is: the map's own region, or what it is on. */
  const at = () =>
    document.activeElement === region() ? "the map" : focused();

  it(
    "FloorSelector: its column closes where a sheet leaves the corner no room, and opens again once it does",
    async () => {
      const { react, vue } = await shellBoth(
        {
          props: { panelDetent: "collapsed", panelPresentation: "bottom" },
          slots: { map, panel: ["Places"], controlsBottomEnd: [floors()] },
        },
        [
          openFloors,
          detent("large"),
          openFloors,
          detent("collapsed"),
          openFloors,
        ],
        {
          reset: () => {
            phone();
            tall['[aria-label="Map corner controls"], button'] = 48;
          },
          see: () => [
            tile().getAttribute("aria-expanded"),
            !!$("[role=dialog]"),
          ],
        },
      );
      const shut = ["false", false];
      const open = ["true", true];
      expect(react.seen).toEqual([shut, open, shut, shut, shut, open]);
      expect(vue.seen).toEqual(react.seen);
    },
    STEPS_TIMEOUT,
  );

  it(
    "FloorSelector: hands the focus to the map when its corner leaves the page with it",
    async () => {
      const { react, vue } = await shellBoth(
        {
          props: { panelDetent: "collapsed", panelPresentation: "bottom" },
          slots: { map, panel: ["Places"], controlsBottomEnd: [floors()] },
        },
        [openFloors, detent("large")],
        {
          reset: () => {
            phone();
            tall['[aria-label="Map corner controls"], button'] = 48;
          },
          see: at,
        },
      );
      expect(react.seen.at(-1)).toBe("the map");
      expect(vue.seen).toEqual(react.seen);
    },
    STEPS_TIMEOUT,
  );

  it(
    "LanguageSwitcher: unavailable where a sheet leaves its corner no room, and available once it does",
    async () => {
      const languages = part(
        KozmosReact.LanguageSwitcher,
        KozmosLanguageSwitcher,
        {
          languages: [
            { id: "en", label: "English" },
            { id: "de", label: "Deutsch" },
          ],
          selectedLocale: "en",
          onLocaleRequest: () => {},
        },
      );
      const { react, vue } = await shellBoth(
        {
          props: { panelDetent: "collapsed", panelPresentation: "bottom" },
          slots: { map, panel: ["Places"], controlsBottomStart: [languages] },
        },
        [detent("large"), detent("collapsed")],
        {
          reset: () => {
            phone();
            tall['[aria-label="Map corner controls"], button'] = 48;
          },
          see: () => (tile() as HTMLButtonElement).disabled,
        },
      );
      expect(react.seen).toEqual([false, true, false]);
      expect(vue.seen).toEqual(react.seen);
    },
    STEPS_TIMEOUT,
  );
});

describe("the panel, provided to its header and its content", () => {
  it(
    "RouteSummary: is hosted in the panel's header and content, and stands alone anywhere else (decision 43)",
    async () => {
      const summary = (name: string) => [
        part(KozmosReact.RouteSummary, KozmosRouteSummary, {
          destination: name,
          durationText: "4 min",
        }),
      ];
      const inPanel = ["panelHeader", "panel"];
      const elsewhere = [
        "map",
        "topBar",
        "status",
        "attribution",
        "controls",
        "controlsTopEnd",
        "controlsBottomStart",
      ];
      const { react, vue } = await shellBoth(
        {
          slots: Object.fromEntries(
            [...elsewhere, ...inPanel].map((name) => [name, summary(name)]),
          ),
        },
        [frame(1024, 600), frame(390, 600)],
        {
          reset: phone,
          see: () =>
            Object.fromEntries(
              [
                ...document.querySelectorAll<HTMLElement>(
                  "[data-presentation]:has(> div > h2)",
                ),
              ].map((each) => [
                each.querySelector("h2")!.textContent,
                each.dataset.presentation,
              ]),
            ),
        },
      );
      const hosted = Object.fromEntries([
        ...elsewhere.map((name) => [name, "standalone"]),
        ...inPanel.map((name) => [name, "hosted"]),
      ]);
      expect(react.seen).toEqual([hosted, hosted, hosted]);
      expect(vue).toEqual(react);
    },
    STEPS_TIMEOUT,
  );

  it("RouteSummary: keeps the presentation the product gives it in the panel", async () => {
    const summary = part(KozmosReact.RouteSummary, KozmosRouteSummary, {
      destination: "Gate 3",
      presentation: "standalone",
    });
    const { react, vue } = await shellBoth({
      slots: { map, panelHeader: [summary], panel: [summary] },
    });
    expect(react.pages[0].split('data-presentation="standalone"')).toHaveLength(
      3,
    );
    expect(vue).toEqual(react);
  });
});

describe("the claim of a part that fills the panel, provided to its content", () => {
  const assistant = part(
    KozmosReact.AICompanionPanel,
    KozmosAICompanionPanel,
    {},
  );
  const places = element("p", {}, ["Places"]);
  const end = () => {
    const { style } = $("[data-kozmos-scroller]")!;
    return [
      style.paddingBottom,
      style.getPropertyValue("--kozmos-panel-inset-bottom"),
    ];
  };
  it("AICompanionPanel's key: the panel ends at the assistant's own end while it is there, and keeps its 16 again once it goes", async () => {
    const { react, vue } = await shellBoth(
      {
        props: { panelPresentation: "bottom" },
        slots: { map, panel: [assistant] },
      },
      [{ slots: { panel: [places] } }, { slots: { panel: [assistant] } }],
      { see: end },
    );
    expect(react.seen).toEqual([
      ["0px", "0px"],
      ["16px", "16px"],
      ["0px", "0px"],
    ]);
    expect(vue.seen).toEqual(react.seen);
  });

  it("AICompanionPanel's key, closed and opened where it stands: the claim goes and comes with it", async () => {
    const at = (open: boolean) => ({
      slots: { panel: [{ ...assistant, props: { open }, vueProps: { open } }] },
    });
    const { react, vue } = await shellBoth(
      {
        props: { panelPresentation: "bottom" },
        slots: { map, ...at(false).slots },
      },
      [at(true), at(false)],
      { see: end },
    );
    expect(react.seen).toEqual([
      ["16px", "16px"],
      ["0px", "0px"],
      ["16px", "16px"],
    ]);
    expect(vue.seen).toEqual(react.seen);
  });

  it("is the content's alone: a header is as tall as it is", async () => {
    const { react, vue } = await shellBoth(
      {
        props: { panelPresentation: "bottom" },
        slots: { map, panelHeader: [assistant], panel: [places] },
      },
      [],
      { see: end },
    );
    expect(react.seen).toEqual([["16px", "16px"]]);
    expect(vue.seen).toEqual(react.seen);
  });
});
