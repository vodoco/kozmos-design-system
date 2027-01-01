// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import * as KozmosReact from "@kozmos-ds/react";
import {
  KozmosAdaptiveMapShell,
  KozmosDesignConfigProvider,
  KozmosMapHeaderScrim,
  KozmosMapView,
} from "../../src/index";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * MapHeaderScrim (GAP-243) drawn in both where its stories put it: Default
 * between a map and its header's words, InTheMapShell after the map in the
 * shell's `map`, and ReducedTransparency under a design config that asks for
 * less transparency. story-renders.parity.spec.ts holds the stories
 * themselves to each other.
 */
const scrim = (props: Record<string, unknown> = {}): Drawn => ({
  react: KozmosReact.MapHeaderScrim,
  vue: KozmosMapHeaderScrim,
  props,
});
const header = element("h2", {}, ["Installation"]);
const both = async (tree: Drawn) => {
  const { react, vue } = await renderBoth(tree);
  expect(react.match(/kozmos-map-header-scrim/g)).toHaveLength(1);
  expect(vue).toBe(react);
  return react;
};

describe("MapHeaderScrim", () => {
  it("Default: an empty layer, hidden from readers", async () => {
    expect(await both(element("div", {}, [scrim(), header]))).toMatch(
      /<div aria-hidden="true" class="kozmos-map-header-scrim" data-kozmos-density="touch" style="height: ?180px;?">/,
    );
  });

  it("InTheMapShell: over the map, in the shell's own slot", async () => {
    await both(
      slotted(
        KozmosReact.AdaptiveMapShell,
        KozmosAdaptiveMapShell,
        {},
        {
          map: [
            {
              react: KozmosReact.MapView,
              vue: KozmosMapView,
              props: { variant: "fill", mapLabel: "Level 1" },
            },
            scrim(),
          ],
          topBar: [header],
        },
      ),
    );
  });

  it("ReducedTransparency: the same layer, whose fill the config turns on", async () => {
    const config = {
      accessibility: { reduceMotion: false, reduceTransparency: true },
    };
    const drawn = await both({
      react: KozmosReact.DesignConfigProvider,
      vue: KozmosDesignConfigProvider,
      props: { config },
      children: [scrim()],
    });
    expect(drawn).toMatch(/--kozmos-surface-glass-opacity: ?1/);
  });

  it("takes a height, and an app's class, style and attributes", async () => {
    const own = { height: 220, id: "top" };
    const { react, vue } = await renderBoth({
      ...scrim({ ...own, className: "mine", style: { top: 12 } }),
      vueProps: { ...own, class: "mine", style: "top: 12px" },
    });
    expect(react).toMatch(/kozmos-map-header-scrim mine/);
    expect(vue).toBe(react);
  });
});
