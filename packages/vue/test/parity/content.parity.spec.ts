// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { Bell01 } from "@kozmos-ds/icons";
import { Bell01 as VueBell01 } from "@kozmos-ds/icons/vue";
import { createApp, h, type App } from "vue";
import {
  KozmosActionCard,
  KozmosAnalyticsProvider,
  KozmosFloatingActionButton,
  KozmosThemeProvider,
  KozmosUserMessage,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * Wave V4's content parts, beside their args stories (stories.parity.spec.ts):
 * the edges React's tests cover. ActionCard with and without its heading,
 * and an empty one; UserMessage's speaker in English, in the product's
 * words, and left out, a word of its own before the words;
 * FloatingActionButton's plus when it is given nothing, each size and
 * placement, an icon, an emotion and an app's class. Then, mounted: a
 * press reports React's Button's `button_clicked`, and a disabled one
 * nothing.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (tree: Drawn) => renderBoth(inTheme(tree));
const vueProps = (props: Record<string, unknown>) => {
  const { className, ...rest } = props;
  return className === undefined ? rest : { ...rest, class: className };
};

describe("KozmosActionCard draws what React's ActionCard draws", () => {
  it.each([
    ["a heading over its content", { title: "2 results" }, ["rows"]],
    ["no heading", {}, ["rows"]],
    ["nothing at all", {}, []],
    ["an app's class and role", { className: "gap-4", role: "group" }, ["x"]],
  ] as const)("%s", async (_name, props, children) => {
    const { title, ...rest } = props as Record<string, unknown>;
    const { react, vue } = await both(
      slotted(
        KozmosReact.ActionCard,
        KozmosActionCard,
        rest,
        {
          ...(title === undefined ? {} : { title: [title as string] }),
          default: [...children],
        },
        vueProps(rest),
      ),
    );
    if (title) expect(react).toContain(`"${title}"`);
    expect(vue).toBe(react);
  });

  it("draws no heading for React's empty title, or Vue's empty #title", async () => {
    const { react, vue } = await both({
      react: () =>
        React.createElement(KozmosReact.ActionCard, { title: "" }, "rows"),
      vue: () =>
        h(KozmosActionCard, null, { title: () => [], default: () => "rows" }),
    });
    expect(react).not.toContain("<p");
    expect(vue).toBe(react);
  });

  it("holds a part in its content as it is", async () => {
    const { react, vue } = await both(
      slotted(
        KozmosReact.ActionCard,
        KozmosActionCard,
        {},
        {
          title: ["1 result"],
          default: [element("ul", { className: "grid" }, ["Gate 4"])],
        },
      ),
    );
    expect(vue).toBe(react);
  });
});

describe("KozmosUserMessage draws what React's UserMessage draws", () => {
  it.each([
    ["in English, by default", {}],
    ["in the product's words", { speakerLabel: "Sie sagten" }],
    ["with no speaker", { speakerLabel: "" }],
    ["with an app's class and attributes", { className: "mt-2", id: "turn" }],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both({
      react: KozmosReact.UserMessage,
      vue: KozmosUserMessage,
      props,
      vueProps: vueProps(props),
      children: ["Wo ist der Aufzug?"],
    });
    expect(vue).toBe(react);
  });

  it("keeps the speaker a word of its own, before the words", async () => {
    const { raw } = await both({
      react: KozmosReact.UserMessage,
      vue: KozmosUserMessage,
      children: ["Wo ist der Aufzug?"],
    });
    for (const html of [raw.react, raw.vue]) {
      const bubble = new DOMParser()
        .parseFromString(html, "text/html")
        .querySelector(".bg-theme-fill")!;
      expect(bubble.textContent).toBe("You said Wo ist der Aufzug?");
      expect(bubble.firstElementChild?.className).toBe("sr-only");
    }
  });
});

describe("KozmosFloatingActionButton draws what React's FloatingActionButton draws", () => {
  const bell: Drawn = {
    react: Bell01,
    vue: VueBell01,
    props: { "aria-hidden": "true", className: "h-6 w-6" },
    vueProps: { "aria-hidden": "true", class: "h-6 w-6" },
  };
  it("fixed, it sits at the inline end, which flips right to left (GAP-308)", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.ThemeProvider,
      vue: KozmosThemeProvider,
      props: { dir: "rtl" },
      children: [
        {
          react: KozmosReact.FloatingActionButton,
          vue: KozmosFloatingActionButton,
          props: { placement: "fixed", "aria-label": "Add" },
        },
      ],
    });
    expect(react).toContain("end-6");
    expect(react).not.toContain("right-6");
    expect(vue).toBe(react);
  });

  it("Loading: the spinner in the icon's place, at each size (GAP-594)", async () => {
    const { react, vue } = await both(
      element("div", { className: "flex flex-wrap items-center gap-4" }, [
        ...[
          { size: "sm" },
          { size: "icon" },
          { size: "lg" },
          { variant: "secondary" },
        ].map((props) => ({
          react: KozmosReact.FloatingActionButton,
          vue: KozmosFloatingActionButton,
          props: { "aria-label": "Add place", isLoading: true, ...props },
        })),
      ]),
    );
    // The spinner is the one picture each draws.
    expect(react.match(/<svg/g)).toHaveLength(4);
    expect(react.match(/kozmos-button-loader/g)).toHaveLength(4);
    expect(vue).toBe(react);
  });

  it.each([
    ["a plus, given nothing", { "aria-label": "Add place" }, []],
    ["its words", {}, ["+"]],
    ["an icon", { "aria-label": "Notify" }, [bell]],
    ["small", { size: "sm", "aria-label": "Add" }, []],
    ["large", { size: "lg", "aria-label": "Add" }, []],
    ["the default size", { size: "default", "aria-label": "Add" }, []],
    ["fixed at the corner", { placement: "fixed", "aria-label": "Add" }, []],
    ["outline", { variant: "outline", "aria-label": "Add" }, []],
    ["with an emotion", { emotion: "danger", "aria-label": "Delete" }, []],
    ["loading", { isLoading: true, "aria-label": "Add" }, []],
    ["loading, its words read and not drawn", { isLoading: true }, ["Add"]],
    ["disabled", { disabled: true, "aria-label": "Add" }, []],
    [
      "an app's class over the recipe's",
      { className: "h-20 w-20 shadow-none", "aria-label": "Add" },
      [],
    ],
  ] as const)("%s", async (_name, props, children) => {
    const { react, vue } = await both({
      react: KozmosReact.FloatingActionButton,
      vue: KozmosFloatingActionButton,
      props,
      vueProps: vueProps(props),
      children: [...children],
    });
    expect(vue).toBe(react);
  });
});

describe("KozmosFloatingActionButton, mounted, as React's", () => {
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
  const read = (events: KozmosAnalyticsEvent[]) =>
    events.map(({ timestamp: _timestamp, ...event }) => event);
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  it.each([
    ["a press reports button_clicked", {}],
    ["a disabled one reports nothing and hears nothing", { disabled: true }],
  ] as const)("%s", async (_name, props) => {
    const heard = {
      react: [] as KozmosAnalyticsEvent[],
      vue: [] as KozmosAnalyticsEvent[],
    };
    const clicks = { react: 0, vue: 0 };
    const reactHost = document.body.appendChild(document.createElement("div"));
    reactRoot = createRoot(reactHost);
    await act(async () =>
      reactRoot!.render(
        React.createElement(
          KozmosReact.AnalyticsProvider,
          {
            batchDelayMs: 0,
            onDispatch: (events) => heard.react.push(...events),
          },
          React.createElement(KozmosReact.FloatingActionButton, {
            ...props,
            "aria-label": "Add place",
            onClick: () => clicks.react++,
          }),
        ),
      ),
    );
    const vueHost = document.body.appendChild(document.createElement("div"));
    vueApp = createApp({
      render: () =>
        h(
          KozmosAnalyticsProvider,
          {
            batchDelayMs: 0,
            onDispatch: (events: KozmosAnalyticsEvent[]) =>
              heard.vue.push(...events),
          },
          () => [
            h(KozmosFloatingActionButton, {
              ...props,
              "aria-label": "Add place",
              onClick: () => clicks.vue++,
            }),
          ],
        ),
    });
    vueApp.mount(vueHost);
    await act(async () => reactHost.querySelector("button")!.click());
    vueHost.querySelector("button")!.click();
    await settle();
    expect(clicks.vue).toBe(clicks.react);
    expect(read(heard.vue)).toEqual(read(heard.react));
    if (!("disabled" in props))
      expect(read(heard.react)).toEqual([
        {
          component: "Button",
          eventName: "button_clicked",
          properties: {
            variant: "default",
            emotion: null,
            disabled: undefined,
          },
        },
      ]);
    else expect(heard.react).toEqual([]);
  });
});
