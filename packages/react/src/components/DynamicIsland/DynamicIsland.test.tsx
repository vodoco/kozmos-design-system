import { render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DynamicIsland, type DynamicIslandState } from "./DynamicIsland";
import {
  DYNAMIC_ISLAND_COMPACT_GLYPH_INSET,
  dynamicIslandSize,
} from "../../recipes/dynamic-island";

const slots = {
  compactLeading: <span>Mode</span>,
  compactTrailing: <span>1.2 km</span>,
  expandedContent: <span>Turn right</span>,
  minimalContent: <span>Arrow</span>,
};

const shown: Record<DynamicIslandState, string> = {
  compact: "Mode",
  expanded: "Turn right",
  minimal: "Arrow",
};

// The size each state draws (decision 240, Apple's Live Activity sizes):
// framer-motion's animated values until GAP-293, the island's own style
// since. jsdom lays nothing out, so expanded and minimal measure their
// content at 0 and take their least size.
const size: Record<DynamicIslandState, Record<string, string>> = {
  compact: {
    width: "240px",
    height: "36.67px",
    borderRadius: "100px",
    maxWidth: "408px",
  },
  expanded: {
    width: "calc(100vw/var(--kozmos-zoom,1) - 22px)",
    height: "84px",
    borderRadius: "32px",
    maxWidth: "408px",
  },
  minimal: {
    width: "36.67px",
    height: "36.67px",
    borderRadius: "100px",
    maxWidth: "408px",
  },
};

const island = () =>
  document.querySelector<HTMLElement>(".kozmos-dynamic-island")!;
const layers = () =>
  Array.from(
    document.querySelectorAll<HTMLElement>(".kozmos-dynamic-island-layer"),
  );

describe("DynamicIsland", () => {
  it("renders compact content slots", () => {
    render(
      <DynamicIsland
        compactLeading={<span>Mode</span>}
        compactTrailing={<span>1.2 km</span>}
      />,
    );

    expect(screen.getByText("Mode")).toBeInTheDocument();
    expect(screen.getByText("1.2 km")).toBeInTheDocument();
  });

  it("renders expanded content", () => {
    render(
      <DynamicIsland
        islandState="expanded"
        expandedContent={<span>Turn right</span>}
      />,
    );

    expect(screen.getByText("Turn right")).toBeInTheDocument();
  });

  it.each(["compact", "expanded", "minimal"] as const)(
    "draws %s still on mount: its size, its one layer open, no motion",
    (state) => {
      render(<DynamicIsland islandState={state} {...slots} />);
      expect(island().style).toMatchObject(size[state]);
      expect(layers()).toHaveLength(1);
      expect(layers()[0]).toHaveAttribute("data-state", "open");
      expect(layers()[0]).not.toHaveAttribute("data-motion");
      expect(layers()[0]).toHaveClass(`kozmos-dynamic-island-${state}`);
      expect(screen.getByText(shown[state])).toBeInTheDocument();
    },
  );

  const transitions = (["compact", "expanded", "minimal"] as const).flatMap(
    (from) =>
      (["compact", "expanded", "minimal"] as const)
        .filter((to) => to !== from)
        .map((to) => [from, to] as const),
  );

  it.each(transitions)(
    "moves from %s to %s: the new size, the new layer entering, the old one gone",
    (from, to) => {
      const { rerender } = render(
        <DynamicIsland islandState={from} {...slots} />,
      );
      rerender(<DynamicIsland islandState={to} {...slots} />);
      expect(island().style).toMatchObject(size[to]);
      // jsdom runs no animation, so Presence lets the old layer go at once,
      // as a browser does under reduced motion.
      expect(layers()).toHaveLength(1);
      expect(layers()[0]).toHaveClass(`kozmos-dynamic-island-${to}`);
      expect(layers()[0]).toHaveAttribute("data-state", "open");
      expect(layers()[0]).toHaveAttribute("data-motion", "");
      expect(screen.getByText(shown[to])).toBeInTheDocument();
      expect(screen.queryByText(shown[from])).not.toBeInTheDocument();
    },
  );

  it("keeps moving once it has moved, back to its first state included", () => {
    const { rerender } = render(
      <DynamicIsland islandState="compact" {...slots} />,
    );
    rerender(<DynamicIsland islandState="minimal" {...slots} />);
    rerender(<DynamicIsland islandState="compact" {...slots} />);
    expect(layers()).toHaveLength(1);
    expect(layers()[0]).toHaveClass("kozmos-dynamic-island-compact");
    expect(layers()[0]).toHaveAttribute("data-motion", "");
  });

  it("holds its size over a caller's style, and takes the rest of it", () => {
    render(
      <DynamicIsland
        islandState="minimal"
        style={{ width: 10, height: 10, opacity: 0.5 }}
        className="extra"
        id="island"
        aria-label="Navigation"
      />,
    );
    expect(island().style).toMatchObject({ ...size.minimal, opacity: "0.5" });
    expect(island()).toHaveClass("extra");
    expect(island()).toHaveAttribute("id", "island");
    expect(island()).toHaveAttribute("aria-label", "Navigation");
  });

  it("hands its ref the fixed anchor, and draws the island in the dark theme", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<DynamicIsland ref={ref} />);
    expect(ref.current).toHaveClass("fixed", "top-4", "left-1/2");
    expect(ref.current?.contains(island())).toBe(true);
    expect(island().closest("[data-theme]")).toHaveAttribute(
      "data-theme",
      "dark",
    );
  });

  it("marks the island moving only once it has changed state, as its layers", () => {
    const { rerender } = render(
      <DynamicIsland islandState="compact" {...slots} />,
    );
    expect(island()).not.toHaveAttribute("data-motion");
    rerender(<DynamicIsland islandState="expanded" {...slots} />);
    expect(island()).toHaveAttribute("data-motion", "");
  });
});

/**
 * The island stands away from focus, so a reader who cannot see it is told of
 * its new state (GAP-333), and of nothing else: a distance that counts down
 * would talk without end.
 */
describe("DynamicIsland says its new state", () => {
  it("in a polite region that stands before its content comes", () => {
    const { rerender } = render(
      <DynamicIsland islandState="compact" {...slots} />,
    );
    const region = screen.getByRole("status");
    expect(region).toBe(island());
    expect(region).toHaveAttribute("aria-live", "polite");
    // What is added is said, by itself: not words that change in place.
    expect(region).toHaveAttribute("aria-relevant", "additions");
    expect(region).toHaveAttribute("aria-atomic", "false");
    const added: string[] = [];
    const watch = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) added.push(node.textContent!);
    });
    watch.observe(region, { childList: true, subtree: true });
    rerender(
      <DynamicIsland
        islandState="compact"
        {...slots}
        compactTrailing={<span>1.1 km</span>}
      />,
    );
    for (const record of watch.takeRecords())
      for (const node of record.addedNodes) added.push(node.textContent!);
    expect(added).toEqual([]);
    rerender(<DynamicIsland islandState="expanded" {...slots} />);
    for (const record of watch.takeRecords())
      for (const node of record.addedNodes) added.push(node.textContent!);
    expect(added).toEqual(["Turn right"]);
    expect(screen.getByRole("status")).toBe(region);
  });

  it("or not, where the app says the turns itself", () => {
    render(<DynamicIsland aria-live="off" role="group" {...slots} />);
    expect(screen.queryByRole("status")).toBeNull();
    expect(screen.getByRole("group")).toHaveAttribute("aria-live", "off");
  });
});

/**
 * Decision 240 (GAP-343, GAP-346): the island matches Apple's HIG, Live
 * Activities > Specifications > iOS dimensions.
 */
describe("DynamicIsland's sizes are Apple's", () => {
  afterEach(() => vi.restoreAllMocks());

  /** Lays the expanded layer out `height` tall and the minimal content `width` wide. */
  function laidOut({ height = 0, width = 0 }) {
    vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("kozmos-dynamic-island-expanded")
          ? height
          : 0;
      },
    );
    vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockImplementation(
      function (this: HTMLElement) {
        return this.classList.contains("kozmos-dynamic-island-minimal-content")
          ? width
          : 0;
      },
    );
  }

  it("draws compact 240 wide and 36.67 tall, fully round", () => {
    render(<DynamicIsland islandState="compact" {...slots} />);
    expect(island().style).toMatchObject({
      width: "240px",
      height: "36.67px",
      borderRadius: "100px",
    });
  });

  it("sits a glyph that starts compact's leading slot concentric with its end, (36.67 - 16) / 2 from it", () => {
    expect(DYNAMIC_ISLAND_COMPACT_GLYPH_INSET).toBeCloseTo(10.335, 3);
    // The owned `.kozmos-dynamic-island-compact` rule draws it: the browser
    // suite (e2e/DynamicIslandMotion.spec.tsx) measures the glyph at this
    // inset, and words at 16.
    render(<DynamicIsland islandState="compact" {...slots} />);
    expect(layers()[0]).toHaveClass(
      "kozmos-dynamic-island-layer",
      "kozmos-dynamic-island-compact",
    );
  });

  it.each([
    [0, "36.67px"],
    [20, "36.67px"],
    [40, "40px"],
    [45, "45px"],
    [60, "45px"],
  ])(
    "draws minimal 36.67 tall and as wide as its %ipx content, from 36.67 to 45: %s",
    (width, drawn) => {
      laidOut({ width });
      render(<DynamicIsland islandState="minimal" {...slots} />);
      expect(island().style).toMatchObject({
        width: drawn,
        height: "36.67px",
        borderRadius: "100px",
      });
      // Clipped beyond 45: the island clips what overflows it.
      expect(island()).toHaveClass("overflow-hidden");
    },
  );

  it.each([
    [40, "84px"],
    [84, "84px"],
    [120, "120px"],
    [160, "160px"],
    [300, "160px"],
  ])(
    "draws expanded as tall as its %ipx content, from 84 to 160: %s",
    (height, drawn) => {
      laidOut({ height });
      render(<DynamicIsland islandState="expanded" {...slots} />);
      expect(island().style).toMatchObject({
        height: drawn,
        borderRadius: "32px",
      });
      expect(island()).toHaveClass("overflow-hidden");
    },
  );

  it("draws expanded as wide as the window less 11 at each side, at most 408: 371 on 393, 408 on 430", () => {
    const { width, maxWidth } = dynamicIslandSize("expanded");
    expect(width).toBe("calc(100vw/var(--kozmos-zoom,1) - 22px)");
    expect(maxWidth).toBe("408px");
    const drawn = (window: number) =>
      Math.min(window - 22, parseFloat(maxWidth));
    expect(drawn(393)).toBe(371);
    expect(drawn(430)).toBe(408);
    // Its layer lays the content out at that width, so the content does not
    // reflow while the island grows.
    render(<DynamicIsland islandState="expanded" {...slots} />);
    // (The owned `.kozmos-dynamic-island-expanded` rule sets that width and
    // its 16 inside; the browser suite measures both.)
    expect(island()).toHaveClass(
      "max-w-[calc(100vw/var(--kozmos-zoom,1)-22px)]",
    );
    expect(layers()[0]).toHaveClass("kozmos-dynamic-island-expanded");
  });

  it("follows its content when it resizes, and moves to a new state's measured size", () => {
    laidOut({ height: 100, width: 40 });
    const { rerender } = render(
      <DynamicIsland islandState="compact" {...slots} />,
    );
    rerender(<DynamicIsland islandState="expanded" {...slots} />);
    expect(island().style.height).toBe("100px");
    rerender(<DynamicIsland islandState="minimal" {...slots} />);
    expect(island().style.width).toBe("40px");
  });
});

describe("DynamicIsland's expanded regions", () => {
  const regionOf = (name: string) =>
    document.querySelector(`.kozmos-dynamic-island-region-${name}`);

  it("lays leading and trailing at the ends of a top row, center under them and bottom last, across the width", () => {
    render(
      <DynamicIsland
        islandState="expanded"
        expandedLeading={<span>Gate B12</span>}
        expandedTrailing={<span>4 min</span>}
        expandedCenter={<span>Turn right</span>}
        expandedBottom={<span>Then the lifts</span>}
        expandedContent={<span>Free-form</span>}
      />,
    );
    // Laid out by owned rules on these classes; the browser suite measures
    // where each region sits.
    const regions = document.querySelector(".kozmos-dynamic-island-regions")!;
    expect(regions.className).toBe("kozmos-dynamic-island-regions");
    expect(
      Array.from(regions.children).map(
        (child) => child.className.split(" ")[0],
      ),
    ).toEqual([
      "kozmos-dynamic-island-region-row",
      "kozmos-dynamic-island-region-center",
      "kozmos-dynamic-island-region-bottom",
    ]);
    const row = document.querySelector(".kozmos-dynamic-island-region-row")!;
    expect(Array.from(row.children)).toEqual([
      regionOf("leading"),
      regionOf("trailing"),
    ]);
    expect(regionOf("leading")).toHaveTextContent("Gate B12");
    expect(regionOf("trailing")).toHaveTextContent("4 min");
    expect(regionOf("center")).toHaveTextContent("Turn right");
    expect(regionOf("bottom")).toHaveTextContent("Then the lifts");
    // The regions take the expanded content's place, inside its 16.
    expect(screen.queryByText("Free-form")).not.toBeInTheDocument();
    expect(regions.parentElement).toHaveClass("kozmos-dynamic-island-expanded");
  });

  it("draws only the regions given: a trailing region alone keeps the row, at its end", () => {
    render(
      <DynamicIsland
        islandState="expanded"
        expandedTrailing={<span>4 min</span>}
      />,
    );
    expect(regionOf("leading")).toBeEmptyDOMElement();
    expect(regionOf("trailing")).toHaveTextContent("4 min");
    expect(regionOf("center")).toBeNull();
    expect(regionOf("bottom")).toBeNull();
  });

  it("leaves out the top row when neither end is given", () => {
    render(
      <DynamicIsland
        islandState="expanded"
        expandedBottom={<span>Then the lifts</span>}
      />,
    );
    expect(
      document.querySelector(".kozmos-dynamic-island-region-row"),
    ).toBeNull();
    expect(regionOf("bottom")).toHaveTextContent("Then the lifts");
  });

  it("draws expandedContent, free-form, when no region is given", () => {
    render(
      <DynamicIsland
        islandState="expanded"
        expandedContent={<span>Free-form</span>}
      />,
    );
    expect(screen.getByText("Free-form")).toBeInTheDocument();
    expect(document.querySelector(".kozmos-dynamic-island-regions")).toBeNull();
  });
});
