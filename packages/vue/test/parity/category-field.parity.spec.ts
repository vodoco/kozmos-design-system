// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { createCommentVNode, h, ref } from "vue";
import * as React from "react";
import {
  KozmosAISearchButton,
  KozmosCategoryField,
  KozmosIconButton,
  KozmosThemeProvider,
} from "../../src/index";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * CategoryField in both: its four stories, whose icon React's args give as
 * JSX (Vue's `icon` slot), and the field without an icon, a count or a
 * tint, its count in the app's words, an app's own attributes and style,
 * and its row, on a server; and, mounted, what React's tests cover
 * (CategoryField.test.tsx): the clear heard once, reported as the Button's
 * own `button_clicked` and submitting no form, and the field drawn anew as
 * the category, its count and its row change.
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const glyph = (
  name: "Plane" | "Utensils" | "Bookmark" | "Sliders01",
): Drawn => ({ react: ReactIcons[name], vue: VueIcons[name] });
const field = (
  props: Record<string, unknown>,
  slots: Record<string, (Drawn | string)[]> = {},
) => {
  const { className, ...rest } = props;
  return slotted(
    KozmosReact.CategoryField,
    KozmosCategoryField,
    props,
    slots,
    className === undefined ? rest : { ...rest, class: className },
  );
};
const tint = (colour: string) => ({
  accent: `var(--semantics-category-accent-${colour})`,
  fill: `var(--semantics-category-fill-${colour})`,
  onFill: `var(--semantics-category-on-fill-${colour})`,
});
const gates = { label: "Gates", count: 2, tint: tint("yellow") };

useOverlayPage();

describe("KozmosCategoryField draws what React's CategoryField draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(field(gates, { icon: [glyph("Plane")] }));
    expect(react).toContain('aria-label="Gates, 2 places"');
    expect(vue).toBe(react);
  });

  it("InTheSearchRow: draws what React's story draws", async () => {
    const { react, vue } = await both(
      element("div", { className: "max-w-[402px]" }, [
        field(gates, {
          icon: [glyph("Plane")],
          trailing: [
            {
              react: KozmosReact.IconButton,
              vue: KozmosIconButton,
              props: {
                variant: "outline",
                size: "lg",
                "aria-label": "Filters",
              },
              children: [glyph("Sliders01")],
            },
            {
              react: KozmosReact.AISearchButton,
              vue: KozmosAISearchButton,
            },
          ],
        }),
      ]),
    );
    expect(react).toContain('aria-label="Filters"');
    expect(vue).toBe(react);
  });

  it("Dining: draws what React's story draws", async () => {
    const { react, vue } = await both(
      field(
        { label: "Dining", count: 19, tint: tint("orange") },
        { icon: [glyph("Utensils")] },
      ),
    );
    expect(react).toContain('aria-label="Dining, 19 places"');
    expect(vue).toBe(react);
  });

  it("Bookmarks: draws what React's story draws", async () => {
    const { react, vue } = await both(
      field(
        {
          label: "Bookmarks",
          count: 1,
          tint: {
            accent: "var(--primitives-colors-theme-600)",
            fill: "var(--components-primary-buttons-themed-button-background-idle)",
            onFill:
              "var(--components-primary-buttons-themed-button-foreground-content-idle)",
          },
        },
        { icon: [glyph("Bookmark")] },
      ),
    );
    expect(react).toContain('aria-label="Bookmarks, 1 places"');
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>]>([
    ["a name alone, in the theme's colours", { label: "Bookmarks" }],
    ["a count of none", { label: "Gates", count: 0 }],
    [
      "its count and its clear in the app's words",
      {
        label: "Kapılar",
        count: 2,
        countLabel: (count: number) => `${count} yer`,
        clearLabel: "Kategoriyi temizle",
      },
    ],
    [
      "an app's own attributes, a style over the tint's",
      {
        ...gates,
        className: "m-2",
        id: "category",
        "data-testid": "category",
        "aria-describedby": "hint",
        style: { borderColor: "var(--border)", margin: "4px" },
      },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await both(field(props));
    expect(react).toContain('role="group"');
    expect(vue).toBe(react);
  });

  it("an empty icon and an empty trailing slot draw no box and no row, as React's null", async () => {
    const { react } = await both(field(gates));
    const { vue } = await both({
      react: "div",
      vue: {
        setup: () => () =>
          h(KozmosCategoryField, gates, {
            // What a template's v-if leaves.
            icon: () => [createCommentVNode("v-if")],
            trailing: () => [createCommentVNode("v-if")],
          }),
      },
    });
    expect(vue).toBe(react);
  });
});

describe(
  "KozmosCategoryField's clear, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("is heard once, after the Button's own report, and submits no form", async () => {
      const { react, vue } = await stepsBoth({
        react: (hear) => () =>
          e(
            "form",
            { onSubmit: () => hear("submit") },
            e(KozmosReact.CategoryField, {
              label: "Gates",
              onClear: () => hear("clear"),
            }),
          ),
        vue: (hear) => () =>
          h("form", { onSubmit: () => hear("submit") }, [
            h(KozmosCategoryField, {
              label: "Gates",
              onClear: () => hear("clear"),
            }),
          ]),
        steps: [() => press(button("Clear category")!)],
      });
      expect(react.heard).toEqual(["clear"]);
      expect(react.events.map((event) => event.eventName)).toEqual([
        "button_clicked",
      ]);
      expect(vue).toEqual(react);
    });

    it("follows the category, its count, its tint and its row", async () => {
      const states = [
        { label: "Gates", count: 2 },
        { label: "Dining", count: 1, tint: tint("orange") },
        { label: "Dining" },
      ];
      const { react, vue } = await stepsBoth({
        react: () => () => {
          const [at, setAt] = React.useState(0);
          return e(
            "div",
            null,
            e(KozmosReact.CategoryField, {
              ...states[at],
              trailing: at === 1 ? e("span", null, "Filters") : undefined,
            }),
            e("button", { onClick: () => setAt(at + 1) }, "Next"),
          );
        },
        vue: () => {
          const at = ref(0);
          return () =>
            h("div", [
              h(
                KozmosCategoryField,
                states[at.value],
                at.value === 1 ? { trailing: () => h("span", "Filters") } : {},
              ),
              h("button", { onClick: () => at.value++ }, "Next"),
            ]);
        },
        steps: [() => press(button("Next")!), () => press(button("Next")!)],
      });
      expect(react.drawn[1]).toContain('aria-label="Dining, 1 places"');
      expect(react.drawn[1]).toContain("Filters");
      expect(react.drawn[2]).toContain('aria-label="Dining"');
      expect(react.drawn[2]).not.toContain("Filters");
      expect(vue).toEqual(react);
    });
  },
);
