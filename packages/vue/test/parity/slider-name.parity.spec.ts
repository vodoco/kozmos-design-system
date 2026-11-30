// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as React from "react";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import * as KozmosReact from "@kozmos-ds/react";
import { createApp, h, nextTick, type App } from "vue";
import { KozmosSlider } from "../../src/index";

/**
 * GAP-297: a single thumb with no label, aria-label, aria-labelledby or
 * thumb label has no accessible name, and says so in development, once a
 * page, in both; a named thumb and a range say nothing. Its own file, so
 * each side's once-a-page flag starts unset.
 */
describe("a Slider's single thumb with no name, in both", () => {
  beforeAll(() => {
    globalThis.ResizeObserver ??= class {
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
  (
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true;
  const roots: Root[] = [];
  const apps: App[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) act(() => root.unmount());
    for (const app of apps.splice(0)) app.unmount();
    document.body.replaceChildren();
  });
  const host = () => document.body.appendChild(document.createElement("div"));
  const named: Record<string, unknown>[] = [
    { defaultValue: [20], label: "Volume" },
    { defaultValue: [20], "aria-label": "Volume" },
    { defaultValue: [20], "aria-labelledby": "elsewhere" },
    { defaultValue: [20], thumbLabels: ["Volume"] },
    { defaultValue: [20, 80] },
  ];
  const unnamed: Record<string, unknown>[] = [
    { defaultValue: [20] },
    { defaultValue: [40] },
  ];
  async function drawReact(all: Record<string, unknown>[]) {
    const root = createRoot(host());
    roots.push(root);
    await act(async () =>
      root.render(
        all.map((props, key) =>
          React.createElement(KozmosReact.Slider, { key, ...props }),
        ),
      ),
    );
  }
  async function drawVue(all: Record<string, unknown>[]) {
    const app = createApp({
      render: () => all.map((props) => h(KozmosSlider, props)),
    });
    apps.push(app);
    app.mount(host());
    await nextTick();
  }

  it("warns once for an unnamed thumb, and never for a named one or a range", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const unnamedWarnings = () =>
      warn.mock.calls.filter((call) =>
        String(call[0]).includes("Slider: a single thumb has no name"),
      ).length;
    const seen = { react: [] as number[], vue: [] as number[] };
    await drawReact(named);
    seen.react.push(unnamedWarnings());
    await drawReact(unnamed);
    seen.react.push(unnamedWarnings());
    warn.mockClear();
    await drawVue(named);
    seen.vue.push(unnamedWarnings());
    await drawVue(unnamed);
    seen.vue.push(unnamedWarnings());
    warn.mockRestore();
    expect(seen.react).toEqual([0, 1]);
    expect(seen.vue).toEqual(seen.react);
  });
});
