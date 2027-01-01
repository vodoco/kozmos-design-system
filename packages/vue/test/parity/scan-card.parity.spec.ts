import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  KozmosQRCode,
  KozmosScanCard,
  KozmosThemeProvider,
} from "../../src/index";
import { renderBoth, type Drawn } from "./render";

/**
 * ScanCard (decision 354) drawn in both, as its stories draw it: the code
 * beside its words (Default) and over them (Vertical), then with a title
 * alone, a title that is a heading, and an app's own class and attributes.
 */
type Props = Record<string, unknown>;
const WORDS = {
  title: "Take it with you",
  description: "Scan to open the route on your phone.",
};
const code = (size?: number): Drawn => ({
  react: KozmosReact.QRCode,
  vue: KozmosQRCode,
  props: {
    value: "https://example.com/r/4x9k2",
    label: "Opens the route on your phone",
    size,
  },
});
const card = (props: Props, size?: number): Drawn => ({
  react: KozmosReact.ScanCard,
  vue: KozmosScanCard,
  props: { ...WORDS, ...props },
  children: [code(size)],
});
const drawn = (child: Drawn) =>
  renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [child],
  });

describe("ScanCard", () => {
  it.each<[string, Props, number | undefined]>([
    ["Default", {}, 96],
    ["Vertical", { orientation: "vertical" }, undefined],
    ["a title alone", { description: undefined }, 96],
    ["a title that is a heading", { titleLevel: 3 }, 96],
  ])("draws %s the same", async (_, props, size) => {
    const { react, vue } = await drawn(card(props, size));
    expect(react).toContain("Take it with you");
    expect(react.match(/role="img"/g)).toHaveLength(1);
    expect(vue).toBe(react);
  });

  it("puts an app's class, style and attributes on the card", async () => {
    const own = { "data-route": "7", id: "here" };
    const { react, vue } = await drawn({
      ...card({ ...own, className: "mine p-2", style: { width: 200 } }, 96),
      vueProps: { ...WORDS, ...own, class: "mine p-2", style: "width: 200px" },
    });
    expect(react).toMatch(/class="[^"]*\bmine p-2"/);
    expect(vue).toBe(react);
  });
});
