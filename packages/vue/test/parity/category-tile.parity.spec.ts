// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as React from "react";
import type { CategoryPresentation } from "@kozmos-ds/product-contracts";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { h, ref } from "vue";
import { KozmosCategoryTile, KozmosThemeProvider } from "../../src/index";
import { button, e, press, STEPS_TIMEOUT, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { slotted } from "./slotted";
import { stepsBoth } from "./steps-both";

/**
 * CategoryTile in both: its three stories, whose icon React's args give as
 * JSX (Vue's `icon` slot), and the tile's states, its count and its words,
 * its tint and an app's own attributes, on a server; and, mounted, what
 * React's tests cover (CategoryTile.test.tsx): the press emits the
 * category's id and nothing else happens until the product turns the
 * choice and it is reported, an unavailable category takes none, and no
 * form is submitted.
 */
const both = (...children: Drawn[]) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children,
  });
const glyph: Drawn = {
  react: ReactIcons.Accessibility,
  vue: VueIcons.Accessibility,
  props: { className: "h-8 w-8" },
  vueProps: { class: "h-8 w-8" },
};
const tile = (
  props: Record<string, unknown>,
  icon: (Drawn | string)[] = [glyph],
) => {
  const { className, ...rest } = props;
  return slotted(
    KozmosReact.CategoryTile,
    KozmosCategoryTile,
    { onSelect: () => {}, ...props },
    { icon },
    {
      onSelect: () => {},
      ...rest,
      ...(className === undefined ? {} : { class: className }),
    },
  );
};
const accessible = {
  id: "accessible-places",
  label: "Accessible places",
  selected: false,
  resultCount: 12,
  resultCountLabel: "12 places",
};
const red = {
  accent: "var(--semantics-category-accent-red)",
  fill: "var(--semantics-category-fill-red)",
  onFill: "var(--semantics-category-on-fill-red)",
};

useOverlayPage();

describe("KozmosCategoryTile draws what React's CategoryTile draws", () => {
  it.each<[string, Record<string, unknown>, string]>([
    ["Default", { category: accessible }, "12 places"],
    [
      "Selected",
      {
        category: {
          id: "accessible-places",
          label: "Accessible places",
          selected: true,
        },
      },
      'aria-pressed="true"',
    ],
    [
      "Tinted",
      { category: accessible, tint: red },
      "--semantics-category-fill-red",
    ],
  ])("%s: draws what React's story draws", async (_name, props, shows) => {
    const { react, vue } = await both(tile({ className: "w-32", ...props }));
    expect(react).toContain(shows);
    expect(vue).toBe(react);
  });

  it.each<[string, Record<string, unknown>]>([
    ["a count of none", { category: { ...accessible, resultCount: 0 } }],
    [
      "the count's words without a count",
      { category: { ...accessible, resultCount: undefined } },
    ],
    [
      "a chosen category in its colours",
      { category: { ...accessible, selected: true }, tint: red },
    ],
    [
      "a category that is not available",
      { category: { ...accessible, disabled: true } },
    ],
    [
      "the disabled attribute, and an app's own",
      {
        category: accessible,
        disabled: true,
        type: "submit",
        id: "tile",
        "data-testid": "tile",
        "aria-label": "Accessible",
        "aria-describedby": "hint",
      },
    ],
    // Decision 78 (GAP-010): a CJK name gets a third line; other scripts two.
    [
      "a name in Japanese",
      { category: { ...accessible, label: "カスタマーサービス" } },
    ],
    [
      "a name in Arabic",
      { category: { ...accessible, label: "خدمة العملاء" } },
    ],
  ])("%s", async (_name, props) => {
    const { react, vue } = await both(tile(props));
    expect(react).toContain('data-category-id="accessible-places"');
    expect(vue).toBe(react);
  });

  it("no icon, and what it is given to hold, are not drawn", async () => {
    const { react } = await both(tile({ category: accessible }, []));
    const { vue } = await both({
      react: "div",
      vue: {
        setup: () => () =>
          h(
            KozmosCategoryTile,
            { category: accessible },
            { icon: () => [], default: () => "Held" },
          ),
      },
    });
    expect(vue).toBe(react);
  });
});

/** An owner's two tiles: the product holds which is chosen. */
const categories: CategoryPresentation[] = [
  { id: "dining", label: "Dining", selected: true },
  { id: "service", label: "Service", selected: false },
];

describe(
  "KozmosCategoryTile's press, as React's",
  { timeout: STEPS_TIMEOUT },
  () => {
    it("emits the category's id, the product turns the choice, and no form is submitted", async () => {
      const { react, vue } = await stepsBoth({
        react: (hear) => () => {
          const [chosen, setChosen] = React.useState("dining");
          return e(
            "form",
            { onSubmit: () => hear("submit") },
            categories.map((category) =>
              e(KozmosReact.CategoryTile, {
                key: category.id,
                category: { ...category, selected: category.id === chosen },
                icon: null,
                onSelect: (id: string) => {
                  hear(`select ${id}`);
                  setChosen(id);
                },
              }),
            ),
          );
        },
        vue: (hear) => {
          const chosen = ref("dining");
          return () =>
            h(
              "form",
              { onSubmit: () => hear("submit") },
              categories.map((category) =>
                h(KozmosCategoryTile, {
                  key: category.id,
                  category: {
                    ...category,
                    selected: category.id === chosen.value,
                  },
                  onSelect: (id: string) => {
                    hear(`select ${id}`);
                    chosen.value = id;
                  },
                }),
              ),
            );
        },
        steps: [
          () => press(button("Service")!),
          () => press(button("Service")!),
        ],
      });
      expect(react.heard).toEqual(["select service", "select service"]);
      expect(react.drawn[0]).toMatch(/aria-pressed="true"[^>]*dining/);
      expect(react.drawn[1]).toMatch(/aria-pressed="true"[^>]*service/);
      expect(react.events).toEqual([
        expect.objectContaining({
          component: "CategoryTile",
          eventName: "category_selected",
          properties: { categoryId: "service" },
        }),
        expect.objectContaining({
          component: "CategoryTile",
          eventName: "category_selected",
          properties: { categoryId: "service" },
        }),
      ]);
      expect(vue).toEqual(react);
    });

    it("an unavailable category, or a disabled tile, takes no press", async () => {
      for (const props of [
        { category: { ...categories[1], disabled: true } },
        { category: categories[1], disabled: true },
      ]) {
        const { react, vue } = await stepsBoth({
          react: (hear) => () =>
            e(KozmosReact.CategoryTile, {
              ...props,
              icon: null,
              onSelect: hear,
            }),
          vue: (hear) => () =>
            h(KozmosCategoryTile, { ...props, onSelect: hear }),
          // The browser's own click, which a disabled button is never sent.
          steps: [() => button("Service")!.click()],
        });
        expect(react.heard).toEqual([]);
        expect(react.events).toEqual([]);
        expect(vue).toEqual(react);
      }
    });

    it("an app's own click listener, which React's types refuse, is heard after select", async () => {
      const heard: string[] = [];
      await stepsBoth({
        react: () => () => e("div"),
        vue: () => () =>
          h(KozmosCategoryTile, {
            category: categories[1],
            onSelect: (id: string) => heard.push(`select ${id}`),
            onClick: () => heard.push("click"),
          }),
        steps: [
          () => {
            const service = button("Service");
            if (service) return press(service);
          },
        ],
      });
      expect(heard).toEqual(["select service", "click"]);
    });
  },
);
