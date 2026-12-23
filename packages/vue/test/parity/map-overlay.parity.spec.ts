// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import * as React from "react";
import { act } from "react";
import * as KozmosReact from "@kozmos-ds/react";
import * as ReactIcons from "@kozmos-ds/icons";
import * as VueIcons from "@kozmos-ds/icons/vue";
import { h, ref } from "vue";
import {
  KozmosFloorSelector,
  KozmosMapControlButton,
  KozmosMapControlsGroup,
  KozmosMapOverlay,
  KozmosPOICard,
  KozmosThemeProvider,
} from "../../src/index";
import {
  body,
  e,
  mountReact,
  mountVue,
  settle,
  STEPS_TIMEOUT,
  useOverlayPage,
} from "./overlays";
import { renderBoth, type Drawn } from "./render";
import { element, slotted } from "./slotted";

/**
 * What the stories parity check cannot draw from its args, drawn in both:
 * React's Default and BottomCenter draw the overlay on a map by hand, with
 * a JSX POICard, and its MapControls draws a control, the controls group
 * and a floor list in three corners. Then every position (logical ones
 * mirrored), each width, the map adapter's insets, and an app's own
 * attributes; and, mounted, what React's tests cover (MapOverlay.test.tsx):
 * its stack marked as scrolling only while what it holds overflows, and
 * marked again when a part is added or taken away.
 */
const inTheme = (...children: Drawn[]): Drawn => ({
  react: KozmosReact.ThemeProvider,
  vue: KozmosThemeProvider,
  children,
});
const both = (...children: Drawn[]) => renderBoth(inTheme(...children));

/** React's stories' map: the renderer's slot under the overlays. */
const map = (...overlays: Drawn[]) =>
  element(
    "div",
    {
      className:
        "relative h-[480px] bg-muted overflow-hidden rounded-container border",
    },
    [
      element(
        "div",
        {
          className:
            "absolute inset-0 flex items-center justify-center text-sm text-muted-foreground",
        },
        ["Map SDK renderer slot"],
      ),
      ...overlays,
    ],
  );
const overlay = (
  props: Record<string, unknown>,
  children: (Drawn | string)[],
): Drawn => {
  const { className, ...rest } = props;
  return {
    react: KozmosReact.MapOverlay,
    vue: KozmosMapOverlay,
    props,
    vueProps: className === undefined ? rest : { ...rest, class: className },
    children,
  };
};
const gate = (): Drawn => ({
  react: KozmosReact.POICard,
  vue: KozmosPOICard,
  props: { title: "Gate A12", subtitle: "Departures" },
});
const gateCard = () =>
  slotted(
    KozmosReact.POICard,
    KozmosPOICard,
    { ...gate().props },
    {
      description: [
        "Overlay content remains interactive while the map remains pannable outside the content bounds.",
      ],
    },
  );
const noop = () => {};

useOverlayPage();

describe("KozmosMapOverlay draws what React's MapOverlay draws", () => {
  it("Default: draws what React's story draws", async () => {
    const { react, vue } = await both(
      map(overlay({ position: "top-left" }, [gateCard()])),
    );
    expect(react).toContain("Gate A12");
    expect(vue).toBe(react);
  });

  it("BottomCenter: draws what React's story draws", async () => {
    const { react, vue } = await both(
      map(overlay({ position: "bottom-center" }, [gateCard()])),
    );
    expect(vue).toBe(react);
  });

  it("MapControls: draws what React's story draws", async () => {
    const { react, vue } = await both(
      map(
        overlay({ position: "top-left" }, [
          slotted(
            KozmosReact.MapControlButton,
            KozmosMapControlButton,
            { label: "Map information", onClick: noop },
            {
              icon: [
                {
                  react: ReactIcons.InfoCircle,
                  vue: VueIcons.InfoCircle,
                  props: { className: "h-5 w-5" },
                  vueProps: { class: "h-5 w-5" },
                },
              ],
            },
          ),
        ]),
        overlay({ position: "top-right" }, [
          {
            react: KozmosReact.MapControlsGroup,
            vue: KozmosMapControlsGroup,
            props: { label: "Zoom", onZoomIn: noop, onZoomOut: noop },
          },
        ]),
        overlay({ position: "bottom-left" }, [
          {
            react: KozmosReact.MapControlsGroup,
            vue: KozmosMapControlsGroup,
            props: { onMyLocation: noop },
          },
        ]),
        overlay({ position: "bottom-right" }, [
          {
            react: KozmosReact.FloorSelector,
            vue: KozmosFloorSelector,
            props: {
              floors: [
                { id: "2", label: "Second floor", shortLabel: "2F" },
                { id: "1", label: "First floor", shortLabel: "1F" },
                { id: "g", label: "Ground floor", shortLabel: "GF" },
              ],
              selectedFloor: "1",
              onFloorSelect: noop,
            },
          },
        ]),
      ),
    );
    expect(react).toContain('aria-label="Zoom in"');
    expect(react).toContain("Map information");
    expect(vue).toBe(react);
  });

  it.each([
    "top-left",
    "top-right",
    "bottom-left",
    "bottom-right",
    "top-start",
    "top-end",
    "bottom-start",
    "bottom-end",
    "top-center",
    "bottom-center",
  ])("%s", async (position) => {
    const { react, vue } = await both(
      overlay({ position, dir: "rtl" }, ["Control"]),
    );
    expect(vue).toBe(react);
  });

  it.each(["auto", "sm", "md", "lg", "full"])("width %s", async (width) => {
    const { react, vue } = await both(overlay({ width }, ["Panel"]));
    expect(vue).toBe(react);
  });

  it("the map adapter's insets, beside an app's own style, class and attributes", async () => {
    const { react, vue } = await both(
      overlay(
        {
          position: "top-center",
          collisionInsets: { top: 12, end: 4 },
          className: "z-20",
          style: { maxHeight: "calc(100% - 2rem)" },
          "data-testid": "overlay",
          id: "chrome",
        },
        [gate()],
      ),
    );
    expect(react).toContain("--map-overlay-top");
    expect(vue).toBe(react);
  });
});

/**
 * A ResizeObserver the test drives by hand, and the stack's overflow as
 * the test says it is: jsdom lays nothing out, so every size is zero.
 */
const observers: { callback: ResizeObserverCallback; targets: Element[] }[] =
  [];
class DrivenResizeObserver {
  private entry: { callback: ResizeObserverCallback; targets: Element[] };
  constructor(callback: ResizeObserverCallback) {
    this.entry = { callback, targets: [] };
    observers.push(this.entry);
  }
  observe(target: Element) {
    this.entry.targets.push(target);
  }
  unobserve() {}
  disconnect() {
    this.entry.targets = [];
  }
}
const stack = () =>
  document.querySelector<HTMLElement>(".kozmos-map-overlay-stack")!;
function measure(scrollHeight: number, clientHeight = 120) {
  Object.defineProperty(stack(), "scrollHeight", {
    configurable: true,
    value: scrollHeight,
  });
  Object.defineProperty(stack(), "clientHeight", {
    configurable: true,
    value: clientHeight,
  });
}
async function overflow(scrollHeight: number) {
  measure(scrollHeight);
  await act(async () => {
    for (const { callback, targets } of observers)
      if (targets.includes(stack())) callback([], {} as ResizeObserver);
  });
  await settle();
}
const marked = () => stack().hasAttribute("data-scrolls");

describe("KozmosMapOverlay marks its stack as React's does", () => {
  const real = globalThis.ResizeObserver;
  afterEach(() => {
    globalThis.ResizeObserver = real;
    observers.length = 0;
  });

  it(
    "as scrolling only while what it holds overflows",
    async () => {
      const seen: boolean[][] = [];
      for (const side of ["react", "vue"] as const) {
        globalThis.ResizeObserver =
          DrivenResizeObserver as unknown as typeof ResizeObserver;
        if (side === "react")
          await mountReact(() =>
            e(
              KozmosReact.MapOverlay,
              null,
              e("button", { type: "button" }, "Zoom in"),
            ),
          );
        else
          await mountVue(() =>
            h(KozmosMapOverlay, null, () =>
              h("button", { type: "button" }, "Zoom in"),
            ),
          );
        const marks: boolean[] = [];
        for (const height of [120, 300, 120]) {
          await overflow(height);
          marks.push(marked());
        }
        seen.push(marks);
        observers.length = 0;
      }
      expect(seen[0]).toEqual([false, true, false]);
      expect(seen[1]).toEqual(seen[0]);
    },
    STEPS_TIMEOUT,
  );

  it(
    "again when a part is added or taken away, the part added watched for its size",
    async () => {
      const seen: { marks: boolean[]; watched: boolean; html: string }[] = [];
      for (const side of ["react", "vue"] as const) {
        globalThis.ResizeObserver =
          DrivenResizeObserver as unknown as typeof ResizeObserver;
        const two = ref(false);
        let setTwo: (next: boolean) => void = () => {};
        if (side === "react") {
          const Owner = () => {
            const [on, setOn] = React.useState(false);
            setTwo = setOn;
            return e(
              KozmosReact.MapOverlay,
              null,
              e("button", { type: "button" }, "Zoom in"),
              on ? e("button", { type: "button" }, "Zoom out") : null,
            );
          };
          await mountReact(() => e(Owner));
        } else {
          setTwo = (next) => (two.value = next);
          await mountVue(() =>
            h(KozmosMapOverlay, null, () => [
              h("button", { type: "button" }, "Zoom in"),
              two.value ? h("button", { type: "button" }, "Zoom out") : null,
            ]),
          );
        }
        const marks = [marked()];
        measure(300);
        await act(async () => setTwo(true));
        await settle();
        marks.push(marked());
        const added = [...document.querySelectorAll("button")].find(
          (b) => b.textContent === "Zoom out",
        );
        const watched = observers.some(({ targets }) =>
          targets.includes(added!),
        );
        const html = body();
        measure(120);
        await act(async () => setTwo(false));
        await settle();
        marks.push(marked());
        seen.push({ marks, watched, html });
        observers.length = 0;
      }
      expect(seen[0].marks).toEqual([false, true, false]);
      expect(seen[0].watched).toBe(true);
      expect(seen[1]).toEqual(seen[0]);
    },
    STEPS_TIMEOUT,
  );
});
