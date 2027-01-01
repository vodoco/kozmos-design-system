import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { createPortal } from "react-dom";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from "vitest";
import {
  AdaptiveMapShell,
  type AdaptiveMapLayoutSnapshot,
} from "./AdaptiveMapShell";
import { MapAttribution } from "../MapAttribution";

describe("AdaptiveMapShell", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(390);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(600);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
  it("names both control regions without merging their buttons", () => {
    render(
      <AdaptiveMapShell
        map={<div />}
        controls={<button>Locate</button>}
        controlsBottomStart={<button>Language</button>}
        controlsBottomEnd={<button>Zoom</button>}
      />,
    );
    expect(
      screen.getByRole("region", { name: "Map controls" }),
    ).toContainElement(screen.getByRole("button", { name: "Locate" }));
    const corners = screen.getByRole("region", { name: "Map corner controls" });
    expect(corners).toContainElement(
      screen.getByRole("button", { name: "Language" }),
    );
    expect(corners).toContainElement(
      screen.getByRole("button", { name: "Zoom" }),
    );
  });

  it("localizes control landmarks and omits absent slots", () => {
    const { rerender } = render(
      <AdaptiveMapShell
        map={<div />}
        controlsLabel="Kartensteuerung"
        bottomControlsLabel="Weitere Kartensteuerung"
        controls={<button>Locate</button>}
        controlsBottomEnd={<button>Zoom</button>}
      />,
    );
    expect(
      screen.getByRole("region", { name: "Kartensteuerung" }),
    ).toBeVisible();
    expect(
      screen.getByRole("region", { name: "Weitere Kartensteuerung" }),
    ).toBeVisible();
    expect(screen.queryByRole("region", { name: "Map controls" })).toBeNull();
    rerender(
      <AdaptiveMapShell
        map={<div />}
        controls={false}
        controlsBottomStart={null}
        controlsBottomEnd={false}
      />,
    );
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(screen.getByRole("region", { name: "Map" })).toBeVisible();
  });

  it("labels renderer and panel regions without impersonating a map", () => {
    render(
      <AdaptiveMapShell
        controls={<button type="button">Focus</button>}
        map={<canvas data-testid="sdk-renderer" />}
        mapLabel="Level one map"
        panel={<div>Place details</div>}
        panelLabel="Selected place"
      />,
    );

    expect(
      screen.getByRole("region", { name: "Level one map" }),
    ).toContainElement(screen.getByTestId("sdk-renderer"));
    expect(
      screen.getByRole("complementary", { name: "Selected place" }),
    ).toHaveTextContent("Place details");
    expect(screen.getByRole("button", { name: "Focus" })).toBeVisible();
  });

  it("renders explicit map failure content as an alert", () => {
    render(
      <AdaptiveMapShell
        map={<div />}
        mapStatus="error"
        mapStatusContent="The map could not load. Check your connection."
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The map could not load. Check your connection.",
    );
  });

  it("puts the panel on the surface style, solid by default", () => {
    const { rerender } = render(
      <AdaptiveMapShell
        map={<div />}
        panel={<p>Details</p>}
        panelLabel="Details"
      />,
    );
    const aside = screen.getByRole("complementary", { name: "Details" });
    expect(aside).toHaveClass("kozmos-reset", "kozmos-surface-solid");
    rerender(
      <AdaptiveMapShell
        map={<div />}
        panel={<p>Details</p>}
        panelLabel="Details"
        panelSurface="glass"
      />,
    );
    expect(aside).toHaveClass("kozmos-surface-glass");
    expect(aside).not.toHaveClass("kozmos-surface-solid");
  });

  // Decision 297: the side panel opens at the start, as Pointr's web SDK
  // does — the left in English, the right in a right-to-left page.
  describe("a side panel's place", () => {
    const place = (
      direction: "ltr" | "rtl",
      props: Partial<React.ComponentProps<typeof AdaptiveMapShell>> = {},
    ) => {
      vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(
        1024,
      );
      render(
        <AdaptiveMapShell
          map={<div />}
          panel={<p>Places</p>}
          panelLabel="Places"
          style={{ direction }}
          {...props}
        />,
      );
      const { left, width } = screen.getByRole("complementary", {
        name: "Places",
      }).style;
      return [left, width];
    };
    it("is the start when none is asked for: the left", () => {
      expect(place("ltr")).toEqual(["16px", "416px"]);
    });
    it("is the start in a right-to-left page too: the right", () => {
      expect(place("rtl")).toEqual(["592px", "416px"]);
    });
    it("is the end when asked for: the right, and the left in a right-to-left page", () => {
      expect(place("ltr", { panelPlacement: "end" })[0]).toBe("592px");
      cleanup();
      expect(place("rtl", { panelPlacement: "end" })[0]).toBe("16px");
    });
  });

  it("fits a bottom panel to its content when asked", () => {
    // jsdom lays nothing out: the shell is told it is 400 tall and that the
    // panel holds 120 pixels, through the same properties it reads live.
    const sizes = { clientWidth: 360, clientHeight: 400, scrollHeight: 120 };
    const spies = [
      vi
        .spyOn(HTMLElement.prototype, "clientWidth", "get")
        .mockReturnValue(sizes.clientWidth),
      vi
        .spyOn(HTMLElement.prototype, "clientHeight", "get")
        .mockReturnValue(sizes.clientHeight),
      vi
        .spyOn(HTMLElement.prototype, "scrollHeight", "get")
        .mockReturnValue(sizes.scrollHeight),
    ];
    try {
      render(
        <AdaptiveMapShell
          map={<div />}
          panel={<p>Details</p>}
          panelLabel="Details"
          panelPresentation="bottom"
          panelSizing="content"
        />,
      );
      const aside = screen.getByRole("complementary", { name: "Details" });
      expect(aside.style.height).toBe("120px");
      expect(aside.style.top).toBe("280px");
    } finally {
      spies.forEach((spy) => spy.mockRestore());
    }
  });
});

// The bottom sheet's detents, the Pointr prototype's (measured by
// scripts/measure-prototype-sheet.cjs): jsdom lays nothing out, so the shell
// is told it is 390 x 600 through the same properties it reads live, and the
// sheet's height is read from its style.
describe("AdaptiveMapShell sheet detents", () => {
  const spies: MockInstance[] = [];
  beforeEach(() => {
    spies.push(
      vi
        .spyOn(HTMLElement.prototype, "clientWidth", "get")
        .mockReturnValue(390),
      vi
        .spyOn(HTMLElement.prototype, "clientHeight", "get")
        .mockReturnValue(600),
    );
  });
  afterEach(() => spies.splice(0).forEach((spy) => spy.mockRestore()));

  const sheet = (
    props: Partial<React.ComponentProps<typeof AdaptiveMapShell>> = {},
  ) => {
    render(
      <AdaptiveMapShell
        map={<div />}
        panel={<p>Places</p>}
        panelLabel="Places"
        panelPresentation="bottom"
        {...props}
      />,
    );
    return screen.getByRole("complementary", { name: "Places" });
  };

  it("rests at medium, 54 % of the shell, with a handle that names the detent", () => {
    const aside = sheet();
    expect(aside.style.height).toBe("324px");
    expect(aside.style.top).toBe("276px");
    const handle = screen.getByRole("slider", { name: "Panel height" });
    expect(handle).toHaveAttribute("aria-valuetext", "Half height");
    expect(handle).toHaveAttribute("aria-valuenow", "1");
    expect(handle).toHaveAttribute("aria-valuemax", "2");
  });

  it("follows a controlled detent: collapsed is a fifth, large 94 %", () => {
    expect(sheet({ panelDetent: "collapsed" }).style.height).toBe("120px");
  });

  it("clamps large to 94 %", () => {
    expect(sheet({ panelDetent: "large" }).style.height).toBe("564px");
  });

  it("keeps a single fraction as the one detent, without a handle", () => {
    const aside = sheet({ panelFraction: 0.3 });
    expect(aside.style.height).toBe("180px");
    expect(screen.queryByRole("slider")).toBeNull();
  });

  // GAP-083: what the panel leaves empty above its content, so a part with
  // its own top padding tops it up rather than adding to it.
  const insetTop = (aside: HTMLElement) =>
    aside
      .querySelector<HTMLElement>("[data-kozmos-scroller]")!
      .style.getPropertyValue("--kozmos-panel-inset-top");

  it("tells its content it leaves the grip's row above it", () => {
    expect(insetTop(sheet())).toBe(
      "calc(var(--primitives-layout-spacing-200) * 1px)",
    );
  });

  it("tells its content it supplies 16 above it without a grip", () => {
    expect(insetTop(sheet({ panelFraction: 0.3 }))).toBe("1rem");
  });

  it("tells its content it supplies a 16 gap under a panel header", () => {
    expect(
      insetTop(sheet({ panelHeader: <input aria-label="Search" /> })),
    ).toBe("1rem");
  });

  it("tells a side panel's content it leaves 16 above it", () => {
    expect(insetTop(sheet({ panelPresentation: "side" }))).toBe("1rem");
  });

  // And how far the content's first control must still keep below that, so
  // the grip's 16px target keeps its WCAG 2.5.8 spacing.
  const clearanceTop = (aside: HTMLElement) =>
    aside
      .querySelector<HTMLElement>("[data-kozmos-scroller]")!
      .style.getPropertyValue("--kozmos-panel-clearance-top");

  it("asks its content to keep the grip's target clear", () => {
    expect(clearanceTop(sheet())).toBe(
      "calc((24px - var(--primitives-layout-spacing-200) * 1px) / 2)",
    );
  });

  it("asks no clearance with no grip", () => {
    expect(clearanceTop(sheet({ panelFraction: 0.3 }))).toBe("0px");
  });

  it("asks no clearance under a panel header, which keeps it itself", () => {
    expect(
      clearanceTop(sheet({ panelHeader: <input aria-label="Search" /> })),
    ).toBe("0px");
  });

  it("asks no clearance in a side panel, which has no grip", () => {
    expect(clearanceTop(sheet({ panelPresentation: "side" }))).toBe("0px");
  });

  // Decision 43: the panel's surface is the one surface, so a part that
  // fills its own box standing alone paints nothing on it. Said on the
  // panel's content and its header, where what the panel hosts sits.
  const partFill = (element: HTMLElement | null) =>
    element!.style.getPropertyValue("--kozmos-panel-part-fill");

  it("tells what it hosts to paint no fill of its own, glass or solid, sheet or side panel", () => {
    for (const props of [
      {},
      { panelSurface: "glass" as const },
      { panelPresentation: "side" as const },
      { panelPresentation: "side" as const, panelSurface: "glass" as const },
    ]) {
      const aside = sheet({
        ...props,
        panelHeader: <input aria-label="Find" />,
      });
      expect(
        partFill(aside.querySelector<HTMLElement>("[data-kozmos-scroller]")),
      ).toBe("transparent");
      expect(
        partFill(
          aside.querySelector<HTMLElement>("[data-kozmos-panel-header]"),
        ),
      ).toBe("transparent");
      // Not on the aside itself: axe reports a landmark by its opening tag,
      // and past 300 characters cuts every attribute value to 20, so the
      // site's GAP-17 exclusion, which reads its class, stopped matching.
      expect(partFill(aside)).toBe("");
      cleanup();
    }
  });

  it("names its panel with a short data-slot, which axe keeps however long the panel's tag", () => {
    // GAP-17's exclusion on the website names the panel by this attribute.
    // Past 300 characters axe cuts every attribute value in a node's
    // snippet to 20, and the class it first matched lost its words; a value
    // of 20 or fewer keeps them.
    for (const panelPresentation of ["bottom", "side"] as const) {
      const aside = sheet({ panelPresentation });
      const slot = aside.getAttribute("data-slot");
      expect(slot).toBe("map-shell-panel");
      expect(slot!.length).toBeLessThanOrEqual(20);
      cleanup();
    }
  });

  it("steps the detents from the keyboard and cycles them on a tap", () => {
    const onPanelDetentChange = vi.fn();
    sheet({ onPanelDetentChange });
    const handle = screen.getByRole("slider", { name: "Panel height" });
    fireEvent.keyDown(handle, { key: "ArrowUp" });
    expect(onPanelDetentChange).toHaveBeenLastCalledWith("large");
    fireEvent.keyDown(handle, { key: "ArrowDown" });
    expect(onPanelDetentChange).toHaveBeenLastCalledWith("medium");
    fireEvent.click(handle);
    expect(onPanelDetentChange).toHaveBeenLastCalledWith("large");
    fireEvent.click(handle);
    expect(onPanelDetentChange).toHaveBeenLastCalledWith("collapsed");
  });

  it("lets the content scroll only at the largest detent", () => {
    const { container: atMedium } = {
      container: sheet({ panelDetent: "medium" }),
    };
    const scroller = atMedium.querySelector<HTMLElement>("p")!.parentElement!;
    expect(scroller.style.overflowY).toBe("hidden");
    expect(scroller.style.touchAction).toBe("none");
  });

  it("leaves a drag in a menu its content draws outside the sheet to the menu", () => {
    // React sends a portal's events to the part that drew it, here the sheet.
    const outside = document.body.appendChild(document.createElement("div"));
    const aside = sheet({
      panel: (
        <>
          <p>Places</p>
          {createPortal(<button type="button">Sort by name</button>, outside)}
        </>
      ),
    });
    const drag = (on: Element) => {
      const at = { pointerId: 7, pointerType: "touch", clientX: 100 };
      fireEvent.pointerDown(on, { ...at, clientY: 400 });
      fireEvent.pointerMove(on, { ...at, clientY: 300 });
      const { height } = aside.style;
      fireEvent.pointerCancel(on, { ...at, clientY: 300 });
      return height;
    };
    const resting = aside.style.height;
    expect(drag(screen.getByRole("button", { name: "Sort by name" }))).toBe(
      resting,
    );
    expect(drag(screen.getByText("Places"))).not.toBe(resting);
    outside.remove();
  });

  describe("a panel header (row 73)", () => {
    // The sheet scrolled as one piece, so the search field and the assistant
    // button scrolled away with the results they were searching.
    it("draws it under the grip and outside the content that scrolls", () => {
      const aside = sheet({
        panelHeader: <input aria-label="Search places" />,
      });
      const header = screen.getByRole("textbox", { name: "Search places" });
      const scroller = aside.querySelector<HTMLElement>("p")!.parentElement!;
      const handle = screen.getByRole("slider", { name: "Panel height" });

      expect(scroller.contains(header)).toBe(false);
      expect(aside.contains(header)).toBe(true);
      const order = Array.from(aside.children);
      const headerRow = order.find((child) => child.contains(header))!;
      expect(order.indexOf(handle)).toBeLessThan(order.indexOf(headerRow));
      expect(order.indexOf(headerRow)).toBeLessThan(order.indexOf(scroller));
    });

    it("keeps its first control clear of the grab handle's target", () => {
      // WCAG 2.5.8: the handle is a 16px row, so a control directly under it
      // leaves its target a 16px clear space, not 24 - the Storybook audit's
      // target-size failure on the header story. Half the shortfall below it,
      // derived from the handle's own height token.
      const aside = sheet({
        panelHeader: <input aria-label="Search places" />,
      });
      expect(
        screen.getByRole("slider", { name: "Panel height" }),
      ).toBeVisible();
      const header = aside.querySelector<HTMLElement>(
        "[data-kozmos-panel-header]",
      )!;
      expect(header.style.paddingTop).toBe(
        "calc((24px - var(--primitives-layout-spacing-200) * 1px) / 2)",
      );
    });

    it("gives vertical drags on it to the sheet and keeps sideways ones for a row that scrolls", () => {
      const aside = sheet({
        panelHeader: <input aria-label="Search places" />,
      });
      const header = aside.querySelector<HTMLElement>(
        "[data-kozmos-panel-header]",
      );
      expect(header).not.toBeNull();
      expect(header!.style.touchAction).toBe("pan-x");
    });

    it("counts the grab handle too, when a fitted sheet offers another detent", () => {
      // iOS measures its fitted sheet with the grabber in it; the web counted
      // only the content, so a sheet offering `content` and `large` was the
      // handle's 16px short and clipped its last line.
      const heights = [
        vi
          .spyOn(HTMLElement.prototype, "scrollHeight", "get")
          .mockReturnValue(120),
        vi
          .spyOn(HTMLElement.prototype, "offsetHeight", "get")
          .mockImplementation(function (this: HTMLElement) {
            if (this.hasAttribute("data-kozmos-panel-header")) return 56;
            if (this.classList.contains("kozmos-map-sheet-handle")) return 16;
            return 0;
          }),
      ];
      try {
        const aside = sheet({
          panelHeader: <input aria-label="Search places" />,
          panelDetents: ["content", "large"],
          panelDetent: "content",
        });
        expect(
          screen.getByRole("slider", { name: "Panel height" }),
        ).toBeInTheDocument();
        expect(aside.style.height).toBe("192px");
      } finally {
        heights.forEach((spy) => spy.mockRestore());
      }
    });

    it("counts it in a sheet fitted to its content", () => {
      const heights = [
        vi
          .spyOn(HTMLElement.prototype, "scrollHeight", "get")
          .mockReturnValue(120),
        vi
          .spyOn(HTMLElement.prototype, "offsetHeight", "get")
          .mockImplementation(function (this: HTMLElement) {
            return this.hasAttribute("data-kozmos-panel-header") ? 56 : 0;
          }),
      ];
      try {
        const aside = sheet({
          panelHeader: <input aria-label="Search places" />,
          panelSizing: "content",
        });
        expect(aside.style.height).toBe("176px");
      } finally {
        heights.forEach((spy) => spy.mockRestore());
      }
    });
  });

  it("holds a part's buttons at its edge while the part is taller than it, and not once put away", () => {
    // 600 tall: 324 at medium, 564 at large.
    const height = vi
      .spyOn(HTMLElement.prototype, "scrollHeight", "get")
      .mockReturnValue(400);
    const held = (
      props: Partial<React.ComponentProps<typeof AdaptiveMapShell>>,
    ) => {
      const content = sheet(props).querySelector("p")!.parentElement!;
      const said = [
        content.hasAttribute("data-holds-actions"),
        content.style.getPropertyValue("--kozmos-panel-safe-bottom"),
      ];
      cleanup();
      return said;
    };
    try {
      expect(held({ panelDetent: "medium" })).toEqual([true, "0px"]);
      // Over the device's own edge, which the buttons keep clear of.
      expect(
        held({ panelDetent: "medium", deviceSafeAreaInsets: { bottom: 34 } }),
      ).toEqual([true, "34px"]);
      expect(held({ panelDetent: "large" })).toEqual([false, ""]);
      expect(held({ panelDetent: "collapsed" })).toEqual([false, ""]);
      height.mockReturnValue(300);
      expect(held({ panelDetent: "medium" })).toEqual([false, ""]);
    } finally {
      height.mockRestore();
    }
  });

  it("frees the content's scroll at the largest detent", () => {
    const aside = sheet({ panelDetent: "large" });
    const scroller = aside.querySelector<HTMLElement>("p")!.parentElement!;
    expect(scroller.style.overflowY).toBe("auto");
    // One value every browser knows: Safari kept `none` for `pan-down`.
    expect(scroller.style.touchAction).toBe("pan-y");
  });
});

// The status and the top corners (GAP-123, SDK-UI-002). jsdom lays nothing
// out: each slot's content says its size in data-w and data-h, and the shell
// reads it through its wrapper's offset size, as it does live.
describe("what kind of screen the shell is on", () => {
  const spies: MockInstance[] = [];
  afterEach(() => {
    spies.splice(0).forEach((spy) => spy.mockRestore());
    vi.unstubAllGlobals();
  });
  /** A browser whose main pointer is a finger, or a mouse, and can change. */
  const pointer = (finger: boolean) => {
    const query = Object.assign(new EventTarget(), { matches: finger });
    const asked: string[] = [];
    vi.stubGlobal("matchMedia", (media: string) => {
      asked.push(media);
      return query;
    });
    return {
      asked,
      becomes: (next: boolean) => {
        query.matches = next;
        query.dispatchEvent(new Event("change"));
      },
    };
  };
  it("hears the main pointer change: a mouse joined to a tablet, and taken away", () => {
    spies.push(
      vi
        .spyOn(HTMLElement.prototype, "clientWidth", "get")
        .mockReturnValue(1210),
      vi
        .spyOn(HTMLElement.prototype, "clientHeight", "get")
        .mockReturnValue(834),
    );
    const { asked, becomes } = pointer(true);
    const { unmount } = render(
      <AdaptiveMapShell
        map={<div />}
        panel={<p>Places</p>}
        data-testid="shell"
      />,
    );
    expect(new Set(asked)).toEqual(
      new Set(["(hover: none) and (pointer: coarse)"]),
    );
    const shell = screen.getByTestId("shell");
    const said = () => [
      shell.dataset.mapScreen,
      shell.dataset.panelPresentation,
    ];
    expect(said()).toEqual(["tablet", "bottom"]);
    act(() => becomes(false));
    expect(said()).toEqual(["desktop", "side"]);
    act(() => becomes(true));
    expect(said()).toEqual(["tablet", "bottom"]);
    unmount();
    // Nothing is left listening.
    expect(() => becomes(false)).not.toThrow();
  });
  it.each([
    [874, 402, undefined, "phone", "bottom"],
    [390, 844, true, "phone", "bottom"],
    [669, 951, undefined, "tablet", "bottom"],
    [834, 1210, true, "tablet", "bottom"],
    [1210, 834, true, "tablet", "bottom"],
    [1210, 834, false, "desktop", "side"],
    // A browser with no matchMedia has no finger.
    [1210, 834, undefined, "desktop", "side"],
    [1600, 900, true, "desktop", "side"],
    [1200, 400, false, "desktop", "side"],
  ])(
    "tells %s by %s, by finger %s, as a %s, its panel at the %s",
    (width, height, finger, kind, presentation) => {
      if (finger !== undefined) pointer(finger);
      spies.push(
        vi
          .spyOn(HTMLElement.prototype, "clientWidth", "get")
          .mockReturnValue(width),
        vi
          .spyOn(HTMLElement.prototype, "clientHeight", "get")
          .mockReturnValue(height),
      );
      let layout: AdaptiveMapLayoutSnapshot | undefined;
      render(
        <AdaptiveMapShell
          map={<div />}
          panel={<p>Places</p>}
          data-testid="shell"
          onLayoutChange={(next) => (layout = next)}
          attribution={
            <MapAttribution credits={[{ id: "owner", label: "© Example" }]} />
          }
        />,
      );
      expect(layout).toMatchObject({ screen: kind, presentation });
      expect(screen.getByTestId("shell")).toHaveAttribute(
        "data-map-screen",
        kind,
      );
      // A phone's credits are behind its Information button, however it is
      // held, and a sheet's too.
      expect(screen.queryAllByText("© Example")).toHaveLength(
        kind === "phone" || presentation === "bottom" ? 0 : 1,
      );
    },
  );
});

describe("AdaptiveMapShell status and top corners", () => {
  const spies: MockInstance[] = [];
  const sized = (node: HTMLElement, axis: "w" | "h") => {
    const child = node.firstElementChild;
    if (child instanceof HTMLElement && child.dataset[axis])
      return Number(child.dataset[axis]);
    // A region holding a row of sized parts is as tall as the tallest.
    if (node.getAttribute("role") !== "region") return 0;
    return Math.max(
      0,
      ...[...node.querySelectorAll<HTMLElement>(`[data-${axis}]`)].map((part) =>
        Number(part.dataset[axis]),
      ),
    );
  };
  beforeEach(() => {
    spies.push(
      vi
        .spyOn(HTMLElement.prototype, "clientWidth", "get")
        .mockReturnValue(390),
      vi
        .spyOn(HTMLElement.prototype, "clientHeight", "get")
        .mockReturnValue(600),
      vi
        .spyOn(HTMLElement.prototype, "offsetWidth", "get")
        .mockImplementation(function (this: HTMLElement) {
          return sized(this, "w");
        }),
      vi
        .spyOn(HTMLElement.prototype, "offsetHeight", "get")
        .mockImplementation(function (this: HTMLElement) {
          return sized(this, "h");
        }),
    );
  });
  afterEach(() => spies.splice(0).forEach((spy) => spy.mockRestore()));

  const slots = (
    props: Partial<React.ComponentProps<typeof AdaptiveMapShell>> = {},
  ) => {
    let layout: AdaptiveMapLayoutSnapshot | undefined;
    render(
      <AdaptiveMapShell
        map={<div />}
        controlsTopStart={
          <button data-w="160" data-h="48">
            Exit Main Mall
          </button>
        }
        controlsTopEnd={
          <button data-w="48" data-h="48">
            Info
          </button>
        }
        status={
          <div role="status" data-w="200" data-h="48">
            Route updated
          </div>
        }
        onLayoutChange={(next) => (layout = next)}
        {...props}
      />,
    );
    return () => layout!;
  };

  it("names the top corners as one region and hosts the status without a landmark", () => {
    slots();
    const top = screen.getByRole("region", { name: "Map top corner controls" });
    expect(top).toContainElement(
      screen.getByRole("button", { name: "Exit Main Mall" }),
    );
    expect(top).toContainElement(screen.getByRole("button", { name: "Info" }));
    // The product's status, beside the map's own status region, which is
    // mounted empty (GAP-226).
    expect(screen.getByText("Route updated")).toHaveAttribute("role", "status");
    expect(screen.getAllByRole("region").map((r) => r.ariaLabel)).toEqual([
      "Map",
      "Map top corner controls",
    ]);
  });

  it("localizes the top corners' name and draws nothing for absent slots", () => {
    const { rerender, container } = render(
      <AdaptiveMapShell
        map={<div />}
        topControlsLabel="Obere Kartensteuerung"
        controlsTopEnd={
          <button data-w="48" data-h="48">
            Info
          </button>
        }
      />,
    );
    expect(
      screen.getByRole("region", { name: "Obere Kartensteuerung" }),
    ).toBeVisible();
    rerender(
      <AdaptiveMapShell
        map={<div />}
        controlsTopStart={false}
        controlsTopEnd={null}
        status={false}
      />,
    );
    expect(screen.getAllByRole("region")).toHaveLength(1);
    expect(container.querySelector("[data-kozmos-top-controls]")).toBeNull();
    expect(container.querySelector("[data-kozmos-map-status]")).toBeNull();
  });

  it("reports the corners' region and the status's slot, and pads no camera for them", () => {
    const layout = slots();
    expect(layout().occlusions).toEqual([
      { kind: "controls", bounds: { x: 16, y: 16, width: 358, height: 48 } },
      { kind: "status", bounds: { x: 16, y: 536, width: 358, height: 48 } },
    ]);
    expect(layout().collisionInsets).toEqual({
      top: 0,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });

  it("keeps the status between the bottom corners, as wide as the gap they leave (GAP-338)", () => {
    const layout = slots({
      controlsBottomStart: (
        <button data-w="48" data-h="48">
          Step-free
        </button>
      ),
      controlsBottomEnd: (
        <button data-w="48" data-h="48">
          Level
        </button>
      ),
    });
    // 390 wide: 16 at each edge, then each corner's 48 and a 16 gap.
    const status = layout().occlusions.find(({ kind }) => kind === "status");
    expect(status?.bounds).toEqual({ x: 80, y: 536, width: 230, height: 48 });
  });

  it("never draws the status over the corners: with no middle slot it is hidden and still announced (GAP-338)", () => {
    const layout = slots({
      controlsBottomStart: (
        <button data-w="150" data-h="48">
          Step-free route
        </button>
      ),
      controlsBottomEnd: (
        <button data-w="48" data-h="48">
          Level
        </button>
      ),
    });
    expect(
      layout().occlusions.some(({ kind }) => kind === "status"),
      "the status was drawn though the corners leave no middle slot",
    ).toBe(false);
    const slot = document.querySelector<HTMLElement>(
      "[data-kozmos-map-status]",
    );
    expect(slot?.style.clipPath).toBe("inset(50%)");
    // Clipped, not removed: still in the accessibility tree, still a status.
    expect(slot).not.toHaveAttribute("hidden");
    expect(screen.getByText("Route updated")).toHaveAttribute("role", "status");
  });

  const credits = (
    <div data-w="200" data-h="20">
      © Example indoor data
    </div>
  );
  const bounds = (layout: AdaptiveMapLayoutSnapshot, kind: string) =>
    layout.occlusions.find((item) => item.kind === kind)?.bounds;

  it("keeps the credits at the bottom under a status, which is drawn over them (decision 296)", () => {
    const resting = slots({ attribution: credits, status: undefined })();
    const layout = slots({ attribution: credits })();
    // Both 16 above the map's bottom: the two overlap, and both are told.
    expect(bounds(layout, "attribution")).toEqual({
      x: 16,
      y: 564,
      width: 358,
      height: 20,
    });
    expect(bounds(layout, "status")).toEqual({
      x: 16,
      y: 536,
      width: 358,
      height: 48,
    });
    expect(bounds(layout, "attribution")).toEqual(
      bounds(resting, "attribution"),
    );
    expect(layout.collisionInsets).toEqual(resting.collisionInsets);
    // Later in the document, at the same height: over them.
    const [under, over] = document.querySelectorAll(
      "[data-kozmos-attribution] ~ [data-kozmos-map-status], [data-kozmos-attribution]:has(~ [data-kozmos-map-status])",
    );
    expect(under).toHaveAttribute("data-kozmos-attribution");
    expect(over).toHaveAttribute("data-kozmos-map-status");
  });

  it("stands every control where it would with no logo, over the credits where they meet, and the credits where they would with no controls (decision 296)", () => {
    const controls = {
      controls: (
        <button data-w="48" data-h="900">
          Locate
        </button>
      ),
    };
    const corners = {
      controlsBottomStart: (
        <button data-w="150" data-h="48">
          Step-free route
        </button>
      ),
      controlsBottomEnd: (
        <button data-w="48" data-h="48">
          Level
        </button>
      ),
    };
    const drawn = (
      props: Partial<React.ComponentProps<typeof AdaptiveMapShell>>,
    ) => {
      const layout = slots(props)();
      const region = (name: string) =>
        document.querySelector<HTMLElement>(`[aria-label="${name}"]`)?.style;
      const seen = {
        column: region("Map controls")?.maxHeight,
        row: region("Map corner controls")?.bottom,
        shown: region("Map corner controls")?.visibility,
        top: bounds(layout, "controls"),
        credits: bounds(layout, "attribution"),
      };
      cleanup();
      return seen;
    };
    const alone = drawn({ attribution: credits, status: undefined }).credits;
    expect(alone).toEqual({ x: 16, y: 564, width: 358, height: 20 });
    for (const [props, held] of [
      [corners, { row: "16px", shown: "visible" }],
      // A column taller than the map takes all the height there is.
      [controls, { column: "504px" }],
    ] as const) {
      const without = drawn({ ...props, status: undefined });
      const { credits: under, ...beside } = drawn({
        ...props,
        status: undefined,
        attribution: credits,
      });
      expect(beside).toMatchObject(held);
      expect({ ...beside, credits: undefined }).toEqual(without);
      expect(under).toEqual(alone);
    }
    slots({ ...corners, attribution: credits });
    // Both corners' region is drawn above the credits' layer.
    expect(
      document.querySelector("[data-kozmos-attribution]")!.className,
    ).toContain("z-20");
    expect(
      document.querySelector("[data-kozmos-bottom-controls]")!.className,
    ).toContain("z-30");
  });

  it("lets the top corners pad the camera's top with controlsPadCamera only", () => {
    const layout = slots({ controlsPadCamera: true });
    expect(layout().collisionInsets.top).toBe(64);
    expect(layout().collisionInsets.bottom).toBe(0);
  });

  it("starts a legacy controls column below the top corners", () => {
    slots({
      controls: (
        <button data-w="48" data-h="100">
          Locate
        </button>
      ),
    });
    expect(screen.getByRole("region", { name: "Map controls" }).style.top).toBe(
      "80px",
    );
  });

  it("comes before the controls column drawn below it, in the order Tab walks", () => {
    slots({
      controls: (
        <button data-w="48" data-h="100">
          Locate
        </button>
      ),
    });
    const buttons = screen
      .getAllByRole("button")
      .map((button) => button.textContent);
    expect(buttons).toEqual(["Exit Main Mall", "Info", "Locate"]);
  });
});
