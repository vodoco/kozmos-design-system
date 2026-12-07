// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  KozmosLocationPin,
  KozmosMapView,
  KozmosThemeProvider,
} from "../../src/index";
import { renderBoth, type Drawn } from "./render";
import { element } from "./slotted";

/**
 * What the stories parity check cannot draw from React's args, drawn in
 * both: React's Default draws three pins on the map by hand. Then the edges
 * React's tests cover (MapView.test.tsx): the labelled host and its
 * content, a filling map that draws no frame and names no second region, a
 * caller's role winning, and the host's own stacking context, framed or
 * filling (site GAP-40), all under the SDK's touch density (decision 89).
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const map = (props: Record<string, unknown>, children: Drawn[] = []) => {
  const { className, ...rest } = props;
  return {
    react: KozmosReact.MapView,
    vue: KozmosMapView,
    props,
    vueProps: className === undefined ? rest : { ...rest, class: className },
    children,
  } satisfies Drawn;
};
const pin = (props: Record<string, unknown>): Drawn => ({
  react: KozmosReact.LocationPin,
  vue: KozmosLocationPin,
  props,
});
const at = (top: string, left: string, child: Drawn) =>
  element("div", { style: { position: "absolute", top, left } }, [child]);

describe("KozmosMapView draws what React's MapView draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await renderBoth(
      inTheme(
        map({ className: "h-96" }, [
          at(
            "50%",
            "50%",
            pin({
              label: "Result 1, Harbour Coffee Co.",
              number: 1,
              selected: true,
            }),
          ),
          at("30%", "40%", pin({ label: "Result 2, Tessel Shoes", number: 2 })),
          at(
            "60%",
            "70%",
            pin({ label: "Result 3, Baskin-Robbins", number: 3 }),
          ),
        ]),
      ),
    );
    expect(react).toContain('role="region"');
    expect(react).toContain("Result 3, Baskin-Robbins");
    expect(vue).toBe(react);
  });

  it("an accessible map host, touch density, and its renderer's content", async () => {
    const { react, vue } = await renderBoth(
      inTheme(
        map({ mapLabel: "Venue map" }, [
          element("canvas", { "data-renderer": "" }),
        ]),
      ),
    );
    expect(react).toContain('aria-label="Venue map"');
    expect(react).toContain('data-kozmos-density="touch"');
    expect(react).toContain("min-h-[400px]");
    expect(vue).toBe(react);
  });

  it.each(["framed", "fill"])(
    "%s: its own stacking context, and a frame only when framed",
    async (variant) => {
      const { react, vue } = await renderBoth(inTheme(map({ variant })));
      expect(react).toContain("isolate");
      expect(react).toContain(
        variant === "fill" ? 'role="group"' : 'role="region"',
      );
      expect(vue).toBe(react);
    },
  );

  it("a caller's role and class win, filling or framed", async () => {
    for (const variant of ["framed", "fill"]) {
      const { react, vue } = await renderBoth(
        inTheme(
          map({
            variant,
            role: "application",
            className: "rounded-none",
            "data-map": "",
          }),
        ),
      );
      expect(react).toContain('role="application"');
      expect(vue).toBe(react);
    }
  });
});
