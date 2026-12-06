import { render, screen } from "@testing-library/react";
import React from "react";
import { describe, expect, it } from "vitest";
import { DynamicIsland, type DynamicIslandState } from "./DynamicIsland";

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

// The size each state draws: framer-motion's animated values until GAP-293,
// the island's own style since.
const size: Record<DynamicIslandState, Record<string, string>> = {
  compact: {
    width: "240px",
    height: "44px",
    borderRadius: "100px",
    maxWidth: "360px",
  },
  expanded: {
    width: "calc(100vw - 32px)",
    height: "160px",
    borderRadius: "32px",
    maxWidth: "360px",
  },
  minimal: {
    width: "56px",
    height: "56px",
    borderRadius: "100px",
    maxWidth: "360px",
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
});
