// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h } from "vue";
import {
  KozmosButton,
  KozmosScannerViewfinder,
  KozmosThemeProvider,
} from "../../src/index";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * ScannerViewfinder (GAP-241) drawn in both, as its stories draw it: Default
 * over the app's picture with one way on, and Detected with the tick.
 * e2e/ScannerViewfinder.spec.tsx reads where it all stands.
 */
const words = {
  title: "Scan a code",
  closeLabel: "Close the scanner",
  hint: "Point the camera at the code on the wall.",
};
const link: Drawn = {
  react: KozmosReact.Button,
  vue: KozmosButton,
  props: { variant: "link" },
  children: ["Enter a code instead"],
};
const both = async (
  props: Record<string, unknown>,
  { feed = true, action = true } = {},
) => {
  const { react, vue } = await renderBoth({
    react: KozmosReact.ThemeProvider,
    vue: KozmosThemeProvider,
    children: [
      slotted(
        KozmosReact.ScannerViewfinder,
        KozmosScannerViewfinder,
        { ...words, ...props },
        {
          ...(feed
            ? { default: [element("img", { src: "wall.png", alt: "" })] }
            : {}),
          ...(action ? { action: [link] } : {}),
        },
      ),
    ],
  });
  expect(vue).toBe(react);
  return react;
};

describe("ScannerViewfinder", () => {
  it("Default: the app's picture, words and way on", async () => {
    const drawn = await both({ frameLabel: "Hold the code inside the square" });
    expect(drawn).toMatch(
      /class="kozmos-viewfinder-feed"[^>]*>\s*<img alt src="wall\.png">/,
    );
    expect(drawn).toMatch(/<h1 [^>]*>\s*"Scan a code"/);
    expect(drawn).toMatch(/aria-label="Hold the code inside the square"/);
    expect(drawn.match(/<svg/g)).toHaveLength(1);
    expect(drawn).not.toMatch(/data-detected/);
  });

  it("Detected: a tick in the square", async () => {
    const drawn = await both({ detected: true });
    expect(drawn.match(/<svg/g)).toHaveLength(2);
    expect(drawn).toMatch(/<div data-detected /);
  });

  it("with no picture yet, no way on and a title of rank 2", async () => {
    const drawn = await both(
      { titleLevel: 2, title: "Scan it", detected: false },
      { feed: false, action: false },
    );
    expect(drawn).toMatch(/<h2 [^>]*>\s*"Scan it"/);
    expect(drawn).not.toMatch(/role="img"/);
  });

  it("takes an app's class and style", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.ScannerViewfinder,
      vue: KozmosScannerViewfinder,
      props: { ...words, className: "mine", style: { height: 600 } },
      vueProps: { ...words, class: "mine", style: "height: 600px" },
    });
    expect(react).toMatch(/class="mine"/);
    expect(vue).toBe(react);
  });
});

describe.each(FRAMEWORKS)("ScannerViewfinder's close, in %s", (framework) => {
  useOverlayPage();

  it("tells the app once a press", async () => {
    const closed = vi.fn();
    const each = await mountIn(
      framework,
      {
        react: () =>
          e(KozmosReact.ScannerViewfinder, { ...words, onClose: closed }),
        vue: () => h(KozmosScannerViewfinder, { ...words, onClose: closed }),
      },
      {},
    );
    await each.act(() =>
      document
        .querySelector<HTMLElement>("[aria-label='Close the scanner']")!
        .click(),
    );
    expect(closed).toHaveBeenCalledTimes(1);
  });
});
