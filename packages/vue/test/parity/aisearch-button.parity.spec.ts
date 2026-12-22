// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import {
  KozmosAISearchButton,
  KozmosSearchBar,
  KozmosThemeProvider,
} from "../../src/index";
import { button, e, press, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * AISearchButton in both: React's two stories beside the search field, which
 * it draws by hand (its Default is drawn from its args by
 * stories.parity.spec.ts), and the button with its own attributes and
 * label, on a server; and, mounted, its press heard once, reporting nothing
 * of its own and submitting no form (AISearchButton.test.tsx).
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const assistant: Drawn = {
  react: KozmosReact.AISearchButton,
  vue: KozmosAISearchButton,
};
/** The pair, as each of the two stories draws it. */
const row = (width: string) =>
  element("div", { className: width }, [
    slotted(
      KozmosReact.SearchBar,
      KozmosSearchBar,
      { placeholder: "Search this building" },
      { trailing: [assistant] },
    ),
  ]);

useOverlayPage();

describe("KozmosAISearchButton draws what React's AISearchButton draws", () => {
  it("BesideTheSearchField: draws what React's story draws", async () => {
    const { react, vue } = await both(row("max-w-[402px]"));
    expect(react).toContain('aria-label="AI search"');
    expect(vue).toBe(react);
  });

  it("OnANarrowScreen: draws what React's story draws", async () => {
    const { react, vue } = await both(row("w-[320px]"));
    expect(react).toContain("w-[320px]");
    expect(vue).toBe(react);
  });

  it("its own label, class, type and attributes, the button's", async () => {
    const props = {
      label: "Haritaya sor",
      type: "submit",
      disabled: true,
      id: "assistant",
      "data-testid": "assistant",
    };
    const { react, vue } = await both({
      ...assistant,
      props: { ...props, className: "m-2" },
      vueProps: { ...props, class: "m-2" },
    });
    expect(react).toContain('aria-label="Haritaya sor"');
    expect(vue).toBe(react);
  });

  it("what it is given to hold is never drawn, in either", async () => {
    const { react, vue } = await both({ ...assistant, children: ["Ask"] });
    expect(react).not.toContain("Ask");
    expect(vue).toBe(react);
  });
});

describe("KozmosAISearchButton's press, as React's", () => {
  it("is heard once, reports nothing of its own and submits no form", async () => {
    const { react, vue } = await stepsBoth({
      react: (hear) => () =>
        e(
          "form",
          { onSubmit: () => hear("submit") },
          e(KozmosReact.AISearchButton, { onClick: () => hear("click") }),
        ),
      vue: (hear) => () =>
        h("form", { onSubmit: () => hear("submit") }, [
          h(KozmosAISearchButton, { onClick: () => hear("click") }),
        ]),
      steps: [() => press(button("AI search")!)],
    });
    expect(react.heard).toEqual(["click"]);
    expect(react.events).toEqual([]);
    expect(vue).toEqual(react);
  });
});
