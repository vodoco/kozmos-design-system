// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { createCommentVNode, h, ref, type VNode } from "vue";
import { KozmosMapInfoPanel } from "../../src/index";
import {
  button,
  e,
  mountReact,
  mountVue,
  serverBoth,
  STEPS_TIMEOUT,
  unmountAll,
  useOverlayPage,
} from "./overlays";
import { content, type Props } from "./map-info";
import { run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both: LongContent, whose introduction React's story builds; then each
 * state React's tests draw (MapInfoPanel.test.tsx): sections with nothing in
 * them left out, translated words, artwork above the title, markup drawn as
 * text, which destinations are links, and the title's own id. Then, mounted,
 * the questions opening one at a time (the panel's own, and held by an
 * owner), the close button and where it is handed.
 */
/** The panel in both: `className` is Vue's `class`, `brand` its slot's words. */
const reactPanel = ({ brand, extra, ...props }: Props) =>
  e(KozmosReact.MapInfoPanel, {
    ...(props as unknown as KozmosReact.MapInfoPanelProps),
    ...(brand ? { brand: e("span", null, brand as string) } : {}),
    ...(extra ? { extra: e("span", null, extra as string) } : {}),
  });
const vuePanel = ({ brand, extra, className, ...props }: Props): VNode =>
  h(KozmosMapInfoPanel, { ...props, class: className } as never, {
    ...(brand ? { brand: () => h("span", brand as string) } : {}),
    ...(extra ? { extra: () => h("span", extra as string) } : {}),
  });
const both = (props: Props) =>
  serverBoth(reactPanel(props), () => vuePanel(props));
const noop = () => {};
const onScreen = (text: string) =>
  document.body.textContent?.includes(text) ?? false;

describe("KozmosMapInfoPanel draws what React's MapInfoPanel draws", () => {
  const entry = (label: string, href: string) => ({ id: href, label, href });
  const drawings: Record<string, [Props, string]> = {
    "LongContent: draws what React's story draws": [
      {
        content: {
          ...content,
          introduction: "Detailed venue information. ".repeat(60),
        },
      },
      "Detailed venue information.",
    ],
    "a title alone, every empty section left out": [
      {
        content: {
          title: "About this map",
          introduction: "",
          faqs: [],
          credits: [],
          links: [],
          versions: [],
        },
      },
      "About this map",
    ],
    "translated words, for its close button and its sections": [
      {
        content,
        closeLabel: "Schließen",
        faqLabel: "Fragen",
        copyrightLabel: "Urheberrecht",
      },
      "Urheberrecht",
    ],
    "approved artwork above the title": [
      { content, brand: "Northfield" },
      "kozmos-map-info-brand",
    ],
    "the product's own content, after the versions": [
      { content, extra: "Take it with you" },
      "kozmos-map-info-extra",
    ],
    "markup as text": [
      {
        content: {
          title: "<b>About</b>",
          introduction: "<img src=x onerror=alert(1)>",
        },
      },
      '"<b>About</b>"',
    ],
    "a link only to a safe destination": [
      {
        content: {
          title: "Links",
          credits: [
            entry("Web", "https://example.com/map"),
            entry("Phone", "tel:+441234567890"),
          ],
          links: [
            entry("Script", "javascript:alert(1)"),
            entry("Relative", "/about"),
            entry("Credentials", "https://user:secret@example.com"),
            entry("Mail", "mailto:support@example.com"),
          ],
        },
      },
      'href="https://example.com/map"',
    ],
    "attributes on the region": [
      {
        content,
        id: "information",
        className: "h-full",
        "data-map": "north",
      },
      'data-map="north"',
    ],
  };
  for (const [name, [props, holds]] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both({ onClose: noop, ...props });
      expect(react).toContain(holds);
      expect(react).not.toContain("javascript:");
      expect(vue).toBe(react);
    });

  it("leaves the artwork's box out for a brand slot that draws nothing, as React's with none", async () => {
    const { react, vue } = await serverBoth(
      reactPanel({ content, onClose: noop }),
      () =>
        h(
          KozmosMapInfoPanel,
          { content, onClose: noop },
          // What `v-if` leaves in a slot while it is false.
          { brand: () => [createCommentVNode("v-if")] },
        ),
    );
    expect(react).not.toContain("kozmos-map-info-brand");
    expect(vue).toBe(react);
  });
});

describe("KozmosMapInfoPanel does what React's does", () => {
  useOverlayPage();
  const ask = (name: string) => () => button(name)!.click();

  it(
    "opens one question at a time when nothing holds it, as React's: update:expandedFAQ fires as React's onExpandedFAQChange",
    async () => {
      const { react, vue } = await run(
        {
          react: (on) => () =>
            reactPanel({
              content,
              onClose: noop,
              onExpandedFAQChange: on("update:expandedFAQ"),
            }),
          vue: (on) => () =>
            h(KozmosMapInfoPanel, {
              content,
              onClose: noop,
              "onUpdate:expandedFAQ": on("update:expandedFAQ"),
            }),
        },
        [
          ask("How do I change floors?"),
          ask("Where are the toilets?"),
          ask("Where are the toilets?"),
        ],
      );
      expect(react.calls).toEqual([
        ["update:expandedFAQ", "floors"],
        ["update:expandedFAQ", "toilets"],
        ["update:expandedFAQ", ""],
      ]);
      expect(react.pages[1]).toContain("Open the floor selector");
      expect(react.pages[2]).not.toContain("Open the floor selector");
      expect(vue.calls).toEqual(react.calls);
      expect(vue.pages).toEqual(react.pages);
      expect(vue.events).toEqual(react.events);
    },
    STEPS_TIMEOUT,
  );

  it("draws the question its owner holds, and asks before it changes", async () => {
    const app = shared({ faq: "floors" });
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactPanel({
            content,
            onClose: noop,
            expandedFAQ: app.useReact().faq,
            onExpandedFAQChange: on("update:expandedFAQ"),
          }),
        vue: (on) => () =>
          vuePanel({
            content,
            onClose: noop,
            expandedFAQ: app.vue().faq,
            "onUpdate:expandedFAQ": on("update:expandedFAQ"),
          }),
      },
      [ask("Where are the toilets?"), () => app.set({ faq: "toilets" })],
      app.reset,
    );
    expect(react.calls).toEqual([["update:expandedFAQ", "toilets"]]);
    // Asked, not taken: the owner kept the first open.
    expect(react.pages[1]).toContain("Open the floor selector");
    expect(react.pages[2]).toContain("Search for toilets");
    expect(vue.calls).toEqual(react.calls);
    expect(vue.pages).toEqual(react.pages);
  });

  it("close fires as React's onClose, once, from the button it hands out", async () => {
    const handed: Record<string, { current: HTMLButtonElement | null }> = {
      react: { current: null },
      vue: { current: null },
    };
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactPanel({
            content,
            closeButtonRef: handed.react,
            onClose: () => on("close")(),
          }),
        vue: (on) => () =>
          h(KozmosMapInfoPanel, {
            content,
            closeButtonRef: handed.vue,
            onClose: on("close"),
          }),
      },
      [() => (handed.vue.current ?? handed.react.current)!.click()],
    );
    expect(react.calls).toEqual([["close"]]);
    expect(vue).toEqual(react);
  });

  it("names itself by the title's id the product gives", async () => {
    const named = () => {
      const region = document.querySelector("section")!;
      return [
        region.getAttribute("aria-labelledby"),
        document.getElementById("about")?.textContent,
      ];
    };
    await mountReact(reactPanel({ content, titleId: "about", onClose: noop }));
    const react = named();
    await mountVue(() => vuePanel({ content, titleId: "about" }));
    expect(react).toEqual(["about", "About this map"]);
    expect(named()).toEqual(react);
  });

  it("hands its close button to a function and a Vue ref too, and takes it back as it goes", async () => {
    const called: (string | null)[] = [];
    const held = ref<HTMLButtonElement | null>(null);
    await mountVue(() => [
      h(KozmosMapInfoPanel, {
        content,
        closeButtonRef: (close) =>
          void called.push(close?.getAttribute("aria-label") ?? null),
      }),
      h(KozmosMapInfoPanel, {
        content,
        closeLabel: "Second",
        closeButtonRef: held as never,
      }),
    ]);
    expect(onScreen("About this map")).toBe(true);
    // Again at each patch, as Vue calls any function ref, with the same one.
    expect([...new Set(called)]).toEqual(["Close information"]);
    expect(held.value).toBe(button("Second"));
    unmountAll();
    expect(called.at(-1)).toBeNull();
    expect(held.value).toBeNull();
  });
});
