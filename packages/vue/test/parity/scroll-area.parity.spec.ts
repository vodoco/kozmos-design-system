// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  KozmosCard,
  KozmosScrollArea,
  KozmosThemeProvider,
} from "../../src/index";
import { renderBoth, type Drawn } from "./render";

/**
 * ScrollArea, whose stories React draws by hand, drawn in both on a server
 * from one description: HorizontalQuickAccess's row of Cards and
 * VerticalContent's fifty rows; then what React's tests cover: vertical by
 * default and claiming a height, sideways without one, both ways with two
 * axes' snapping, a visible scrollbar, the viewport named and given a class
 * and a style of its own (`viewport-props`), and an app's attributes on the
 * outer box.
 */
type Props = Record<string, unknown>;

const area = (props: Props, children: (Drawn | string)[]): Drawn => {
  const { className, viewportProps, ...rest } = props;
  const vueViewport = viewportProps
    ? (() => {
        const { className: inner, ...others } = viewportProps as Props;
        return {
          ...others,
          ...(inner === undefined ? {} : { class: inner }),
        };
      })()
    : undefined;
  return {
    react: KozmosReact.ScrollArea,
    vue: KozmosScrollArea,
    props,
    vueProps: {
      ...rest,
      ...(className === undefined ? {} : { class: className }),
      ...(vueViewport ? { viewportProps: vueViewport } : {}),
    },
    children,
  };
};
const div = (className: string, children: (Drawn | string)[]): Drawn => ({
  react: "div",
  vue: "div",
  props: { className },
  vueProps: { class: className },
  children,
});
const both = (tree: Drawn) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [tree],
  });

describe("KozmosScrollArea draws what React's ScrollArea draws", () => {
  it("HorizontalQuickAccess: a snapping row of Cards, sideways", async () => {
    const card = (i: number): Drawn => ({
      react: KozmosReact.Card,
      vue: KozmosCard,
      props: {
        className:
          "w-[200px] h-[120px] flex items-center justify-center bg-muted",
      },
      vueProps: {
        class: "w-[200px] h-[120px] flex items-center justify-center bg-muted",
      },
      children: [`Item ${i}`],
    });
    const { react, vue } = await both(
      div("w-[360px] border rounded-container bg-card overflow-hidden", [
        area(
          { orientation: "horizontal", snap: "x", className: "p-4 w-full" },
          [
            div(
              "flex gap-4",
              [1, 2, 3, 4, 5, 6].map((i) =>
                div("snap-start shrink-0", [card(i)]),
              ),
            ),
          ],
        ),
      ]),
    );
    expect(react).toContain("snap-x snap-mandatory");
    expect(vue).toBe(react);
  });

  it("VerticalContent: fifty rows, down", async () => {
    const { react, vue } = await both(
      div("w-[300px] h-[400px] border rounded-container bg-card", [
        area(
          { orientation: "vertical", className: "p-4 h-full w-full" },
          Array.from({ length: 50 }).map((_, i) =>
            div("py-2 border-b last:border-b-0 text-sm", [
              `Scroll Item ${i + 1}`,
            ]),
          ),
        ),
      ]),
    );
    expect(react).toContain("overflow-y-auto");
    expect(vue).toBe(react);
  });

  it.each<[string, Props]>([
    ["by default", {}],
    [
      "sideways, with its scrollbar",
      { orientation: "horizontal", hideScrollbar: false },
    ],
    ["both ways, snapping both", { orientation: "both", snap: "both" }],
    ["snapping down", { snap: "y" }],
    [
      "its viewport named, with a class and a style of its own",
      {
        viewportProps: {
          "aria-label": "Quick access",
          className: "gap-2",
          style: { scrollPaddingInline: "16px" },
        },
      },
    ],
    [
      "an app's class and attributes on the outer box",
      { className: "max-h-96", id: "results", "data-parity": "scroll" },
    ],
  ])("%s, as React's", async (_name, props) => {
    const { react, vue } = await both(area(props, ["Rows"]));
    expect(react).toContain('tabindex="0"');
    expect(vue).toBe(react);
  });
});
