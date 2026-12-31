// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, type App } from "vue";
import {
  KozmosAnalyticsProvider,
  KozmosPagination,
  KozmosPaginationContent,
  KozmosPaginationEllipsis,
  KozmosPaginationItem,
  KozmosPaginationLink,
  KozmosPaginationNext,
  KozmosPaginationPrevious,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import { renderBoth, toReact, toVue, type Drawn } from "./render";

/**
 * React's Pagination story composes the parts by hand: it is drawn here in
 * both, in a server render. Then the edges React's tests cover
 * (Pagination.test.tsx): the landmark's name in the product's words, the
 * current page, a link's size, Previous's and Next's words and names, the
 * one size they keep, and an app's class and attributes on every part.
 * Then, mounted: a click on a page link, and on Next, is reported as
 * `page_changed` before the app's listener hears it, as React's is.
 */
type Child = Drawn | string;
const part =
  (react: React.ElementType, vue: Drawn["vue"]) =>
  (props: Record<string, unknown> = {}, ...children: Child[]): Drawn => {
    const { className, ...rest } = props;
    return {
      react,
      vue,
      props,
      vueProps: className === undefined ? rest : { ...rest, class: className },
      children,
    };
  };
const nav = part(KozmosReact.Pagination, KozmosPagination);
const list = part(KozmosReact.PaginationContent, KozmosPaginationContent);
const item = part(KozmosReact.PaginationItem, KozmosPaginationItem);
const link = part(KozmosReact.PaginationLink, KozmosPaginationLink);
const previous = part(KozmosReact.PaginationPrevious, KozmosPaginationPrevious);
const next = part(KozmosReact.PaginationNext, KozmosPaginationNext);
const ellipsis = part(KozmosReact.PaginationEllipsis, KozmosPaginationEllipsis);

const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (tree: Drawn, keepIds: string[] = []) =>
  renderBoth(inTheme(tree), { keepIds });

const story = () =>
  nav(
    {},
    list(
      {},
      item({}, previous({ href: "#" })),
      item({}, link({ href: "#" }, "1")),
      item({}, link({ href: "#", isActive: true }, "2")),
      item({}, link({ href: "#" }, "3")),
      item({}, ellipsis()),
      item({}, next({ href: "#" })),
    ),
  );

describe("KozmosPagination draws React's Pagination story", () => {
  it("Default", async () => {
    const { react, vue } = await both(story());
    expect(react).toContain('aria-current="page"');
    expect(vue).toBe(react);
  });
});

describe("KozmosPagination draws what React's Pagination draws", () => {
  it.each([
    [
      "a landmark named in the product's words",
      nav({ "aria-label": "Seiten" }),
    ],
    [
      "a landmark's class and attributes",
      nav({
        className: "kozmos-parity mx-0",
        id: "pages",
        "data-parity": "nav",
      }),
    ],
    [
      "a list's and an item's class and attributes",
      list(
        { className: "kozmos-parity gap-0", "data-parity": "list" },
        item({ className: "kozmos-parity", "data-parity": "item" }, "1"),
      ),
    ],
    [
      "a link at each size",
      list(
        {},
        ...(["icon", "default", "sm", "lg"] as const).map((size) =>
          item({}, link({ href: "/2", size }, size)),
        ),
      ),
    ],
    [
      "a current link's class and attributes",
      link(
        {
          href: "/2",
          isActive: true,
          className: "kozmos-parity p-0",
          id: "page-2",
          "aria-label": "Page 2",
        },
        "2",
      ),
    ],
    [
      "Previous and Next in the product's words",
      list(
        {},
        previous({
          href: "/1",
          label: "Zurück",
          "aria-label": "Vorherige Seite",
        }),
        next({ href: "/3", label: "Weiter", "aria-label": "Nächste Seite" }),
      ),
    ],
    [
      "Previous and Next at the steps' one size whatever is asked (GAP-488), current, with a class",
      list(
        {},
        previous({ href: "/1", size: "lg", className: "kozmos-parity ps-0" }),
        next({ href: "/3", size: "default", isActive: true }),
      ),
    ],
    [
      "an ellipsis's class and attributes",
      ellipsis({ className: "kozmos-parity h-11", "data-parity": "more" }),
    ],
  ])("%s", async (_name, tree) => {
    const { react, vue } = await both(tree, ["pages", "page-2"]);
    expect(vue).toBe(react);
  });
});

describe("KozmosPaginationEllipsis is read as React's (GAP-305)", () => {
  it('hides its mark and not its words: "More pages" is read', async () => {
    const { react, vue } = await both(ellipsis());
    // The box is not hidden; the mark is, and the words are there.
    expect(react).toMatch(/<span class="[^"]*">\s*<svg aria-hidden="true"/);
    expect(react).toMatch(/class="sr-only">\s*"More pages"/);
    expect(vue).toBe(react);
  });
});

describe("KozmosPagination, mounted, as React's", () => {
  let reactRoot: Root | undefined;
  let vueApp: App | undefined;
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  afterEach(() => {
    act(() => reactRoot?.unmount());
    vueApp?.unmount();
    reactRoot = undefined;
    vueApp = undefined;
    document.body.replaceChildren();
  });
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  it("a click on a page link and on Next is reported, then heard", async () => {
    const heard = {
      react: [] as string[],
      vue: [] as string[],
    };
    const tree = (side: "react" | "vue") =>
      nav(
        {},
        list(
          {},
          item(
            {},
            link(
              {
                href: "#2",
                ...(side === "react"
                  ? {
                      onClick: (event: { preventDefault(): void }) => {
                        event.preventDefault();
                        heard.react.push("page");
                      },
                    }
                  : {}),
              },
              "2",
            ),
          ),
          item(
            {},
            next({
              href: "#3",
              ...(side === "react"
                ? {
                    onClick: (event: { preventDefault(): void }) => {
                      event.preventDefault();
                      heard.react.push("next");
                    },
                  }
                : {}),
            }),
          ),
        ),
      );
    const vueTree = tree("vue");
    // Vue's listeners, as an app writes them on each part.
    const listen = (node: Drawn, words: string) => {
      node.vueProps = {
        ...node.vueProps,
        onClick: (event: Event) => {
          event.preventDefault();
          heard.vue.push(words);
        },
      };
    };
    const items = (vueTree.children![0] as Drawn).children as Drawn[];
    listen(items[0].children![0] as Drawn, "page");
    listen(items[1].children![0] as Drawn, "next");

    const events = {
      react: [] as KozmosAnalyticsEvent[],
      vue: [] as KozmosAnalyticsEvent[],
    };
    const reactHost = document.body.appendChild(document.createElement("div"));
    reactRoot = createRoot(reactHost);
    await act(async () =>
      reactRoot!.render(
        React.createElement(
          KozmosReact.AnalyticsProvider,
          {
            batchDelayMs: 0,
            onDispatch: (batch: KozmosAnalyticsEvent[]) =>
              events.react.push(...batch),
          },
          toReact(tree("react")),
        ),
      ),
    );
    for (const anchor of reactHost.querySelectorAll("a"))
      await act(async () => anchor.click());
    await act(settle);
    const vueHost = document.body.appendChild(document.createElement("div"));
    vueApp = createApp({
      render: () =>
        h(
          KozmosAnalyticsProvider,
          {
            batchDelayMs: 0,
            onDispatch: (batch: KozmosAnalyticsEvent[]) =>
              events.vue.push(...batch),
          },
          () => [toVue(vueTree)],
        ),
    });
    vueApp.mount(vueHost);
    await nextTick();
    for (const anchor of vueHost.querySelectorAll("a")) anchor.click();
    await settle();
    const read = (all: KozmosAnalyticsEvent[]) =>
      all.map(({ component, eventName, properties }) => ({
        component,
        eventName,
        properties,
      }));
    expect(heard.react).toEqual(["page", "next"]);
    expect(heard.vue).toEqual(heard.react);
    expect(read(events.react)).toEqual([
      {
        component: "Pagination",
        eventName: "page_changed",
        properties: undefined,
      },
      {
        component: "Pagination",
        eventName: "page_changed",
        properties: undefined,
      },
    ]);
    expect(read(events.vue)).toEqual(read(events.react));
  });
});
