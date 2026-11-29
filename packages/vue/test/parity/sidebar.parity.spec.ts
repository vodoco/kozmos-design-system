// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import { h, type Component, type VNode } from "vue";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactStories from "../../../react/src/components/Sidebar/Sidebar.stories";
import * as VueStories from "../../src/components/Sidebar/Sidebar.stories";
import { KozmosSidebar, KozmosThemeProvider } from "../../src/index";
import { renderBoth } from "./render";

/**
 * React's Sidebar stories each draw their own render, with NavigationItems
 * (and Flush a Navbar above), so the stories parity check cannot draw them
 * from args: here each story's render is drawn in both, server-side. Then
 * the sidebar's edges, as React's tests have them: each region in its own
 * box and only when given, the default slot and `content` as the
 * navigation, the rail (by `variant` or `collapsed`), `collapsible`, and
 * `inset="flush"` with and without a header, expanded and as a rail.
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

/** A sidebar in both: its props, and each region's text as a node prop and a slot. */
const sidebar = (
  props: Record<string, unknown>,
  regions: Record<string, string>,
) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: () => {
          const { default: children, ...nodes } = regions;
          return R(
            KozmosReact.Sidebar,
            {
              ...props,
              ...Object.fromEntries(
                Object.entries(nodes).map(([k, v]) => [k, R("span", null, v)]),
              ),
            },
            children,
          );
        },
        vue: {
          setup: () => (): VNode =>
            h(
              KozmosSidebar,
              props,
              Object.fromEntries(
                Object.entries(regions).map(([k, v]) => [
                  k,
                  () => (k === "default" ? v : h("span", null, v)),
                ]),
              ),
            ),
        },
      },
    ],
  });

describe("KozmosSidebar draws what React's Sidebar draws", () => {
  for (const name of ["Default", "Rail", "Flush"])
    it(`${name}: draws what React's story draws`, async () => {
      const { react, vue } = await story(name);
      expect(react).toContain("<aside");
      expect(react).toContain("<svg");
      expect(vue).toBe(react);
    });

  it("draws what React's Sidebar draws", async () => {
    const { react, vue } = await sidebar({}, { default: "Content" });
    expect(react).toContain('data-slot="sidebar-navigation"');
    expect(vue).toBe(react);
  });

  it("each region in its own box, only when given", async () => {
    const regions = {
      header: "Workspace",
      navigation: "Explore",
      tools: "Settings",
      footer: "Account",
    };
    const { react, vue } = await sidebar({}, regions);
    for (const slot of ["header", "navigation", "tools", "footer"])
      expect(react).toContain(`data-slot="sidebar-${slot}"`);
    expect(vue).toBe(react);
    for (const only of Object.keys(regions)) {
      const one = await sidebar(
        {},
        { [only]: regions[only as keyof typeof regions] },
      );
      expect(one.vue, only).toBe(one.react);
    }
    const none = await sidebar({}, {});
    expect(none.react).not.toContain("sidebar-navigation");
    expect(none.vue).toBe(none.react);
  });

  it("the navigation is `navigation`, then `content`, then the default slot", async () => {
    for (const regions of [
      { navigation: "Nav", content: "Content", default: "Children" },
      { content: "Content", default: "Children" },
    ]) {
      const { react, vue } = await sidebar({}, regions);
      expect(vue).toBe(react);
    }
  });

  it("a rail, by its variant or collapsed, and collapsible", async () => {
    for (const props of [
      { variant: "rail" },
      { collapsed: true },
      { collapsed: true, variant: "expanded" },
      { collapsible: true },
      { collapsible: true, collapsed: true },
    ]) {
      const { react, vue } = await sidebar(props, {
        header: "Site",
        navigation: "Explore",
        footer: "Account",
      });
      expect(vue, JSON.stringify(props)).toBe(react);
    }
  });

  it("flush: its first slot at the top edge, with and without a header (GAP-199)", async () => {
    for (const variant of ["rail", "expanded"])
      for (const header of [undefined, "Site"]) {
        const { react, vue } = await sidebar(
          { variant, inset: "flush" },
          { ...(header ? { header } : {}), navigation: "Explore" },
        );
        expect(react).toContain("pt-0");
        expect(vue, `${variant} ${header}`).toBe(react);
      }
  });

  it("an app's class, id and aria-label", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      children: [
        {
          react: KozmosReact.Sidebar,
          vue: KozmosSidebar,
          props: { id: "side", "aria-label": "Sections", className: "w-72" },
          vueProps: { id: "side", "aria-label": "Sections", class: "w-72" },
          children: ["Explore"],
        },
      ],
    });
    expect(react).toContain("w-72");
    expect(react).not.toContain("w-64");
    expect(vue).toBe(react);
  });
});
