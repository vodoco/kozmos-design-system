// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import * as KozmosReactDashboard from "@kozmos-ds/react/dashboard";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import {
  KozmosButton,
  KozmosCard,
  KozmosCardContent,
  KozmosCardHeader,
  KozmosCardTitle,
  KozmosDesignConfigProvider,
  KozmosStack,
  KozmosText,
} from "../../src/index";
import { KozmosBrandLoader } from "../../src/dashboard/index";
import { all, inBoth, one, type Pair } from "./dashboard";
import {
  e,
  mountReact,
  mountVue,
  press,
  serverBoth,
  useOverlayPage,
} from "./overlays";

/**
 * BrandLoader's stories React draws by hand, drawn in both, and React's own
 * tests (BrandLoader.test.tsx), run on both: its status region mounted
 * empty and filled after, said once; still under reduced motion, and moving
 * again as the setting changes; and as an overlay, the theme's scrim over
 * the window, which keeps the pointer, with the page inert and busy under
 * it until it goes, focus back where it was.
 */
const PAIR: Pair = {
  react: KozmosReactDashboard.BrandLoader,
  vue: KozmosBrandLoader,
};
const LABEL = "Loading Pointr Cloud";
const scrim = () =>
  document.querySelector<HTMLElement>(".kozmos-brand-loader-overlay");
const words = () =>
  document.querySelector(".kozmos-brand-loader-label")!.firstChild;

/** matchMedia as a reader who asks for reduced motion, or not, would have it. */
function emulateReducedMotion(reduce: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: reduce,
    media: "(prefers-reduced-motion: reduce)",
    addEventListener: (_: string, listener: () => void) =>
      listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) =>
      listeners.delete(listener),
  };
  vi.stubGlobal(
    "matchMedia",
    vi.fn((media: string) =>
      media === query.media ? query : { ...query, matches: false },
    ),
  );
  return {
    listeners,
    set(next: boolean) {
      query.matches = next;
      listeners.forEach((listener) => listener());
    },
  };
}
afterEach(() => void vi.unstubAllGlobals());

describe("KozmosBrandLoader draws what React's BrandLoader draws", () => {
  useOverlayPage();

  it("Still: at rest under the design config's reduced motion", async () => {
    const react = () =>
      e(
        KozmosReact.DesignConfigProvider,
        { persistKey: null, config: { motion: "reduced" } },
        e(KozmosReactDashboard.BrandLoader, { label: LABEL }),
      );
    const vue = () =>
      h(
        KozmosDesignConfigProvider,
        { persistKey: null, config: { motion: "reduced" } },
        () => h(KozmosBrandLoader, { label: LABEL }),
      );
    const server = await serverBoth(react(), vue);
    expect(server.react).toContain("kozmos-brand-loader-pin");
    expect(server.vue).toBe(server.react);
    const drawn = await mountReact(react);
    expect(drawn).toContain(`"${LABEL}"`);
    expect(await mountVue(vue)).toBe(drawn);
  });

  it("Overlay: over a page of the app's, in the theme's portal", async () => {
    const react = () =>
      e(
        KozmosReact.Stack,
        { gap: 4 },
        e(
          KozmosReact.Card,
          null,
          e(
            KozmosReact.CardHeader,
            null,
            e(KozmosReact.CardTitle, null, "Sites"),
          ),
          e(
            KozmosReact.CardContent,
            null,
            e(
              KozmosReact.Stack,
              { gap: 3 },
              e(KozmosReact.Text, null, "Istanbul Airport, Terminal 1"),
              e(KozmosReact.Button, null, "Open"),
            ),
          ),
        ),
        e(KozmosReactDashboard.BrandLoader, { label: LABEL, overlay: true }),
      );
    const vue = () =>
      h(KozmosStack, { gap: 4 }, () => [
        h(KozmosCard, null, () => [
          h(KozmosCardHeader, null, () =>
            h(KozmosCardTitle, null, () => "Sites"),
          ),
          h(KozmosCardContent, null, () =>
            h(KozmosStack, { gap: 3 }, () => [
              h(KozmosText, null, () => "Istanbul Airport, Terminal 1"),
              h(KozmosButton, null, () => "Open"),
            ]),
          ),
        ]),
        h(KozmosBrandLoader, { label: LABEL, overlay: true }),
      ]);
    const drawn = await mountReact(react);
    expect(drawn).toContain("kozmos-brand-loader-overlay");
    expect(drawn).toMatch(/aria-busy="true"/);
    expect(await mountVue(vue)).toBe(drawn);
  });

  it("says its label once, in a status mounted before the words", async () => {
    // The first markup holds the status with no words, so their arrival is
    // a change a screen reader announces.
    const html = await renderToString(
      createSSRApp({ render: () => h(KozmosBrandLoader, { label: LABEL }) }),
    );
    expect(html).toMatch(/role="status"/);
    expect(html).not.toContain(LABEL);
    await inBoth(PAIR, async (page) => {
      await page.mount({ label: LABEL });
      const status = one("status");
      expect(status.getAttribute("aria-live")).toBe("polite");
      expect(status.textContent).toBe(LABEL);
      const said = words();
      // Drawn again while it loads, it says nothing again.
      await page.set({ label: LABEL, "data-again": "" });
      expect(words()).toBe(said);
      // Another wait is said as it changes.
      await page.set({ label: "Loading the map" });
      expect(one("status").textContent).toBe("Loading the map");
      // What moves is hidden from assistive technology.
      const moving = status.querySelectorAll(
        ".kozmos-brand-loader-ring, .kozmos-brand-loader-pin",
      );
      expect(moving).toHaveLength(3);
      for (const part of moving)
        expect(part.getAttribute("aria-hidden")).toBe("true");
    });
  });

  it("says Loading when it is given no label", () =>
    inBoth(PAIR, async (page) => {
      await page.mount();
      expect(one("status").textContent).toBe("Loading");
    }));

  it("draws two rings and the pin, in motion by default", () =>
    inBoth(PAIR, async (page) => {
      emulateReducedMotion(false);
      await page.mount();
      const status = one("status");
      expect(status.classList.contains("kozmos-brand-loader")).toBe(true);
      expect(status.querySelectorAll(".kozmos-brand-loader-ring")).toHaveLength(
        2,
      );
      expect(
        status.querySelector("svg.kozmos-brand-loader-pin"),
      ).not.toBeNull();
      expect(status.hasAttribute("data-motion")).toBe(false);
    }));

  it("stands still under reduced motion, and follows the setting as it changes", () =>
    inBoth(PAIR, async (page) => {
      const media = emulateReducedMotion(true);
      await page.mount();
      const motion = () => one("status").getAttribute("data-motion");
      expect(motion()).toBe("reduced");
      await page.step(() => media.set(false));
      expect(motion()).toBeNull();
      await page.step(() => media.set(true));
      expect(motion()).toBe("reduced");
      // Gone, it listens no more.
      page.unmount();
      expect(media.listeners.size).toBe(0);
    }));

  it("draws in place unless it is an overlay", () =>
    inBoth(PAIR, async (page) => {
      await page.mount({ className: "mine" });
      expect(one("status").className).toBe("kozmos-brand-loader mine");
      expect(scrim()).toBeNull();
    }));

  describe("as an overlay", () => {
    it("mounts its status empty under a theme provider, the words after it", () =>
      inBoth(PAIR, async (page) => {
        // The theme's portal draws the overlay a render late: the region
        // must still appear empty, and its words arrive as a change to it.
        const seen: { kind: "region" | "words"; text: string }[] = [];
        const observer = new MutationObserver((records) => {
          for (const record of records) {
            const label =
              record.target instanceof Element
                ? record.target
                : record.target.parentElement;
            for (const node of [...record.addedNodes]) {
              if (
                node instanceof Element &&
                (node.matches('[role="status"]') ||
                  node.querySelector('[role="status"]'))
              )
                seen.push({ kind: "region", text: "" });
              if (label?.matches(".kozmos-brand-loader-label"))
                seen.push({ kind: "words", text: node.textContent ?? "" });
            }
          }
        });
        observer.observe(document.body, { childList: true, subtree: true });
        await page.mount({ label: LABEL, overlay: true });
        observer.disconnect();
        expect(scrim()!.querySelector("[role='status']")!.textContent).toBe(
          LABEL,
        );
        // Mounted already filled, the region's insertion would carry the
        // words, and no such change would happen.
        const kinds = seen.map((entry) => entry.kind);
        expect(kinds[0]).toBe("region");
        expect(seen.filter((entry) => entry.kind === "words")).toEqual([
          { kind: "words", text: LABEL },
        ]);
        expect(kinds.lastIndexOf("region")).toBeLessThan(
          kinds.indexOf("words"),
        );
      }));

    it("covers the window with the theme's scrim, the loader in it", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ overlay: true }, undefined, {
          tag: "section",
          props: { id: "here" },
        });
        // In the theme's portal, not where it was rendered.
        expect(document.getElementById("here")!.children).toHaveLength(0);
        const classes = [...scrim()!.classList];
        expect(classes).toEqual(
          expect.arrayContaining([
            "kozmos-backdrop-layer",
            "kozmos-backdrop-solid",
          ]),
        );
        expect(classes).not.toContain("kozmos-backdrop-inline");
        expect(scrim()!.querySelector('[role="status"]')).not.toBeNull();
      }));

    it("keeps the pointer: a click on it reaches nothing it was rendered in", () =>
      inBoth(PAIR, async (page) => {
        const heard = vi.fn();
        await page.mount({ overlay: true }, undefined, {
          tag: "div",
          props: { onClick: heard, onPointerdown: heard, onPointerDown: heard },
        });
        // Nor anything outside the app that listens over the whole page.
        for (const type of ["pointerdown", "mousedown", "click"])
          document.addEventListener(type, heard);
        await page.step(() => press(scrim()!));
        await page.step(() => press(one("status")));
        for (const type of ["pointerdown", "mousedown", "click"])
          document.removeEventListener(type, heard);
        expect(heard).not.toHaveBeenCalled();
      }));

    it("makes the page inert and busy while it shows, and gives focus back when it goes", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ overlay: false });
        const app = document.createElement("div");
        const save = document.createElement("button");
        save.type = "button";
        save.textContent = "Save";
        app.append(save);
        document.body.prepend(app);
        save.focus();
        await page.set({ overlay: true });
        expect(app.hasAttribute("inert")).toBe(true);
        expect(app.getAttribute("aria-busy")).toBe("true");
        expect(scrim()!.closest("[inert]")).toBeNull();
        // Focus is not moved to the loader. A browser drops it from the
        // inert page; when the loader goes, it is where it was.
        expect(scrim()!.contains(document.activeElement)).toBe(false);
        save.blur();
        await page.set({ overlay: false });
        expect(scrim()).toBeNull();
        expect(app.hasAttribute("inert")).toBe(false);
        expect(app.hasAttribute("aria-busy")).toBe(false);
        expect(document.activeElement).toBe(save);
      }));

    it("leaves what was inert or busy before it as it was", () =>
      inBoth(PAIR, async (page) => {
        await page.mount({ overlay: false });
        const before = document.createElement("div");
        before.setAttribute("inert", "");
        const busy = document.createElement("div");
        busy.setAttribute("aria-busy", "false");
        document.body.prepend(before, busy);
        await page.set({ overlay: true });
        expect(busy.getAttribute("aria-busy")).toBe("true");
        expect(busy.hasAttribute("inert")).toBe(true);
        await page.set({ overlay: false });
        expect(before.hasAttribute("inert")).toBe(true);
        expect(busy.getAttribute("aria-busy")).toBe("false");
        expect(busy.hasAttribute("inert")).toBe(false);
        expect(all("status")).toHaveLength(1);
      }));
  });
});
