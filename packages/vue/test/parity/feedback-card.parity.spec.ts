// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, type App } from "vue";
import {
  KozmosAnalyticsProvider,
  KozmosFeedbackCard,
  KozmosThemeProvider,
  type KozmosAnalyticsEvent,
} from "../../src/index";
import { normalizeHtml } from "./normalize-html";
import { STEPS_TIMEOUT } from "./overlays";
import { renderBoth } from "./render";

/**
 * FeedbackCard's args stories are drawn in both by stories.parity.spec.ts.
 * Here, the edges React's tests cover (FeedbackCard.test.tsx), first as
 * rendered: each scale, its words, the heading's level, glass and an app's
 * class. Then mounted in both, in an analytics provider: a choice, a comment
 * and a submit emit `submitFeedback` with what React's onSubmitFeedback is
 * given, report `feedback_submitted` and no `button_clicked`, and draw the
 * thanks; the submit waits for an answer; thumbs-up is 2; the counted
 * comment says its count and its minimum.
 */
const both = (props: Record<string, unknown>) => {
  const { className, ...rest } = props;
  return renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      {
        react: KozmosReact.FeedbackCard,
        vue: KozmosFeedbackCard,
        props,
        vueProps:
          className === undefined ? rest : { ...rest, class: className },
      },
    ],
  });
};

describe("KozmosFeedbackCard draws what React's FeedbackCard draws", () => {
  it.each([
    ["by default", {}],
    ["on thumbs", { variant: "thumbs" }],
    ["counted", { count: { limit: 512, minimum: 50 } }],
    [
      "in the caller's words",
      {
        title: "Valora tu experiencia",
        description: "¿Qué tal la ruta?",
        commentPlaceholder: "Cuéntanos más",
        submitLabel: "Enviar",
      },
    ],
    ["submitting, in its words", { isSubmitting: true, submittingLabel: "…" }],
    ["under a level-2 heading", { titleLevel: 2 }],
    ["on glass", { surface: "glass" }],
    ["with an app's class and role", { className: "w-[360px]", role: "form" }],
  ] as const)("%s", async (_name, props) => {
    const { react, vue } = await both(props);
    expect(vue).toBe(react);
  });

  it("draws its description muted through the class glass turns to ink", async () => {
    const { react } = await both({ surface: "glass" });
    expect(react).toContain('class="kozmos-muted-text m-0 text-sm"');
    expect(react).not.toMatch(/text-muted-foreground"[^>]*>\s*"How was/);
  });
});

describe(
  "KozmosFeedbackCard, mounted, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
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
    const snapshot = (root: HTMLElement) => normalizeHtml(root.innerHTML);

    async function drawBoth(props: Record<string, unknown>) {
      const heard = {
        react: {
          submits: [] as unknown[][],
          events: [] as KozmosAnalyticsEvent[],
        },
        vue: {
          submits: [] as unknown[][],
          events: [] as KozmosAnalyticsEvent[],
        },
      };
      const reactHost = document.body.appendChild(
        document.createElement("div"),
      );
      reactRoot = createRoot(reactHost);
      await act(async () =>
        reactRoot!.render(
          React.createElement(
            KozmosReact.AnalyticsProvider,
            {
              batchDelayMs: 0,
              onDispatch: (events) => heard.react.events.push(...events),
            },
            React.createElement(KozmosReact.FeedbackCard, {
              ...props,
              onSubmitFeedback: (...args: unknown[]) =>
                heard.react.submits.push(args),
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
                heard.vue.events.push(...events),
            },
            () => [
              h(KozmosFeedbackCard, {
                ...props,
                onSubmitFeedback: (...args: unknown[]) =>
                  heard.vue.submits.push(args),
              }),
            ],
          ),
      });
      vueApp.mount(vueHost);
      await nextTick();
      return { heard, reactHost, vueHost };
    }
    const inBoth = async (
      hosts: { reactHost: HTMLElement; vueHost: HTMLElement },
      fn: (root: HTMLElement) => void,
    ) => {
      await act(async () => fn(hosts.reactHost));
      await act(async () => fn(hosts.vueHost));
      await nextTick();
    };
    const radios = (root: HTMLElement) => [
      ...root.querySelectorAll<HTMLButtonElement>('[role="radio"]'),
    ];
    const submit = (root: HTMLElement) =>
      [...root.querySelectorAll<HTMLButtonElement>("button")].at(-1)!;
    // React's Textarea listens for input as its change; Vue's as its model.
    const type = (text: string) => (root: HTMLElement) => {
      const field = root.querySelector("textarea")!;
      const setter = Object.getOwnPropertyDescriptor(
        HTMLTextAreaElement.prototype,
        "value",
      )!.set!;
      setter.call(field, text);
      field.dispatchEvent(new Event("input", { bubbles: true }));
    };

    it("submits the rating and the comment, and thanks the visitor", async () => {
      const drawn = await drawBoth({});
      expect(submit(drawn.reactHost).disabled).toBe(true);
      expect(submit(drawn.vueHost).disabled).toBe(true);
      await inBoth(drawn, (root) => radios(root)[3].click());
      await inBoth(drawn, type("Clear signage."));
      expect(snapshot(drawn.vueHost)).toBe(snapshot(drawn.reactHost));
      expect(submit(drawn.vueHost).disabled).toBe(false);
      await inBoth(drawn, (root) => submit(root).click());
      await settle();
      expect(drawn.heard.react.submits).toEqual([[4, "Clear signage."]]);
      expect(drawn.heard.vue.submits).toEqual(drawn.heard.react.submits);
      // The choice reports Rating's own event; the submit its own, and no
      // button_clicked (React's WithoutGenericClick).
      expect(read(drawn.heard.react.events)).toEqual([
        {
          component: "Rating",
          eventName: "rating_changed",
          properties: { value: 4, max: 5, variant: "stars" },
        },
        {
          component: "FeedbackCard",
          eventName: "feedback_submitted",
          properties: { rating: 4 },
        },
      ]);
      expect(read(drawn.heard.vue.events)).toEqual(
        read(drawn.heard.react.events),
      );
      expect(drawn.reactHost.textContent).toContain(
        "Thank you for the feedback!",
      );
      expect(drawn.reactHost.querySelector(".bg-success\\/10")).not.toBeNull();
      expect(snapshot(drawn.vueHost)).toBe(snapshot(drawn.reactHost));
    });

    it("moves focus from Submit to the thanks, and takes none from elsewhere (GAP-309)", async () => {
      const seen: Record<string, string[]> = {};
      for (const side of ["react", "vue"] as const) {
        seen[side] = [];
        for (const from of ["submit", "elsewhere"] as const) {
          const drawn = await drawBoth({});
          const root = side === "react" ? drawn.reactHost : drawn.vueHost;
          const outside = document.body.appendChild(
            document.createElement("button"),
          );
          await inBoth(drawn, (host) => radios(host)[3].click());
          const button = submit(root);
          await act(async () => {
            (from === "submit" ? button : outside).focus();
            button.click();
          });
          await nextTick();
          await settle();
          const active = document.activeElement as HTMLElement | null;
          seen[side].push(
            active === outside
              ? "elsewhere"
              : `${active?.tagName.toLowerCase()} ${active?.textContent}`,
          );
          act(() => reactRoot?.unmount());
          vueApp?.unmount();
          reactRoot = undefined;
          vueApp = undefined;
          document.body.replaceChildren();
        }
      }
      expect(seen.react).toEqual([
        "h3 Thank you for the feedback!",
        "elsewhere",
      ]);
      expect(seen.vue).toEqual(seen.react);
    });

    it("asks with two thumbs, and thumbs-up submits as 2", async () => {
      const drawn = await drawBoth({ variant: "thumbs", titleLevel: 2 });
      expect(radios(drawn.vueHost)).toHaveLength(2);
      await inBoth(drawn, (root) =>
        root.querySelector<HTMLButtonElement>('[aria-label="Good"]')!.click(),
      );
      await inBoth(drawn, (root) => submit(root).click());
      await settle();
      expect(drawn.heard.react.submits).toEqual([[2, ""]]);
      expect(drawn.heard.vue.submits).toEqual(drawn.heard.react.submits);
      expect(drawn.vueHost.querySelector("h2")).not.toBeNull();
      expect(snapshot(drawn.vueHost)).toBe(snapshot(drawn.reactHost));
    });

    it("counts the comment, and says its minimum", async () => {
      const drawn = await drawBoth({ count: { limit: 512, minimum: 50 } });
      expect(drawn.vueHost.textContent).toContain("0/512");
      await inBoth(drawn, type("I got lost while navigating."));
      const alert = drawn.vueHost.querySelector('[role="alert"]')!;
      expect(alert.textContent).toContain("28/512");
      expect(alert.textContent).toContain(
        "Please enter at least 50 characters.",
      );
      expect(snapshot(drawn.vueHost)).toBe(snapshot(drawn.reactHost));
    });

    it("a submitting card's submit stays disabled, answered or not", async () => {
      const drawn = await drawBoth({ isSubmitting: true });
      await inBoth(drawn, (root) => radios(root)[4].click());
      expect(submit(drawn.reactHost).disabled).toBe(true);
      expect(submit(drawn.vueHost).disabled).toBe(true);
      expect(submit(drawn.vueHost).textContent).toBe("Submitting...");
      expect(snapshot(drawn.vueHost)).toBe(snapshot(drawn.reactHost));
    });
  },
);
