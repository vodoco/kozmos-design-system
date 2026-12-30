import { render } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AdaptiveMapShell } from "./AdaptiveMapShell";

// GAP-265: before its first measure the shell laid its panel out at width
// 0, and WebKit can keep a grid's auto row at the height that layout gave
// it once the panel widens (RouteSummary's actions row did, by 134 px,
// #543). The first layout, the one the markup is drawn with before any
// measure, puts the panel at the host's width, transparent, never at 0.
describe("AdaptiveMapShell's first layout (GAP-265)", () => {
  for (const presentation of ["bottom", "side"] as const)
    it(`lays the ${presentation} panel out at the host's width before it measures`, () => {
      const markup = renderToStaticMarkup(
        <AdaptiveMapShell
          map={<div />}
          panel={<div>Place details</div>}
          panelPresentation={presentation}
        />,
      );
      const aside = markup.match(/<aside[^>]*>/)?.[0] ?? "";
      expect(aside, "no panel").not.toBe("");
      expect(aside).not.toMatch(/width:0(px)?[;"]/);
      expect(aside).toMatch(/width:100%/);
      // Transparent, not hidden: a field in it can take focus as it mounts.
      expect(aside).toMatch(/opacity:0/);
      expect(aside).not.toMatch(/visibility:hidden/);
    });
});

// The shell reads what the sheet holds in its first layout, then draws the
// grip in place of its top padding. An observer reads that again, drawn a
// task later and often after a frame, so a fitted sheet mounted too tall and
// settled. Both observers are silent here: the height is the shell's own, as
// the browser first paints it. `pnpm test:map-controls` holds it in browsers.
describe("AdaptiveMapShell's first height, fitted to its content", () => {
  /** The content's own height, in the frame the shell draws it in. */
  let own: (grip: boolean) => number;
  beforeEach(() => {
    class Silent {
      observe() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    }
    vi.stubGlobal("ResizeObserver", Silent);
    vi.stubGlobal("MutationObserver", Silent);
    const layOut = (
      property: "clientWidth" | "clientHeight" | "offsetHeight",
      size: (node: HTMLElement) => number,
    ) =>
      vi
        .spyOn(HTMLElement.prototype, property, "get")
        .mockImplementation(function (this: HTMLElement) {
          return size(this);
        });
    layOut("clientWidth", () => 390);
    layOut("clientHeight", () => 800);
    layOut("offsetHeight", (node) =>
      node.matches(".kozmos-map-sheet-handle") ? 16 : 0,
    );
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        if (!this.matches("[data-kozmos-scroller]")) return 0;
        return (
          (this.classList.contains("pt-4") ? 16 : 0) +
          own(Boolean(document.querySelector(".kozmos-map-sheet-handle"))) +
          parseFloat(this.style.paddingBottom)
        );
      },
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  const mount = (detents: ("collapsed" | "content" | "large")[]) => {
    render(
      <AdaptiveMapShell
        map={<div />}
        panel={<div>Places</div>}
        panelPresentation="bottom"
        panelDetents={detents}
        panelDetent="content"
      />,
    );
    return {
      height: document.querySelector("aside")!.style.height,
      grip: document.querySelector(".kozmos-map-sheet-handle") !== null,
    };
  };

  it("counts the grip in place of the padding it replaces", () => {
    own = () => 320;
    // The grip's 16, the content, and 16 below it.
    expect(mount(["content", "large"])).toEqual({
      height: "352px",
      grip: true,
    });
  });

  it("keeps its grip over a content just taller than collapsed", () => {
    own = () => 135;
    expect(mount(["collapsed", "content"])).toEqual({
      height: "167px",
      grip: true,
    });
  });

  it("does not draw round for ever over a content the grip makes shorter", () => {
    own = (grip) => (grip ? 60 : 300);
    expect(() => mount(["collapsed", "content"])).not.toThrow();
  });
});
