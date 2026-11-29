// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createApp, h, type App, type Component } from "vue";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactStories from "../../../react/src/components/BottomNavigation/BottomNavigation.stories";
import * as VueStories from "../../src/components/BottomNavigation/BottomNavigation.stories";
import {
  KozmosAnalyticsProvider,
  KozmosBottomNavigation,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import { renderBoth } from "./render";

/**
 * React's BottomNavigation story draws its own render, its icons JSX, so the
 * stories parity check cannot draw it from args: here it is drawn in both,
 * server-side, and then the bar's edges, as React's tests have them: the
 * current page, links, badges, a disabled item, both densities (and a null
 * one, the compact default), the inset, and an app's own name and class.
 *
 * Then mounted, as a press is not in a server render: each press reports
 * React's `bottom_nav_item_clicked`, with its label, before the item's
 * `onClick`; a disabled item reports nothing, runs nothing and stops its
 * link.
 */
(
  globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
).IS_REACT_ACT_ENVIRONMENT = true;

const R = React.createElement;

type StoryModule = Record<
  string,
  { render?: (args: object, context: object) => unknown }
>;
const context = { args: {}, globals: { theme: "light", density: "touch" } };

type Item = {
  label: string;
  active?: boolean;
  badge?: string;
  disabled?: boolean;
  href?: string;
  onClick?: () => void;
};

/** A bar in both: React's items with an <svg> icon, Vue's with the same. */
const bar = (items: Item[], props: Record<string, unknown> = {}) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.BottomNavigation,
        vue: KozmosBottomNavigation,
        props: {
          ...props,
          items: items.map((item) => ({
            ...item,
            icon: R("svg", { "data-icon": item.label }),
          })),
        },
        vueProps: {
          ...props,
          items: items.map((item) => ({
            ...item,
            icon: h("svg", { "data-icon": item.label }),
          })),
        },
      },
    ],
  });

describe("KozmosBottomNavigation draws what React's BottomNavigation draws", () => {
  it("Default: draws what React's story draws", async () => {
    const react = (ReactStories as unknown as StoryModule).Default.render!;
    const vue = (VueStories as unknown as StoryModule).Default.render!;
    const drawn = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      children: [
        {
          react: () => react({}, context) as React.ReactElement,
          vue: vue({}, context) as Component,
        },
      ],
    });
    expect(drawn.react).toContain('aria-label="Bottom navigation"');
    expect(drawn.react).toContain("<svg");
    expect(drawn.vue).toBe(drawn.react);
  });

  it("draws what React's BottomNavigation draws", async () => {
    const { react, vue } = await bar([{ label: "Home" }]);
    expect(vue).toBe(react);
  });

  it("the current page, a link, a badge and a disabled item", async () => {
    const { react, vue } = await bar([
      { label: "Home", active: true },
      { label: "Saved", href: "/saved" },
      { label: "Alerts", badge: "3" },
      { label: "Settings", disabled: true },
      { label: "Help", href: "/help", disabled: true, active: true },
    ]);
    expect(react).toContain('aria-current="page"');
    expect(react).toContain('href="/saved"');
    expect(react).toContain('tabindex="-1"');
    expect(vue).toBe(react);
  });

  it("each density, and the inset (GAP-245)", async () => {
    for (const props of [
      { density: "default" },
      { density: "compact" },
      { density: null },
      { inset: true },
      { inset: true, density: "default" },
    ]) {
      const { react, vue } = await bar(
        [{ label: "Home", active: true }, { label: "Search" }],
        props,
      );
      expect(vue, JSON.stringify(props)).toBe(react);
    }
  });

  it("an app's own name, class and attributes", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      children: [
        {
          react: KozmosReact.BottomNavigation,
          vue: KozmosBottomNavigation,
          props: {
            "aria-label": "Tabs",
            className: "absolute",
            id: "bar",
            items: [{ icon: "•", label: "Home" }],
          },
          vueProps: {
            "aria-label": "Tabs",
            class: "absolute",
            id: "bar",
            items: [{ icon: "•", label: "Home" }],
          },
        },
      ],
    });
    expect(react).toContain('aria-label="Tabs"');
    expect(vue).toBe(react);
  });
});

describe("KozmosBottomNavigation reports a press as React's does", () => {
  let reactRoot: Root | undefined;
  let vueApp: App | undefined;
  afterEach(() => {
    act(() => reactRoot?.unmount());
    vueApp?.unmount();
    reactRoot = vueApp = undefined;
    document.body.replaceChildren();
  });
  const host = () => document.body.appendChild(document.createElement("div"));
  const wait = (ms: number) =>
    new Promise((resolve) => setTimeout(resolve, ms));
  const read = (batches: KozmosAnalyticsEvent[][]) =>
    batches.flat().map(({ timestamp: _, ...event }) => event);

  it("bottom_nav_item_clicked, with its label, then the item's onClick; a disabled item nothing", async () => {
    const heard: { react: string[]; vue: string[] } = { react: [], vue: [] };
    const batches: {
      react: KozmosAnalyticsEvent[][];
      vue: KozmosAnalyticsEvent[][];
    } = { react: [], vue: [] };
    const items = (side: "react" | "vue", icon: unknown) => [
      { icon, label: "Home", onClick: () => heard[side].push("Home") },
      {
        icon,
        label: "Saved",
        href: "#saved",
        onClick: () => heard[side].push("Saved"),
      },
      {
        icon,
        label: "Settings",
        href: "#settings",
        disabled: true,
        onClick: () => heard[side].push("Settings"),
      },
    ];

    const reactHost = host();
    reactRoot = createRoot(reactHost);
    await act(async () =>
      reactRoot!.render(
        R(
          KozmosReact.AnalyticsProvider,
          {
            batchDelayMs: 10,
            onDispatch: (events) => void batches.react.push(events),
          },
          R(KozmosReact.BottomNavigation, {
            items: items("react", R("svg")) as never,
          }),
        ),
      ),
    );
    const vueHost = host();
    vueApp = createApp({
      render: () =>
        h(
          KozmosAnalyticsProvider,
          {
            batchDelayMs: 10,
            onDispatch: (events: KozmosAnalyticsEvent[]) =>
              void batches.vue.push(events),
          },
          () => [
            h(KozmosBottomNavigation, {
              items: items("vue", h("svg")) as never,
            }),
          ],
        ),
    });
    vueApp.mount(vueHost);

    for (const [side, root] of [
      ["react", reactHost],
      ["vue", vueHost],
    ] as const)
      for (const element of root.querySelectorAll<HTMLElement>(
        "[data-slot=bottom-navigation-item]",
      )) {
        const event = new MouseEvent("click", {
          bubbles: true,
          cancelable: true,
        });
        await act(async () => void element.dispatchEvent(event));
        heard[side].push(event.defaultPrevented ? "prevented" : "followed");
      }
    await act(async () => wait(40));

    expect(heard.react).toEqual([
      "Home",
      "followed",
      "Saved",
      "followed",
      "prevented",
    ]);
    expect(heard.vue).toEqual(heard.react);
    expect(read(batches.react)).toEqual(
      ["Home", "Saved"].map((label) => ({
        component: "BottomNavigation",
        eventName: "bottom_nav_item_clicked",
        properties: { label },
      })),
    );
    expect(read(batches.vue)).toEqual(read(batches.react));
  });
});
