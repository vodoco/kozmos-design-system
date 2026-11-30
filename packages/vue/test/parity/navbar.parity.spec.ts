// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { h, type Component, type VNode } from "vue";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactStories from "../../../react/src/components/Navbar/Navbar.stories";
import * as VueStories from "../../src/components/Navbar/Navbar.stories";
import { KozmosNavbar, KozmosThemeProvider } from "../../src/index";
import { renderBoth } from "./render";

/**
 * React's Navbar stories each draw their own render, with Buttons,
 * NavigationItems and (LogoInset) a Sidebar rail, so the stories parity
 * check cannot draw them from args: here each story's render is drawn in
 * both, server-side (NarrowContainer is Contextual in a narrow box, the box
 * its decorator's). Then the bar's edges, as React's tests have them: each
 * slot in its own box and only when given, the navigation landmark's name,
 * the default slot as the navigation, `site` as `context`, where the
 * navigation sits, and the logo's column.
 */
const R = React.createElement;

type StoryModule = Record<
  string,
  { render?: (args: object, context: object) => unknown }
>;
const context = { args: {}, globals: { theme: "light", density: "touch" } };

const story = (name: string) => {
  const react = (ReactStories as unknown as StoryModule)[name].render!;
  const vue = (VueStories as unknown as StoryModule)[name].render!;
  return renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: () => react({}, context) as React.ReactElement,
        vue: vue({}, context) as Component,
      },
    ],
  });
};

const SLOTS = [
  "logo",
  "context",
  "site",
  "primaryAction",
  "navigation",
  "actions",
  "utilities",
  "account",
];

/** A bar in both: its props, and each slot's text as a node prop and a slot. */
const navbar = (
  props: Record<string, unknown>,
  slots: Record<string, string>,
) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: () => {
          const { default: children, ...nodes } = slots;
          return R(
            KozmosReact.Navbar,
            {
              ...props,
              ...Object.fromEntries(
                Object.entries(nodes).map(([k, v]) => [
                  k,
                  R("button", { type: "button" }, v),
                ]),
              ),
            },
            children,
          );
        },
        vue: {
          setup: () => (): VNode =>
            h(
              KozmosNavbar,
              props,
              Object.fromEntries(
                Object.entries(slots).map(([k, v]) => [
                  k,
                  () =>
                    k === "default" ? v : h("button", { type: "button" }, v),
                ]),
              ),
            ),
        },
      },
    ],
  });

describe("KozmosNavbar draws what React's Navbar draws", () => {
  for (const name of [
    "Default",
    "Contextual",
    "NarrowContainer",
    "NavigationAlign",
    "LogoInset",
  ])
    it(`${name}: draws what React's story draws`, async () => {
      const { react, vue } = await story(name);
      expect(react).toContain("<header");
      expect(react).toContain("<svg");
      expect(vue).toBe(react);
    });

  it("Contextual: its context switcher is a Kozmos Button, with a hover (GAP-304)", async () => {
    const { react, vue } = await story("Contextual");
    expect(react).toMatch(
      /data-slot="navbar-context"[^>]*>\s*<button[^>]*class="[^"]*kozmos-button[^"]*kozmos-button-ghost/,
    );
    expect(vue).toBe(react);
  });

  it("draws what React's Navbar draws", async () => {
    const { react, vue } = await navbar(
      {},
      { logo: "Kozmos", default: "Maps" },
    );
    expect(react).toContain('aria-label="Main navigation"');
    expect(vue).toBe(react);
  });

  it("each slot in its own box, only when given", async () => {
    const all = Object.fromEntries(
      SLOTS.filter((s) => s !== "site").map((s) => [s, s]),
    );
    const { react, vue } = await navbar({}, all);
    for (const slot of [
      "logo",
      "context",
      "primary-action",
      "navigation",
      "trailing",
      "actions",
      "utilities",
      "account",
    ])
      expect(react).toContain(`data-slot="navbar-${slot}"`);
    expect(vue).toBe(react);
    for (const only of SLOTS) {
      const one = await navbar({}, { [only]: only });
      expect(one.vue, only).toBe(one.react);
    }
    const none = await navbar({}, {});
    expect(none.react).not.toContain("navbar-trailing");
    expect(none.vue).toBe(none.react);
  });

  it("names its navigation landmark", async () => {
    const { react, vue } = await navbar(
      { navigationLabel: "Workspace navigation" },
      { navigation: "Settings", primaryAction: "Publish" },
    );
    expect(react).toContain('aria-label="Workspace navigation"');
    expect(react.match(/Publish/g)).toHaveLength(1);
    expect(vue).toBe(react);
  });

  it("context before site, navigation before the default slot", async () => {
    const { react, vue } = await navbar(
      {},
      {
        context: "Workspace",
        site: "Legacy Site",
        navigation: "Maps",
        default: "Children",
      },
    );
    expect(react).not.toContain("Legacy Site");
    expect(react).not.toContain("Children");
    expect(vue).toBe(react);
  });

  it("sets its navigation at the start, the centre or the end (GAP-196)", async () => {
    for (const navigationAlign of [undefined, "start", "center", "end"]) {
      const { react, vue } = await navbar(
        navigationAlign ? { navigationAlign } : {},
        { navigation: "Maps" },
      );
      expect(react).toContain(`data-align="${navigationAlign ?? "center"}"`);
      expect(vue).toBe(react);
    }
  });

  it("sets the logo in the rail's column only with logoInset (GAP-208)", async () => {
    for (const [props, slots] of [
      [{}, { logo: "Home" }],
      [{ logoInset: true }, { logo: "Home" }],
      [{ logoInset: true }, {}],
    ] as const) {
      const { react, vue } = await navbar(props, slots);
      expect(vue).toBe(react);
    }
    const inset = await navbar({ logoInset: true }, { logo: "Home" });
    expect(inset.react).toContain('data-inset="true"');
  });

  it("an app's class and attributes", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      children: [
        {
          react: KozmosReact.Navbar,
          vue: KozmosNavbar,
          props: { id: "bar", role: "banner", className: "sticky top-0" },
          vueProps: { id: "bar", role: "banner", class: "sticky top-0" },
          children: ["Maps"],
        },
      ],
    });
    expect(react).toContain("sticky top-0");
    expect(vue).toBe(react);
  });
});
