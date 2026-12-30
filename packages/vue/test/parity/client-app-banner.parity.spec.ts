// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { h, type VNode } from "vue";
import { KozmosAdaptiveMapShell, KozmosClientAppBanner } from "../../src/index";
import { e, focused, serverBoth, useOverlayPage } from "./overlays";
import { buttonNamed, run, shared } from "./poi-results";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both: the four stories (React's meta gives `fn()` callbacks its reader
 * cannot read, and a data URL it builds), then each state React's tests
 * draw (ClientAppBanner.test.tsx): the optional fields left out, a
 * product's own name for the region, an icon with words of its own, and no
 * dismiss button without a listener. Then, mounted, what each button asks
 * for with its analytics, a listener that comes and goes, no focus moved,
 * and the initial again when a loaded icon is taken away.
 */
type Props = Record<string, unknown>;

const APP_ICON = "data:image/svg+xml,%3Csvg%2F%3E";
const express: Props = {
  promotionText: "Get the app",
  appName: "Northfield Airport",
  description:
    "Live gate changes, step-free routes and your boarding pass, on your phone.",
  appIconSrc: APP_ICON,
  actionLabel: "Open",
};
const noop = () => {};
const listened: Props = { ...express, onAction: noop, onDismiss: noop };

const reactBanner = (props: Props) =>
  e(
    KozmosReact.ClientAppBanner,
    props as unknown as KozmosReact.ClientAppBannerProps,
  );
const vueBanner = (props: Props): VNode =>
  h(KozmosClientAppBanner, props as never);
const both = (props: Props) =>
  serverBoth(reactBanner(props), () => vueBanner(props));

describe("KozmosClientAppBanner draws what React's ClientAppBanner draws", () => {
  const drawings: Record<string, Props> = {
    "Default: draws what React's story draws": listened,
    "NoIcon: draws what React's story draws": {
      ...listened,
      appIconSrc: undefined,
    },
    "Narrow: draws what React's story draws": {
      ...listened,
      style: { inlineSize: "320px" },
    },
    "leaves out the promotion, the description and the icon a product does not give":
      { appName: "northfield Airport", actionLabel: "Open", onAction: noop },
    "takes a product's own name for the region": {
      ...listened,
      "aria-label": "Our app",
    },
    "takes the id of a name the product draws": {
      ...listened,
      "aria-labelledby": "our-app",
    },
    "names its icon when the product says what it says": {
      ...listened,
      appIconAlt: "Northfield logo",
    },
    "takes the product's words for dismiss, and its attributes": {
      ...listened,
      dismissLabel: "Schließen",
      id: "app",
      "data-app": "express",
    },
    "offers no dismiss button without a listener": {
      ...express,
      onAction: noop,
    },
  };
  for (const [name, props] of Object.entries(drawings))
    it(name, async () => {
      const { react, vue } = await both(props);
      expect(react).toContain("kozmos-client-app-banner");
      expect(react.includes("kozmos-client-app-banner-dismiss")).toBe(
        "onDismiss" in props,
      );
      expect(vue).toBe(react);
    });

  it("keeps a class of the product's beside its own", async () => {
    const { react, vue } = await serverBoth(
      reactBanner({ ...listened, className: "mt-4" }),
      () => vueBanner({ ...listened, class: "mt-4" }),
    );
    expect(react).toContain("mt-4");
    expect(vue).toBe(react);
  });

  it("InShellTopBar: draws what React's story draws", async () => {
    const style = { width: "390px", height: "640px", maxWidth: "100%" };
    const { react, vue } = await serverBoth(
      e(KozmosReact.AdaptiveMapShell, {
        style,
        map: e("div", null, "Map SDK renderer slot"),
        topBar: reactBanner(listened),
      }),
      () =>
        h(KozmosAdaptiveMapShell, { style }, {
          map: () => h("div", "Map SDK renderer slot"),
          topBar: () => vueBanner(listened),
        } as never),
    );
    expect(react).toContain("kozmos-client-app-banner");
    expect(vue).toBe(react);
  });
});

describe("KozmosClientAppBanner does what React's does", () => {
  useOverlayPage();
  afterEach(() => vi.unstubAllGlobals());

  it("action fires as React's onAction, and dismiss as its onDismiss: once each, the banner left there and focus not moved", async () => {
    const focus: string[] = [];
    const { react, vue } = await run(
      {
        react: (on) => () =>
          reactBanner({
            ...express,
            onAction: () => on("action")(),
            onDismiss: () => on("dismiss")(),
          }),
        vue: (on) => () =>
          h(KozmosClientAppBanner, {
            ...(express as { appName: string; actionLabel: string }),
            onAction: on("action"),
            onDismiss: on("dismiss"),
          }),
      },
      [
        () => void focus.push(focused()),
        () => buttonNamed("Open").click(),
        () => buttonNamed("Dismiss").click(),
      ],
    );
    expect(focus).toEqual(["the page", "the page"]);
    expect(react.calls).toEqual([["action"], ["dismiss"]]);
    expect(react.pages.at(-1)).toContain("kozmos-client-app-banner");
    expect(vue).toEqual(react);
  });

  it("draws the dismiss button while something listens for it", async () => {
    const app = shared({ canDismiss: false });
    const { react, vue } = await run(
      {
        react: (on) => () => {
          const { canDismiss } = app.useReact();
          return reactBanner({
            ...express,
            onAction: noop,
            onDismiss: canDismiss ? on("dismiss") : undefined,
          });
        },
        // Vue's way to listen now and not before: the listener is there or it
        // is not (poi-result-card.parity.spec.ts says why).
        vue: (on) => () =>
          vueBanner({
            ...express,
            onAction: noop,
            ...(app.vue().canDismiss ? { onDismiss: on("dismiss") } : {}),
          }),
      },
      [
        () => app.set({ canDismiss: true }),
        () => app.set({ canDismiss: false }),
      ],
      app.reset,
    );
    expect(
      react.pages.map((page) => page.includes('aria-label="Dismiss"')),
    ).toEqual([false, true, false]);
    expect(vue.pages).toEqual(react.pages);
  });

  it("draws the app's initial again when its loaded icon is taken away", async () => {
    // jsdom loads no images: this one loads as soon as it is asked to.
    class LoadingImage extends EventTarget {
      complete = false;
      naturalWidth = 0;
      referrerPolicy = "";
      crossOrigin: string | null = null;
      onload: (() => void) | null = null;
      #src = "";
      get src() {
        return this.#src;
      }
      set src(value: string) {
        this.#src = value;
        queueMicrotask(() => {
          this.complete = true;
          this.naturalWidth = 96;
          this.dispatchEvent(new Event("load"));
          this.onload?.();
        });
      }
    }
    vi.stubGlobal("Image", LoadingImage);
    const app = shared<{ icon: string | undefined }>({ icon: APP_ICON });
    const { react, vue } = await run(
      {
        react: () => () =>
          reactBanner({
            ...express,
            appIconSrc: app.useReact().icon,
            onAction: noop,
          }),
        vue: () => () =>
          vueBanner({ ...express, appIconSrc: app.vue().icon, onAction: noop }),
      },
      [() => app.set({ icon: undefined })],
      app.reset,
    );
    expect(react.pages.map((page) => page.includes("<img"))).toEqual([
      true,
      false,
    ]);
    expect(react.pages[1]).toContain('"N"');
    expect(vue.pages).toEqual(react.pages);
  });
});
