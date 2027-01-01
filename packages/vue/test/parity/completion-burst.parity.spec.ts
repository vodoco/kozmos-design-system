// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import { ShieldTick } from "@kozmos-ds/icons";
import { ShieldTick as ShieldTickVue } from "@kozmos-ds/icons/vue";
import { h } from "vue";
import { KozmosCompletionBurst, KozmosThemeProvider } from "../../src/index";
import { FRAMEWORKS, mountIn } from "./in-each";
import { e, useOverlayPage } from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { slotted } from "./slotted";

/**
 * CompletionBurst (GAP-244) drawn in both, as its stories draw it: Default
 * with its own tick, OwnIcon with the app's, and PlayedAgain, whose key
 * changes. e2e/CompletionBurst.spec.tsx reads what it draws and when it moves.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});

describe("CompletionBurst", () => {
  it("Default and PlayedAgain: the tick and its sparks", async () => {
    const { react, vue } = await renderBoth(
      inTheme({
        react: KozmosReact.CompletionBurst,
        vue: KozmosCompletionBurst,
      }),
    );
    expect(react.match(/<path/g)).toHaveLength(5);
    expect(react).toMatch(/kozmos-completion-burst-disc/);
    expect(vue).toBe(react);
  });

  it("OwnIcon: the app's icon in place of the tick", async () => {
    const { react, vue } = await renderBoth(
      inTheme(
        slotted(
          KozmosReact.CompletionBurst,
          KozmosCompletionBurst,
          {},
          { icon: [{ react: ShieldTick, vue: ShieldTickVue }] },
        ),
      ),
    );
    expect(react.match(/<svg/g)).toHaveLength(2);
    expect(vue).toBe(react);
  });

  it("takes an app's class, style and attributes", async () => {
    const { react, vue } = await renderBoth({
      react: KozmosReact.CompletionBurst,
      vue: KozmosCompletionBurst,
      props: { className: "mine", style: { marginTop: 12 }, id: "done" },
      vueProps: { class: "mine", style: "margin-top: 12px", id: "done" },
    });
    expect(react).toMatch(/class="mine"/);
    expect(vue).toBe(react);
  });
});

describe.each(FRAMEWORKS)("CompletionBurst's key, in %s", (framework) => {
  useOverlayPage();

  it("draws the sparks anew when it changes, and only then", async () => {
    const each = await mountIn<{ played: number; id: string }>(
      framework,
      {
        react: ({ played, id }) =>
          e(KozmosReact.CompletionBurst, { key: played, id }),
        vue: ({ played, id }) => h(KozmosCompletionBurst, { key: played, id }),
      },
      { played: 1, id: "a" },
    );
    const sparks = () => document.querySelector("svg")!;
    const first = sparks();
    await each.set({ id: "b" });
    expect(sparks()).toBe(first);
    await each.set({ played: 2 });
    expect(sparks()).not.toBe(first);
  });
});
