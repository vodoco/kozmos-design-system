// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import * as KozmosReact from "@kozmos-ds/react";
import { h, ref } from "vue";
import {
  KozmosButton,
  KozmosRouteLocationField,
  KozmosRouteSetupPanel,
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
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * RouteSetupPanel in both: its stories, each surface and presentation, its
 * words and an app's own attributes and name, on a server; and, mounted, the
 * panel at work. React's own tests (RouteSetupPanel.test.tsx) hold three
 * things: Continue is off while not ready and while pending, it is heard
 * when ready, and the region is named by its title. The rest is held here
 * in both: Close is heard while pending, readiness and the wait come and go,
 * what each press reports, that no press submits a form, the busy state,
 * the name an app gives the region, and a place cleared and found again in
 * the fields it hosts, with what that turns off and on.
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const noop = () => {};
const panel = (
  props: Record<string, unknown> = {},
  children: (Drawn | string)[] = ["Origin field"],
  vueProps: Record<string, unknown> = props,
) =>
  slotted(
    KozmosReact.RouteSetupPanel,
    KozmosRouteSetupPanel,
    { ready: false, onContinue: noop, onClose: noop, ...props },
    { default: children },
    { ready: false, onContinue: noop, onClose: noop, ...vueProps },
  );
const lobby: KozmosComboboxOption = {
  value: "lobby",
  label: "North terminal lobby",
  description: "North Terminal · Ground floor",
};
const gallery: KozmosComboboxOption = {
  value: "gallery",
  label: "Gallery",
  description: "North Terminal · Level 2",
};
const place = (
  label: string,
  location: KozmosComboboxOption | null,
  disabled?: boolean,
): Drawn => ({
  react: KozmosReact.RouteLocationField,
  vue: KozmosRouteLocationField,
  props: {
    label,
    location,
    query: "",
    options: [lobby, gallery],
    disabled,
    onQueryChange: noop,
    onSelect: noop,
    onClear: noop,
    clearLabel: label === "From" ? "Clear origin" : "Clear destination",
  },
});
const locations = (disabled?: boolean) => [
  place("From", lobby, disabled),
  place("To", gallery, disabled),
];
/** A route's points with stops, hosted (RoutingInputGroup). */
const places = (held: HeldRoute): Drawn => ({
  react: KozmosReact.RoutingInputGroup,
  vue: KozmosRoutingInputGroup,
  props: {
    presentation: "hosted",
    points: held.points,
    editingPointId: held.editing,
    query: held.query,
    options: placesFor(held),
    onPointChange: noop,
    onEditPoint: noop,
    onCancelEdit: noop,
    onSwap: noop,
    onAddPoint: noop,
    onRemovePoint: noop,
    onMovePoint: noop,
  },
});
const instead: Drawn = {
  react: KozmosReact.Button,
  vue: KozmosButton,
  props: {
    variant: "outline",
    className: "h-auto min-h-11 whitespace-normal",
  },
  vueProps: { variant: "outline", class: "h-auto min-h-11 whitespace-normal" },
  children: ["Choose from a list instead"],
};
const confirmation = {
  title: "Set starting point",
  description: "Choose a level and move the map to set your starting point.",
  continueLabel: "Set starting point",
  closeLabel: "Cancel map selection",
};

useOverlayPage();

describe("KozmosRouteSetupPanel draws what React's RouteSetupPanel draws", () => {
  it.each<[string, Record<string, unknown>, (Drawn | string)[], string[]]>([
    [
      "Locations",
      {
        ready: true,
        description: "Search for a place to choose your route points.",
      },
      locations(),
      ["North terminal lobby", "Clear destination"],
    ],
    [
      "Pending",
      {
        ready: true,
        pending: true,
        continueLabel: "Calculating route…",
        closeLabel: "Cancel route calculation",
      },
      locations(true),
      ['aria-busy="true"', "disabled", "Cancel route calculation"],
    ],
    [
      "MapConfirmation",
      { ...confirmation, ready: true },
      [
        {
          react: "p",
          vue: "p",
          children: ["Selected point: North terminal lobby · Ground floor"],
        },
        instead,
      ],
      ["Choose from a list instead"],
    ],
    [
      "InvalidMapPoint",
      {
        ...confirmation,
        description:
          "This point cannot start a route. Choose another point or choose from a list.",
      },
      [instead],
      ["disabled"],
    ],
    [
      "Standalone",
      { ready: true, presentation: "standalone" },
      locations(),
      ['data-presentation="standalone"', "kozmos-surface-solid"],
    ],
    [
      "standalone on glass",
      { ready: true, presentation: "standalone", surface: "glass" },
      ["Origin field"],
      ["kozmos-surface-glass"],
    ],
    [
      "hosted, a surface asked for and not drawn",
      { ready: true, surface: "glass" },
      ["Origin field"],
      ['data-presentation="hosted"'],
    ],
    [
      "Stops",
      { ready: true, title: "Directions", continueLabel: "Show route" },
      [places(heldRoute("coffee"))],
      ["Directions", "Show route", "Move Coffee", "Add a stop"],
    ],
    ["its own words", {}, ["Origin field"], ["Set up a route", "Continue"]],
    ["nothing in it", { ready: true }, [], ["Set up a route"]],
  ])("%s", async (_name, props, children, shows) => {
    const { react, vue } = await both(panel(props, children));
    for (const what of shows) expect(react).toContain(what);
    if (props.surface === "glass" && !props.presentation)
      expect(react).not.toContain("kozmos-surface-glass");
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>]>([
    ["its own name in place of the title's", { "aria-label": "Route" }],
    ["another element's name", { "aria-labelledby": "heading" }],
    ["its id, role and data", { id: "setup", role: "form", "data-a": "b" }],
  ])("an app's own attributes on the section: %s", async (_name, own) => {
    const { react, vue } = await both(
      panel({ ...own, className: "gap-6" }, ["Fields"], {
        ...own,
        class: "gap-6",
      }),
    );
    expect(react).toContain("gap-6");
    expect(vue).toBe(react);
  });

  it("nothing to continue with: no Continue, as while a stop is chosen", async () => {
    const { react, vue } = await both(
      panel({ title: "Add a stop", onContinue: undefined }, [
        places(routeActions.add(heldRoute())),
      ]),
    );
    expect(react).toContain("Add a stop");
    expect(react).toContain("Cancel Stop");
    expect(react).not.toContain("Continue");
    expect(vue).toBe(react);
  });

  it("the region is named by its title", async () => {
    const { raw } = await both(panel({ title: "Route planen" }));
    const document = new DOMParser().parseFromString(raw.vue, "text/html");
    const section = document.querySelector("section")!;
    expect(
      document.getElementById(section.getAttribute("aria-labelledby")!)
        ?.textContent,
    ).toBe("Route planen");
  });
});

const events = (side: { events: Record<string, unknown>[] }) =>
  side.events.map(({ component, eventName }) => `${component} ${eventName}`);
const option = (words: string) =>
  [...document.querySelectorAll('[role="option"]')].find((each) =>
    each.textContent!.includes(words),
  )!;
const off = () => button("Continue")!.disabled;

describe(
  "KozmosRouteSetupPanel's presses, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it.each<[string, boolean, boolean, string[], string[]]>([
      [
        "ready: both heard",
        true,
        false,
        ["continue", "close"],
        ["Button button_clicked", "Button button_clicked"],
      ],
      ["not ready", false, false, ["close"], ["Button button_clicked"]],
      ["pending", true, true, ["close"], ["Button button_clicked"]],
      ["neither", false, true, ["close"], ["Button button_clicked"]],
    ])("%s", async (_name, ready, pending, heard, reported) => {
      const { react, vue } = await stepsBoth({
        react: (hear) => () =>
          e(
            "form",
            { onSubmit: () => hear("submit") },
            e(KozmosReact.RouteSetupPanel, {
              ready,
              pending,
              onContinue: () => hear("continue"),
              onClose: () => hear("close"),
              children: "Origin field",
            }),
          ),
        vue: (hear) => () =>
          h("form", { onSubmit: () => hear("submit") }, [
            h(
              KozmosRouteSetupPanel,
              {
                ready,
                pending,
                onContinue: () => hear("continue"),
                onClose: () => hear("close"),
              },
              () => "Origin field",
            ),
          ]),
        // The browser's own click, which a disabled button is never sent.
        steps: [
          () => button("Continue")!.click(),
          () => button("Close route setup")!.click(),
        ],
      });
      expect(react.heard).toEqual(heard);
      expect(events(react)).toEqual(reported);
      expect(vue).toEqual(react);
    });

    it("the wait comes and goes with the product's request", async () => {
      const states: string[] = [];
      const state = () =>
        void states.push(
          `${off() ? "off" : "on"} ${button("Continue")!.getAttribute("aria-busy")}`,
        );
      const { react, vue } = await stepsBoth({
        react: (hear) => () => {
          const [pending, setPending] = React.useState(false);
          return e(KozmosReact.RouteSetupPanel, {
            ready: true,
            pending,
            onContinue: () => {
              hear("continue");
              setPending(true);
            },
            onClose: () => {
              hear("close");
              setPending(false);
            },
            children: "Origin field",
          });
        },
        vue: (hear) => {
          const pending = ref(false);
          return () =>
            h(
              KozmosRouteSetupPanel,
              {
                ready: true,
                pending: pending.value,
                onContinue: () => {
                  hear("continue");
                  pending.value = true;
                },
                onClose: () => {
                  hear("close");
                  pending.value = false;
                },
              },
              () => "Origin field",
            );
        },
        steps: [
          state,
          () => press(button("Continue")!),
          state,
          () => press(button("Close route setup")!),
          state,
        ],
      });
      expect(react.heard).toEqual(["continue", "close"]);
      expect(states).toEqual([
        "on null",
        "off true",
        "on null",
        "on null",
        "off true",
        "on null",
      ]);
      expect(vue).toEqual(react);
    });

    it("a place cleared turns Continue off, and one found again turns it on", async () => {
      const states: boolean[] = [];
      const state = () => void states.push(off());
      const { react, vue } = await stepsBoth({
        react: (hear) => () => {
          const [origin, setOrigin] =
            React.useState<KozmosReact.ComboboxOption | null>(
              lobby as KozmosReact.ComboboxOption,
            );
          const [query, setQuery] = React.useState("");
          return e(
            KozmosReact.RouteSetupPanel,
            {
              ready: !!origin,
              onContinue: () => hear("continue"),
              onClose: () => hear("close"),
            } as never,
            e(KozmosReact.RouteLocationField, {
              label: "From",
              location: origin,
              query,
              options: [lobby, gallery] as KozmosReact.ComboboxOption[],
              onQueryChange: (text: string) => {
                hear(`query ${text}`);
                setQuery(text);
              },
              onSelect: (chosen: KozmosReact.ComboboxOption) => {
                hear(`select ${chosen.value}`);
                setOrigin(chosen);
              },
              onClear: () => {
                hear("clear");
                setOrigin(null);
                setQuery("");
              },
              clearLabel: "Clear origin",
            }),
          );
        },
        vue: (hear) => {
          const origin = ref<KozmosComboboxOption | null>(lobby);
          const query = ref("");
          return () =>
            h(
              KozmosRouteSetupPanel,
              {
                ready: !!origin.value,
                onContinue: () => hear("continue"),
                onClose: () => hear("close"),
              },
              () =>
                h(KozmosRouteLocationField, {
                  label: "From",
                  location: origin.value,
                  query: query.value,
                  options: [lobby, gallery],
                  "onUpdate:query": (text: string) => {
                    hear(`query ${text}`);
                    query.value = text;
                  },
                  onSelect: (chosen: KozmosComboboxOption) => {
                    hear(`select ${chosen.value}`);
                    origin.value = chosen;
                  },
                  onClear: () => {
                    hear("clear");
                    origin.value = null;
                    query.value = "";
                  },
                  clearLabel: "Clear origin",
                }),
            );
        },
        steps: [
          state,
          () => press(button("Clear origin")!),
          state,
          () => document.querySelector("input")!.focus(),
          () => press(option("Gallery")),
          state,
          () => press(button("Continue")!),
        ],
      });
      expect(react.heard).toEqual([
        "clear",
        "query Gallery",
        "select gallery",
        "continue",
      ]);
      expect(states).toEqual([false, true, false, false, true, false]);
      expect(JSON.stringify(react.events)).not.toContain("gallery");
      expect(vue).toEqual(react);
    });
  },
);
