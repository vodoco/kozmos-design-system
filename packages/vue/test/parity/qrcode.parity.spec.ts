// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { act } from "react";
import { h, nextTick } from "vue";
import {
  KozmosQRCode,
  KozmosStack,
  KozmosText,
  KozmosThemeProvider,
} from "../../src/index";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";

/**
 * QRCode (GAP-126) drawn in both, as its stories draw it: Default by the
 * stories check, Sizes and ErrorCorrection here. Then mounted: the same whole
 * pixels of the same screen, found again after a zoom, and the same warning,
 * once, for a text no code can hold.
 */
type Props = Record<string, unknown>;
const ROUTE = {
  value: "https://example.com/r/4x9k2",
  label: "Opens the route on your phone",
};
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const code = (props: Props = {}): Drawn => ({
  react: KozmosReact.QRCode,
  vue: KozmosQRCode,
  props: { ...ROUTE, ...props },
});
const stack = (props: Props, ...children: Drawn[]): Drawn => ({
  react: KozmosReact.Stack,
  vue: KozmosStack,
  props: { gap: 4, ...props },
  children,
});

describe("QRCode", () => {
  it("draws Sizes the same", async () => {
    const { react, vue } = await renderBoth(
      inTheme(
        stack(
          { align: "end", direction: "row", wrap: "wrap" },
          ...[96, 132, 200].map((size) => code({ size })),
        ),
      ),
    );
    expect(react.match(/role="img"/g)).toHaveLength(3);
    expect(vue).toBe(react);
  });

  it("draws ErrorCorrection the same", async () => {
    const { react, vue } = await renderBoth(
      inTheme(
        stack(
          { direction: "row", wrap: "wrap" },
          ...["low", "medium", "quartile", "high"].map((errorCorrection) =>
            stack({ align: "center", gap: 2 }, code({ errorCorrection }), {
              react: KozmosReact.Text,
              vue: KozmosText,
              props: { color: "muted", size: "sm" },
              children: [errorCorrection],
            }),
          ),
        ),
      ),
    );
    expect(new Set(react.match(/ d="[^"]+"/g)).size).toBe(4);
    expect(vue).toBe(react);
  });

  it.each<[string, Props]>([
    ["a tile too small for whole pixels", { size: 24 }],
    ["a text in Arabic", { value: "https://example.com/r/مرحبا" }],
    ["a style and a class of the app's", {}],
  ])("draws %s the same", async (_, props) => {
    const { react, vue } = await renderBoth({
      ...code({ ...props, className: "mine", style: { margin: 4 } }),
      vueProps: { ...ROUTE, ...props, class: "mine", style: "margin: 4px" },
    });
    expect(react).toContain('class="mine"');
    expect(vue).toBe(react);
  });

  it.each([
    ["no text", ""],
    ["a text no code holds", "x".repeat(2332)],
  ])("draws nothing for %s", async (_, value) => {
    const { react, vue } = await renderBoth(code({ value }));
    expect(react).toBe("");
    expect(vue).toBe("");
  });
});

describe.each(FRAMEWORKS)("QRCode in a page, in %s", (framework) => {
  useOverlayPage();
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const draw = {
    react: (props: { value: string }) =>
      e(KozmosReact.QRCode, { ...ROUTE, ...props }),
    vue: (props: { value: string }) => h(KozmosQRCode, { ...ROUTE, ...props }),
  };
  const drawn = () =>
    document.querySelector("svg[role=img] path")?.getAttribute("transform");

  it("finds the screen's pixels, and again when the page is zoomed", async () => {
    vi.stubGlobal("devicePixelRatio", 2);
    const each = await mountIn(framework, draw, { value: ROUTE.value });
    await nextTick();
    expect(drawn()).toBe("translate(30 30) scale(7)");
    vi.stubGlobal("devicePixelRatio", 3);
    await act(async () => void window.dispatchEvent(new Event("resize")));
    await nextTick();
    expect(drawn()).toBe("translate(53 53) scale(10)");
    const gone = vi.spyOn(window, "removeEventListener");
    await each.unmount();
    expect(gone.mock.calls.map(([event]) => event)).toContain("resize");
  });

  it("warns once for a text no code holds, and draws the next one", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const each = await mountIn(framework, draw, { value: "x".repeat(2332) });
    expect(drawn()).toBeUndefined();
    await each.set({ value: "" });
    await each.set({ value: ROUTE.value });
    expect(drawn()).toMatch(/^translate/);
    expect(warn.mock.calls).toEqual([
      [
        'QRCode draws nothing. A QR code can\'t hold this text: 2332 characters at "medium" error correction.',
      ],
    ]);
  });
});
