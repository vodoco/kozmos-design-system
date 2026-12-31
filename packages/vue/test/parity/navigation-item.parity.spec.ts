// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { createApp, h, type App, type Component, type VNode } from "vue";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactStories from "../../../react/src/components/NavigationItem/NavigationItem.stories";
import * as VueStories from "../../src/components/NavigationItem/NavigationItem.stories";
import { KozmosNavigationItem, KozmosThemeProvider } from "../../src/index";
import { renderBoth } from "./render";

/**
 * React's NavigationItem stories each draw their own render, so the stories
 * parity check cannot draw them from args: here each story's render is drawn
 * in both, server-side, and then the item's edges, as React's tests have
 * them: a link or a button, selected, disabled, each forced state in each
 * placement, the content it infers or is told, the rail's bar, an app's own
 * `aria-current` and `tabindex`, and `as-child` on a router's link. The
 * icons are `@kozmos-ds/icons`' in React and `@kozmos-ds/icons/vue`'s in
 * Vue: the same <svg>.
 *
 * Then mounted, as a click is not in a server render: an item runs its
 * `@click`; a disabled one (by `disabled` or `state`) runs none and stops
 * the link's navigation; `as-child` runs the child's own handler first and
 * the item's after, as Radix's Slot composes them (Reka's runs the item's
 * first), and a disabled one runs the child's alone.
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

/** A story's own render, React's and Vue's, in their theme providers. */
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

const pair = (react: () => React.ReactNode, vue: () => VNode | VNode[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [{ react: () => react(), vue: { setup: () => vue } }],
  });

/** One item in both: React's props, Vue's props and slots. */
const item = (
  props: Record<string, unknown>,
  slots: Record<string, string> = {},
) =>
  pair(
    () =>
      R(
        KozmosReact.NavigationItem,
        {
          ...props,
          ...(slots.icon
            ? { icon: R("svg", { "data-icon": slots.icon }) }
            : {}),
          ...(slots.badge ? { badge: slots.badge } : {}),
          ...(slots.trailing
            ? { trailing: R("svg", { "data-trailing": slots.trailing }) }
            : {}),
        },
        slots.default,
      ),
    () =>
      h(KozmosNavigationItem, props, {
        ...(slots.icon
          ? { icon: () => h("svg", { "data-icon": slots.icon }) }
          : {}),
        ...(slots.badge ? { badge: () => slots.badge } : {}),
        ...(slots.trailing
          ? { trailing: () => h("svg", { "data-trailing": slots.trailing }) }
          : {}),
        ...(slots.default ? { default: () => slots.default } : {}),
      }),
  );

describe("KozmosNavigationItem draws what React's NavigationItem draws", () => {
  for (const name of [
    "Side",
    "Top",
    "Rail",
    "RailRightToLeft",
    "DashboardRail",
    "RailBadges",
    "AI",
  ])
    it(`${name}: draws what React's story draws`, async () => {
      const { react, vue } = await story(name);
      expect(react).toContain("<nav");
      if (name !== "Top") expect(react).toContain("<svg");
      expect(vue).toBe(react);
    });

  // The assistant's colours (GAP-529): the paint in the icon's box, on the
  // selected bar, and neither on a disabled item.
  for (const placement of ["rail", "side", "top"])
    for (const state of [{}, { selected: true }, { disabled: true }])
      it(`variant ai, ${placement}, ${JSON.stringify(state)} (GAP-529)`, async () => {
        const { react, vue } = await item(
          { placement, variant: "ai", ...state },
          { default: "AI Assistant", icon: "stars" },
        );
        expect(react).toContain("kozmos-navigation-item-ai");
        expect(react.includes("<linearGradient")).toBe(!("disabled" in state));
        expect(vue).toBe(react);
      });

  it("RailRightToLeft: right to left, with the bar on the selected item", async () => {
    const { react, vue } = await story("RailRightToLeft");
    expect(react).toContain('dir="rtl"');
    expect(react).toContain('data-slot="navigation-item-indicator"');
    expect(vue).toBe(react);
  });

  it("draws what React's NavigationItem draws", async () => {
    const { react, vue } = await item({}, { default: "Overview" });
    expect(react).toContain('type="button"');
    expect(vue).toBe(react);
  });

  it("a selected link is the page", async () => {
    const { react, vue } = await item(
      { href: "/explore", selected: true },
      { default: "Explore" },
    );
    expect(react).toContain('aria-current="page"');
    expect(react).toContain('data-selected="true"');
    expect(react).not.toContain("type=");
    expect(vue).toBe(react);
  });

  it("a disabled link keeps its href, out of the Tab order", async () => {
    const { react, vue } = await item(
      { href: "/settings", disabled: true },
      { default: "Settings" },
    );
    expect(react).toContain('aria-disabled="true"');
    expect(react).toContain('tabindex="-1"');
    expect(react).toContain('href="/settings"');
    expect(vue).toBe(react);
  });

  it("a disabled button is disabled", async () => {
    const { react, vue } = await item(
      { disabled: true },
      { default: "Settings" },
    );
    expect(react).toContain("disabled");
    expect(vue).toBe(react);
  });

  it.each([
    ["disabled", { disabled: true }],
    ["disabled and selected", { disabled: true, selected: true }],
  ] as const)(
    "%s, on a rail, is drawn grey with no bar (GAP-303, decision 301)",
    async (_name, props) => {
      const { react, vue } = await item(
        { placement: "rail", ...props },
        { default: "Settings" },
      );
      expect(react).toContain("--primitives-colors-foreground-500");
      expect(react).not.toContain("opacity-");
      expect(react).not.toContain("bg-muted");
      expect(react).not.toContain("navigation-item-indicator");
      expect(vue).toBe(react);
    },
  );

  for (const placement of ["top", "side", "rail"])
    for (const state of ["default", "hover", "selected", "focus", "disabled"])
      it(`${placement}, forced ${state}`, async () => {
        const { react, vue } = await item(
          { placement, state },
          { icon: "home", default: "Home" },
        );
        expect(vue).toBe(react);
      });

  for (const placement of ["top", "side", "rail"])
    it(`${placement}, compact, focus-visible and selected`, async () => {
      for (const props of [
        { density: "compact" },
        { focusVisible: true },
        { selected: true, focusVisible: true },
      ]) {
        const { react, vue } = await item(
          { placement, ...props },
          { icon: "home", default: "Home" },
        );
        expect(vue).toBe(react);
      }
    });

  it("an icon-only rail item, named by the app", async () => {
    const { react, vue } = await item(
      { "aria-label": "Search", content: "icon-only", placement: "rail" },
      { icon: "search" },
    );
    expect(react).toContain('data-placement="rail"');
    expect(react).toContain('data-content="icon-only"');
    expect(vue).toBe(react);
  });

  for (const badgeVariant of ["count", "dot"])
    it(`a rail's badge on its icon, ${badgeVariant}, read with the name (GAP-504)`, async () => {
      const slots = { icon: "bell", badge: "3", default: "Notifications" };
      for (const props of [
        {},
        { content: "icon-label" },
        { selected: true },
        { disabled: true },
        { "aria-label": "Alerts" },
        { "aria-labelledby": "title" },
        { content: "icon-only", "aria-label": "Alerts" },
      ]) {
        const { react, vue } = await item(
          { placement: "rail", badgeVariant, ...props },
          slots,
        );
        expect(react).toContain('data-slot="navigation-item-mark"');
        expect(vue).toBe(react);
      }
    });

  it("draws the pill off a rail, and with no icon, whatever badgeVariant says", async () => {
    for (const props of [
      { placement: "side", badgeVariant: "count" },
      { placement: "top", badgeVariant: "dot" },
      { placement: "rail", badgeVariant: "count", icon: false },
    ]) {
      const { icon: hasIcon = true, ...rest } = props as {
        icon?: boolean;
      } & Record<string, unknown>;
      const { react, vue } = await item(rest, {
        ...(hasIcon ? { icon: "bell" } : {}),
        badge: "3",
        default: "Notifications",
      });
      expect(react).not.toContain("navigation-item-mark");
      expect(react).toContain("border-border bg-background");
      expect(vue).toBe(react);
    }
  });

  it("infers its content from what it is given", async () => {
    for (const slots of [
      { icon: "home", default: "Overview" },
      { icon: "bell", badge: "3", default: "Notifications" },
      { icon: "cog", badge: "3", trailing: "chevron", default: "Settings" },
      { default: "Plain" },
    ]) {
      const { react, vue } = await item({}, slots);
      expect(vue).toBe(react);
    }
  });

  it("draws only what its content names", async () => {
    const all = {
      icon: "home",
      badge: "3",
      trailing: "chevron",
      default: "Overview",
    };
    for (const content of ["label", "icon-label", "badge", "trailing"]) {
      for (const placement of ["side", "rail"]) {
        const { react, vue } = await item({ content, placement }, all);
        expect(vue).toBe(react);
      }
    }
  });

  it("an app's own aria-current, tabindex and role", async () => {
    const { react, vue } = await pair(
      () =>
        R(
          KozmosReact.NavigationItem,
          {
            "aria-current": "step",
            selected: true,
            tabIndex: 3,
            role: "tab",
            className: "app",
          },
          "Step",
        ),
      () =>
        h(
          KozmosNavigationItem,
          {
            "aria-current": "step",
            selected: true,
            tabindex: 3,
            role: "tab",
            class: "app",
          },
          () => "Step",
        ),
    );
    expect(react).toContain('aria-current="step"');
    expect(react).toContain('tabindex="3"');
    expect(vue).toBe(react);
  });

  it("a label in place of the default slot's", async () => {
    const { react, vue } = await pair(
      () =>
        R(KozmosReact.NavigationItem, { label: "Gates" }, "Ignored children"),
      () =>
        h(KozmosNavigationItem, null, {
          label: () => "Gates",
          default: () => "Ignored children",
        }),
    );
    expect(react).toContain("Gates");
    expect(react).not.toContain("Ignored");
    expect(vue).toBe(react);
  });

  it("as-child: drawn on a router's link, the icon, label and badge inside it", async () => {
    const { react, vue } = await pair(
      () =>
        R(
          KozmosReact.NavigationItem,
          {
            asChild: true,
            content: "badge",
            icon: R("svg", { "data-icon": "home" }),
            badge: 3,
            selected: true,
          },
          R("a", { href: "/home", className: "router-link" }, "Home"),
        ),
      () =>
        h(
          KozmosNavigationItem,
          { asChild: true, content: "badge", selected: true },
          {
            icon: () => h("svg", { "data-icon": "home" }),
            badge: () => 3,
            default: () => [
              h("a", { href: "/home", class: "router-link" }, "Home"),
            ],
          },
        ),
    );
    expect(react).toContain('href="/home"');
    expect(react).toContain('aria-current="page"');
    expect(react).toContain("router-link");
    expect(react).not.toContain("<button");
    expect(vue).toBe(react);
  });

  it("as-child, on a rail and disabled", async () => {
    const { react, vue } = await pair(
      () =>
        R(
          KozmosReact.NavigationItem,
          {
            asChild: true,
            placement: "rail",
            disabled: true,
            selected: true,
            icon: R("svg", { "data-icon": "map" }),
          },
          R("a", { href: "/map" }, "Map"),
        ),
      () =>
        h(
          KozmosNavigationItem,
          { asChild: true, placement: "rail", disabled: true, selected: true },
          {
            icon: () => h("svg", { "data-icon": "map" }),
            default: () => [h("a", { href: "/map" }, "Map")],
          },
        ),
    );
    expect(react).toContain('tabindex="-1"');
    expect(react).not.toContain(" disabled");
    expect(vue).toBe(react);
  });
});

describe("KozmosNavigationItem runs its click as React's does", () => {
  let reactRoot: Root | undefined;
  let vueApp: App | undefined;
  afterEach(() => {
    act(() => reactRoot?.unmount());
    vueApp?.unmount();
    reactRoot = vueApp = undefined;
    document.body.replaceChildren();
  });
  const host = () => document.body.appendChild(document.createElement("div"));

  /**
   * Draws the item in both, clicks its element, and returns what each heard,
   * in order, and whether the click's default was prevented.
   */
  async function click(
    props: Record<string, unknown>,
    child?: "link",
  ): Promise<{ react: string[]; vue: string[] }> {
    const heard: { react: string[]; vue: string[] } = { react: [], vue: [] };
    const listen = (side: "react" | "vue", name: string) => (event: Event) =>
      heard[side].push(
        `${name}${event.defaultPrevented ? " (prevented)" : ""}`,
      );

    const reactHost = host();
    reactRoot = createRoot(reactHost);
    await act(async () =>
      reactRoot!.render(
        R(
          KozmosReact.NavigationItem,
          {
            ...props,
            onClick: listen("react", "item") as never,
          },
          child
            ? R(
                "a",
                {
                  href: "#child",
                  onClick: (event: React.MouseEvent) =>
                    listen("react", "child")(event.nativeEvent),
                },
                "Gates",
              )
            : "Gates",
        ),
      ),
    );
    const vueHost = host();
    vueApp = createApp({
      render: () =>
        h(
          KozmosNavigationItem,
          { ...props, onClick: listen("vue", "item") },
          () =>
            child
              ? [
                  h(
                    "a",
                    { href: "#child", onClick: listen("vue", "child") },
                    "Gates",
                  ),
                ]
              : "Gates",
        ),
    });
    vueApp.mount(vueHost);

    for (const [side, root] of [
      ["react", reactHost],
      ["vue", vueHost],
    ] as const) {
      const element = root.querySelector<HTMLElement>("a, button")!;
      const event = new MouseEvent("click", {
        bubbles: true,
        cancelable: true,
      });
      await act(async () => void element.dispatchEvent(event));
      heard[side].push(event.defaultPrevented ? "prevented" : "followed");
    }
    act(() => reactRoot?.unmount());
    vueApp.unmount();
    reactRoot = vueApp = undefined;
    document.body.replaceChildren();
    return heard;
  }

  it("runs @click on a button and on a link", async () => {
    for (const props of [{}, { href: "#gates" }, { selected: true }]) {
      const { react, vue } = await click(props);
      expect(react).toEqual(["item", "followed"]);
      expect(vue).toEqual(react);
    }
  });

  it("disabled, or drawn disabled, runs nothing and stops the link", async () => {
    for (const props of [
      { href: "#gates", disabled: true },
      { href: "#gates", state: "disabled" },
    ]) {
      const { react, vue } = await click(props);
      expect(react, JSON.stringify(props)).toEqual(["prevented"]);
      expect(vue, JSON.stringify(props)).toEqual(react);
    }
  });

  it("as-child: the child's own handler first, then the item's", async () => {
    const { react, vue } = await click({ asChild: true }, "link");
    expect(react).toEqual(["child", "item", "followed"]);
    expect(vue).toEqual(react);
  });

  it("as-child: any listener both have runs the child's first, as Radix's Slot runs it", async () => {
    const heard: { react: string[]; vue: string[] } = { react: [], vue: [] };
    const reactHost = host();
    reactRoot = createRoot(reactHost);
    await act(async () =>
      reactRoot!.render(
        R(
          KozmosReact.NavigationItem,
          {
            asChild: true,
            onKeyDown: () => heard.react.push("item"),
          },
          R(
            "a",
            { href: "#child", onKeyDown: () => heard.react.push("child") },
            "Gates",
          ),
        ),
      ),
    );
    const vueHost = host();
    vueApp = createApp({
      render: () =>
        h(
          KozmosNavigationItem,
          { asChild: true, onKeydown: () => heard.vue.push("item") },
          () => [
            h(
              "a",
              { href: "#child", onKeydown: () => heard.vue.push("child") },
              "Gates",
            ),
          ],
        ),
    });
    vueApp.mount(vueHost);
    for (const root of [reactHost, vueHost])
      await act(
        async () =>
          void root
            .querySelector("a")!
            .dispatchEvent(
              new KeyboardEvent("keydown", { key: "Enter", bubbles: true }),
            ),
      );
    expect(heard.react).toEqual(["child", "item"]);
    expect(heard.vue).toEqual(heard.react);
  });

  it("as-child and disabled: the child's handler alone, and the link stopped", async () => {
    const { react, vue } = await click(
      { asChild: true, disabled: true },
      "link",
    );
    expect(react).toEqual(["child", "prevented"]);
    expect(vue).toEqual(react);
  });
});
