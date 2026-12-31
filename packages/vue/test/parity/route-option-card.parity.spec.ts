// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import type { RouteOptionPresentation } from "@kozmos-ds/product-contracts";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { h, ref } from "vue";
import { KozmosRouteOptionCard, KozmosThemeProvider } from "../../src/index";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * RouteOptionCard in both: its stories are drawn from their args
 * (stories.parity.spec.ts); here, each preference's glyph, a glyph of the
 * app's own, a warning beside an app's own description, and the attributes
 * a button takes, on a server; and, mounted, what React's tests cover
 * (RouteOptionCard.test.tsx): a press emits the route's id and the product
 * turns the choice, an unavailable route takes none, no form is submitted
 * and nothing is reported.
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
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
const stepFree: RouteOptionPresentation = {
  ...quickest,
  id: "step-free",
  label: "Step-free",
  preference: "step-free",
  selected: false,
};
const card = (
  props: Record<string, unknown>,
  slots: Record<string, (Drawn | string)[]> = {},
  vueProps: Record<string, unknown> = props,
) =>
  slotted(
    KozmosReact.RouteOptionCard,
    KozmosRouteOptionCard,
    { onSelect: () => {}, ...props },
    slots,
    { onSelect: () => {}, ...vueProps },
  );

useOverlayPage();

describe("KozmosRouteOptionCard draws what React's RouteOptionCard draws", () => {
  it.each(["quickest", "step-free", "custom"] as const)(
    "the glyph of a %s route",
    async (preference) => {
      const { react, vue } = await both(
        card({ option: { ...quickest, preference } }),
      );
      expect(react).toContain("<svg");
      expect(vue).toBe(react);
    },
  );

  it("each preference's glyph is its own", async () => {
    const drawn = await Promise.all(
      (["quickest", "step-free", "custom"] as const).map((preference) =>
        both(card({ option: { ...quickest, preference } })),
      ),
    );
    expect(new Set(drawn.map(({ vue }) => vue)).size).toBe(3);
  });

  it.each<[string, (Drawn | string)[]]>([
    [
      "a glyph of the app's own",
      [
        {
          react: ReactIcons.Walking,
          vue: VueIcons.Walking,
          props: { className: "h-4 w-4" },
          vueProps: { class: "h-4 w-4" },
        },
      ],
    ],
    ["no glyph, given a slot that draws none", []],
  ])("%s", async (_name, icon) => {
    const { react, vue } = await both(card({ option: quickest }, { icon }));
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>, string[]]>([
    [
      "a route that is not available, with why",
      {
        option: {
          ...stepFree,
          available: false,
          warning: "Lift access is temporarily unavailable.",
        },
      },
      ["disabled", "-warning"],
    ],
    [
      "a warning after an app's own description",
      {
        option: { ...quickest, warning: "Busy" },
        "aria-describedby": "context",
      },
      ['aria-describedby="id-1 id-2"'],
    ],
    [
      "an app's own description alone",
      { option: quickest, "aria-describedby": "context" },
      ['aria-describedby="id-1"'],
    ],
    [
      "the attributes a button takes",
      {
        option: quickest,
        disabled: true,
        type: "submit",
        id: "route",
        "data-testid": "route",
        "aria-label": "Fastest",
      },
      ['type="submit"', "disabled", 'aria-label="Fastest"'],
    ],
  ])("%s", async (_name, props, shows) => {
    const { react, vue, raw } = await both(card(props));
    for (const what of shows) expect(react).toContain(what);
    expect(vue).toBe(react);
    // The normalised ids are numbered: the app's own comes first, as given.
    if (props["aria-describedby"])
      expect(raw.vue).toMatch(/aria-describedby="context[ "]/);
  });

  it("an app's own classes, and what it is given to hold is not drawn", async () => {
    const { react } = await both(
      card({ option: quickest, className: "h-full" }),
    );
    const { vue } = await both({
      react: "div",
      vue: {
        setup: () => () =>
          h(
            KozmosRouteOptionCard,
            { option: quickest, class: "h-full" },
            { default: () => "Held" },
          ),
      },
    });
    expect(react).toContain("h-full");
    expect(vue).toBe(react);
  });

  it("two of one route each describe their own warning", async () => {
    const { react, vue, raw } = await both(
      card({ option: { ...quickest, warning: "First warning" } }),
      card({ option: { ...quickest, warning: "Second warning" } }),
    );
    expect(vue).toBe(react);
    const document = new DOMParser().parseFromString(raw.vue, "text/html");
    const said = [...document.querySelectorAll("button")].map(
      (each) =>
        document.getElementById(each.getAttribute("aria-describedby")!)
          ?.textContent,
    );
    expect(said).toEqual(["First warning", "Second warning"]);
  });
});

describe(
  "KozmosRouteOptionCard's press, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    const options = [quickest, stepFree];
    const named = (label: string) =>
      [...document.querySelectorAll<HTMLButtonElement>("button")].find((each) =>
        each.textContent!.includes(label),
      )!;

    it("emits the route's id, the product turns the choice, and no form is submitted", async () => {
      const { react, vue } = await stepsBoth({
        react: (hear) => () => {
          const [chosen, setChosen] = React.useState("quickest");
          return e(
            "form",
            { onSubmit: () => hear("submit") },
            options.map((option) =>
              e(KozmosReact.RouteOptionCard, {
                key: option.id,
                option: { ...option, selected: option.id === chosen },
                onSelect: (id: string) => {
                  hear(`select ${id}`);
                  setChosen(id);
                },
              }),
            ),
          );
        },
        vue: (hear) => {
          const chosen = ref("quickest");
          return () =>
            h(
              "form",
              { onSubmit: () => hear("submit") },
              options.map((option) =>
                h(KozmosRouteOptionCard, {
                  key: option.id,
                  option: { ...option, selected: option.id === chosen.value },
                  onSelect: (id: string) => {
                    hear(`select ${id}`);
                    chosen.value = id;
                  },
                }),
              ),
            );
        },
        steps: [
          () => press(named("Step-free")),
          () => press(named("Step-free")),
        ],
      });
      expect(react.heard).toEqual(["select step-free", "select step-free"]);
      expect(react.drawn[0]).toMatch(/aria-pressed="true"[^>]*quickest/);
      expect(react.drawn[1]).toMatch(/aria-pressed="true"[^>]*step-free/);
      expect(react.events).toEqual([]);
      expect(vue).toEqual(react);
    });

    it("an unavailable route, or a disabled card, takes no press", async () => {
      for (const props of [
        { option: { ...quickest, available: false } },
        { option: quickest, disabled: true },
      ]) {
        const { react, vue } = await stepsBoth({
          react: (hear) => () =>
            e(KozmosReact.RouteOptionCard, { ...props, onSelect: hear }),
          vue: (hear) => () =>
            h(KozmosRouteOptionCard, { ...props, onSelect: hear }),
          // The browser's own click, which a disabled button is never sent.
          steps: [() => named("Quickest").click()],
        });
        expect(react.heard).toEqual([]);
        expect(vue).toEqual(react);
      }
    });

    it("an app's own click listener, which React's types refuse, is heard after select", async () => {
      const heard: string[] = [];
      await stepsBoth({
        react: () => () => e("div"),
        vue: () => () =>
          h(KozmosRouteOptionCard, {
            option: quickest,
            "aria-label": "Quickest",
            onSelect: (id: string) => heard.push(`select ${id}`),
            onClick: () => heard.push("click"),
          }),
        steps: [
          () => {
            const card = button("Quickest");
            if (card) return press(card);
          },
        ],
      });
      expect(heard).toEqual(["select quickest", "click"]);
    });
  },
);
