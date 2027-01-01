// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import { createSSRApp, h, type VNode } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  KozmosRouteLocationField,
  KozmosRouteOptionCard,
  KozmosRoutePreviewPanel,
  KozmosRouteSetupPanel,
  KozmosRoutingInputGroup,
  KozmosThemeProvider,
  KozmosWayfindingCard,
  KozmosWayfindingInputRow,
} from "../../src/index";
import {
  heldRoute,
  placesFor,
  routeActions,
} from "../../../react/src/components/RoutingInputGroup/RoutingInputGroup.fixtures";
import { key, settle, useOverlayPage } from "./overlays";

/**
 * The routing parts on a page the server drew (SDK S6): the browser takes
 * over the server's own elements, with nothing drawn again and nothing said
 * about a mismatch, whatever the part shows (its listeners' buttons, a place
 * or a search, each readiness). What the server draws is React's own
 * markup, held by each part's parity spec. The last case opens the location
 * field's options twice there, since a page the server drew mounts a kept
 * VNode differently: the map option keeps its glyph.
 */
const noop = () => {};
const lobby = {
  value: "lobby",
  label: "North terminal lobby",
  description: "North Terminal · Ground floor",
};
const quickest: RouteOptionPresentation = {
  id: "quickest",
  label: "Quickest",
  durationSeconds: 240,
  durationLabel: "4 min",
  distanceMetres: 150,
  distanceLabel: "150 m",
  preference: "quickest",
  selected: true,
  available: true,
};
const options: RouteOptionPresentation[] = [
  quickest,
  {
    ...quickest,
    id: "step-free",
    label: "Step-free",
    preference: "step-free",
    selected: false,
    available: false,
    warning: "Lift access is temporarily unavailable.",
  },
];
const place = (props: Record<string, unknown> = {}) =>
  h(KozmosRouteLocationField, {
    label: "From",
    location: null,
    query: "",
    options: [lobby],
    ...props,
  });
const preview = (props: Record<string, unknown>, slots = {}) =>
  h(
    KozmosRoutePreviewPanel,
    {
      destinationName: "Burger King",
      backLabel: "Back",
      continueLabel: "Continue",
      optionsCountLabel: "2 route options",
      options,
      status: "ready",
      ...props,
    },
    slots,
  );

const drawn: [string, () => VNode][] = [
  [
    "WayfindingCard with its row",
    () =>
      h(KozmosWayfindingCard, { onClose: noop }, () =>
        h(KozmosWayfindingInputRow, {
          originValue: "Lobby",
          destinationValue: "Gate 42",
        }),
      ),
  ],
  ["WayfindingInputRow with no value", () => h(KozmosWayfindingInputRow)],
  [
    "RoutingInputGroup with every button",
    () =>
      h(KozmosRoutingInputGroup, {
        points: [
          { id: "origin", value: "Lobby" },
          { id: "stop", value: "" },
          { id: "destination", value: "Gate 42" },
        ],
        onSwap: noop,
        onAddPoint: noop,
        onRemovePoint: noop,
      }),
  ],
  [
    "RoutingInputGroup with places, every button",
    () =>
      h(KozmosRoutingInputGroup, {
        points: heldRoute("coffee").points,
        onEditPoint: noop,
        onAddPoint: noop,
        onRemovePoint: noop,
        onMovePoint: noop,
      }),
  ],
  [
    "RoutingInputGroup with a stop being looked for",
    () => {
      const held = routeActions.add(heldRoute());
      return h(KozmosRoutingInputGroup, {
        points: held.points,
        editingPointId: held.editing,
        options: placesFor(held),
        onEditPoint: noop,
        onCancelEdit: noop,
      });
    },
  ],
  [
    "RouteLocationField searching",
    () =>
      place({
        query: "Lob",
        currentPosition: { value: "here", label: "Current position" },
        onChooseMap: noop,
        onCancelEdit: noop,
      }),
  ],
  [
    "RouteLocationField with an error",
    () => place({ status: "error", statusText: "Search is unavailable." }),
  ],
  [
    "RouteLocationField with a place",
    () => place({ location: lobby, onEdit: noop }),
  ],
  [
    "RouteSetupPanel with its fields",
    () =>
      h(
        KozmosRouteSetupPanel,
        {
          ready: true,
          pending: true,
          description: "Search for a place.",
          presentation: "standalone",
        },
        () => [place({ location: lobby }), place({ label: "To" })],
      ),
  ],
  ["RouteOptionCard", () => h(KozmosRouteOptionCard, { option: quickest })],
  [
    "RouteOptionCard that is not available",
    () => h(KozmosRouteOptionCard, { option: options[1] }),
  ],
  [
    "RoutePreviewPanel ready",
    () => preview({}, { alert: () => "Busy near the food court" }),
  ],
  [
    "RoutePreviewPanel calculating",
    () => preview({ status: "calculating" }, { statusContent: () => "Wait" }),
  ],
];

useOverlayPage();
afterEach(() => vi.restoreAllMocks());

/** Vue's own marks left out: a closed menu's place is marked once it is mounted. */
const drawnOnly = (html: string) => html.replace(/<!--.*?-->/g, "");

/** The server's page, taken over: its box, and all that was said meanwhile. */
async function hydrate(render: () => VNode) {
  const page = { render: () => h(KozmosThemeProvider, null, render) };
  const said: string[] = [];
  for (const level of ["warn", "error"] as const)
    vi.spyOn(console, level).mockImplementation(
      (...words) => void said.push(words.map(String).join(" ")),
    );
  const box = document.body.appendChild(document.createElement("div"));
  box.innerHTML = await renderToString(createSSRApp(page));
  // The provider's root: the portal's place after it is the provider's own.
  const root = box.firstElementChild!;
  const before = { html: root.outerHTML, all: [...box.querySelectorAll("*")] };
  const app = createSSRApp(page);
  app.config.warnHandler = (words) => void said.push(words);
  app.mount(box);
  await settle();
  return { box, app, said, before };
}

describe("The routing parts hydrate on a page the server drew", () => {
  it.each(drawn)("%s", async (_name, render) => {
    const { app, before, box, said } = await hydrate(render);
    expect(said).toEqual([]);
    expect(before.html).toContain("kozmos");
    // The server's own elements, every one, and none drawn beside them.
    const after = [...box.querySelectorAll("*")];
    expect(after).toHaveLength(before.all.length);
    expect(after.every((each, index) => each === before.all[index])).toBe(true);
    expect(drawnOnly(box.firstElementChild!.outerHTML)).toBe(
      drawnOnly(before.html),
    );
    app.unmount();
    box.remove();
  });

  it("the map option keeps its glyph each time the options open", async () => {
    const { app, box, said } = await hydrate(() =>
      place({ onChooseMap: noop }),
    );
    const input = box.querySelector("input")!;
    const glyphs = () => box.querySelectorAll('[role="option"] svg').length;
    const seen: number[] = [];
    input.focus();
    for (const name of ["ArrowDown", "Escape", "ArrowDown", "End"]) {
      key(input, name);
      await settle();
      seen.push(glyphs());
    }
    expect(seen).toEqual([1, 0, 1, 1]);
    expect(said).toEqual([]);
    app.unmount();
    box.remove();
  });
});
