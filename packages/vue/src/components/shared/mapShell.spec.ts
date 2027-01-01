// @vitest-environment jsdom
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import {
  createApp,
  defineComponent,
  h,
  nextTick,
  ref,
  type App,
  type Component,
} from "vue";
import { KozmosCombobox, KozmosMultiSelect } from "../../index";
import {
  injectMapInfoTrigger,
  injectMapPopupRegion,
  injectMapShellAttributionCompact,
  injectMapShellPanel,
  injectMapShellPanelFill,
  injectMapShellPresentation,
  injectMapShellScreen,
  provideMapInfoTrigger,
  provideMapPopupRegion,
  provideMapShellAttributionCompact,
  provideMapShellPanel,
  provideMapShellPanelFill,
  provideMapShellPresentation,
  provideMapShellScreen,
  type MapPopupRegion,
  type MapShellPanelFill,
  type MapShellPresentation,
} from "./mapShell";

/**
 * The map shell's keys (`mapShell.ts`): outside every shell each reads
 * React's context default, and inside one it follows what the shell
 * provides, as a React consumer re-renders with its context. A native list
 * that reads the shell's presentation (Combobox, MultiSelect) meets the key a
 * shell provides.
 */
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as unknown as typeof ResizeObserver;
});

let app: App | null = null;
afterEach(() => {
  app?.unmount();
  app = null;
  document.body.replaceChildren();
});

/** Mounts `child` under a shell that runs `provideAll` in its setup. */
function mount(provideAll: () => void, child: Component) {
  const host = document.createElement("div");
  document.body.append(host);
  const Shell = defineComponent({
    setup() {
      provideAll();
      return () => h(child);
    },
  });
  app = createApp(Shell);
  app.mount(host);
  return host;
}

const read = () => {
  const seen: Record<string, unknown> = {};
  const Reader = defineComponent({
    setup() {
      const presentation = injectMapShellPresentation();
      const screen = injectMapShellScreen();
      const region = injectMapPopupRegion();
      const compact = injectMapShellAttributionCompact();
      const panel = injectMapShellPanel();
      const fill = injectMapShellPanelFill();
      return () => {
        Object.assign(seen, {
          presentation: presentation.value,
          screen: screen.value,
          region: region.value,
          compact: compact.value,
          panel: panel.value,
          fill: fill.value,
        });
        return h("span");
      };
    },
  });
  return { seen, Reader };
};

describe("the map shell's keys", () => {
  it("hand the map information's button over as it is, and as it changes", async () => {
    const seen: unknown[] = [];
    const Reader = defineComponent({
      setup() {
        const button = injectMapInfoTrigger();
        return () => {
          seen.push(button.value);
          return h("span");
        };
      },
    });
    mount(() => {}, Reader);
    // React: MapInfoTriggerContext null.
    expect(seen).toEqual([null]);
    app!.unmount();

    const draw = vi.fn(() => []);
    const button = ref<(() => never[]) | null>(draw);
    mount(() => provideMapInfoTrigger(button), Reader);
    button.value = null;
    await nextTick();
    expect(seen.slice(1)).toEqual([draw, null]);
    // It is handed over, never called as a getter.
    expect(draw).not.toHaveBeenCalled();
  });

  it("read React's defaults outside every shell", () => {
    const { seen, Reader } = read();
    mount(() => {}, Reader);
    // React: MapShellPresentationContext null, MapShellScreenContext null,
    // MapPopupRegionContext null,
    // MapShellAttributionCompactContext false, MapShellPanelContext false,
    // MapShellPanelFillContext null.
    expect(seen).toEqual({
      presentation: null,
      screen: null,
      region: null,
      compact: false,
      panel: false,
      fill: null,
    });
  });

  it("follow what the shell provides, by value, ref or getter", async () => {
    const presentation = ref<MapShellPresentation | null>("side");
    const compact = ref(false);
    const boundary = document.createElement("div");
    const region: MapPopupRegion = {
      boundary,
      available: true,
      focusFallback: () => {},
    };
    const claim: MapShellPanelFill = vi.fn(() => () => {});
    const { seen, Reader } = read();
    mount(() => {
      provideMapShellPresentation(presentation);
      provideMapShellScreen(() =>
        presentation.value === "bottom" ? "tablet" : "phone",
      );
      provideMapPopupRegion(region);
      provideMapShellAttributionCompact(() => compact.value);
      provideMapShellPanel(true);
      provideMapShellPanelFill(claim);
    }, Reader);
    expect(seen).toEqual({
      presentation: "side",
      screen: "phone",
      region,
      compact: false,
      panel: true,
      fill: claim,
    });
    // The claim is handed over, never called as a getter.
    expect(claim).not.toHaveBeenCalled();

    presentation.value = "bottom";
    compact.value = true;
    await nextTick();
    expect(seen.presentation).toBe("bottom");
    expect(seen.screen).toBe("tablet");
    expect(seen.compact).toBe(true);
  });

  it("hands a panel-fill ref through as it changes", async () => {
    const first: MapShellPanelFill = () => () => {};
    const second: MapShellPanelFill = () => () => {};
    const fill = ref<MapShellPanelFill | null>(first);
    const { seen, Reader } = read();
    mount(() => provideMapShellPanelFill(fill), Reader);
    expect(seen.fill).toBe(first);
    fill.value = second;
    await nextTick();
    expect(seen.fill).toBe(second);
    fill.value = null;
    await nextTick();
    expect(seen.fill).toBeNull();
  });

  it.each([
    ["KozmosCombobox", KozmosCombobox, "Content type"],
    ["KozmosMultiSelect", KozmosMultiSelect, "Content types"],
  ] as const)(
    "%s's list draws the scrollbar of the presentation the shell provides",
    async (_, part, label) => {
      const presentation = ref<MapShellPresentation | null>("bottom");
      mount(
        () => provideMapShellPresentation(presentation),
        defineComponent({
          setup: () => () =>
            h(part, {
              label,
              options: [{ value: "desk", label: "Desk" }],
            }),
        }),
      );
      await nextTick();
      document.querySelector<HTMLInputElement>('[role="combobox"]')!.focus();
      let list: Element | null = null;
      for (let attempt = 0; attempt < 100 && !list; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 10));
        list = document.querySelector("[data-kozmos-scrollbar]");
      }
      // A sheet on a phone hides the list's scrollbar; beside the map it is
      // the thin one (scrollbarFor, decision 75).
      expect(list!.getAttribute("data-kozmos-scrollbar")).toBe("hidden");
      presentation.value = "side";
      await nextTick();
      expect(list!.getAttribute("data-kozmos-scrollbar")).toBe("thin");
    },
  );
});
