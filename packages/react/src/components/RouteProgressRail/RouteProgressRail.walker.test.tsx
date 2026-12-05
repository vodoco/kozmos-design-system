import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { RouteProgressRail } from "./RouteProgressRail";
import { railWaypoints } from "./waypoints";

// Decision 237 (3 Dec 2026): the next waypoint with its symbol, the rest
// ahead as points, none passed, no destination on the bar, and the visitor
// as a marker over them: a walking figure whose walk cycle turns only while
// they move, or the wheelchair, still.
const escalator = {
  id: "escalator",
  position: 0.3,
  type: "escalator-up" as const,
  label: "Escalator to Level 1",
};
const lift = {
  id: "lift",
  position: 0.6,
  type: "lift-up" as const,
  label: "Lift to Level 2",
};
const ramp = {
  id: "ramp",
  position: 0.8,
  type: "ramp-up" as const,
  label: "Ramp up",
};
const arrive = {
  id: "arrive",
  position: 1,
  type: "destination" as const,
  label: "Gate 12",
};
const route = {
  type: "walking" as const,
  label: "Journey",
  activeLeg: { start: 0, end: 0.3 },
  waypoints: [escalator, lift, ramp, arrive],
};
const drawn = (container: HTMLElement) => ({
  symbols: [...container.querySelectorAll(".kozmos-route-track-waypoint")].map(
    (n) => n.getAttribute("data-waypoint-id"),
  ),
  points: [...container.querySelectorAll(".kozmos-route-track-point")].map(
    (n) => n.getAttribute("data-waypoint-id"),
  ),
});

describe("the route rail's waypoints and marker (decision 237)", () => {
  afterEach(() => vi.useRealTimers());

  it("draws the next waypoint as its symbol and the rest ahead as points, with no destination on the bar", () => {
    const { container } = render(
      <RouteProgressRail {...route} progress={0.1} />,
    );
    expect(drawn(container)).toEqual({
      symbols: ["escalator"],
      points: ["lift", "ramp"],
    });
  });

  it("drops a waypoint once it is passed, and the next one takes the symbol", () => {
    const { container } = render(
      <RouteProgressRail
        {...route}
        activeLeg={{ start: 0.3, end: 0.6 }}
        progress={0.45}
      />,
    );
    expect(drawn(container)).toEqual({ symbols: ["lift"], points: ["ramp"] });
  });

  it("keeps the waypoint the visitor is at, under the marker", () => {
    const { container } = render(
      <RouteProgressRail {...route} progress={0.3} />,
    );
    expect(drawn(container).symbols).toEqual(["escalator"]);
    const marker = container.querySelector<HTMLElement>(
      ".kozmos-route-track-location",
    )!;
    const symbol = container.querySelector<HTMLElement>(
      ".kozmos-route-track-waypoint",
    )!;
    // Drawn after the symbol, so over it (and z-index 2 over 1 in owned CSS).
    expect(
      symbol.compareDocumentPosition(marker) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("still describes every waypoint, the destination and passed ones included", () => {
    const { getByRole } = render(
      <RouteProgressRail
        {...route}
        activeLeg={{ start: 0.3, end: 0.6 }}
        progress={0.45}
      />,
    );
    expect(getByRole("progressbar")).toHaveAccessibleDescription(
      "Escalator to Level 1; Lift to Level 2; Ramp up; Gate 12",
    );
  });

  it("takes the host's active waypoint as the next one when it is still ahead", () => {
    expect(railWaypoints([escalator, lift], 0.1, "lift").next?.id).toBe("lift");
    expect(railWaypoints([escalator, lift], 0.4, "escalator").next?.id).toBe(
      "lift",
    );
    expect(railWaypoints([escalator, lift], null).next?.id).toBe("escalator");
    // The bar's ends are plain dots: nothing at the start or the end is drawn.
    const start = { ...escalator, id: "start", position: 0 };
    expect(railWaypoints([start, lift, arrive], 0).next?.id).toBe("lift");
    expect(railWaypoints([start, lift, arrive], 0).rest).toEqual([]);
  });

  it("measures its width only for the step form, which thins its waypoints by it", () => {
    const observe = vi.fn();
    const Observer = vi.fn(function (this: {
      observe: typeof observe;
      disconnect: () => void;
    }) {
      this.observe = observe;
      this.disconnect = () => {};
    });
    vi.stubGlobal("ResizeObserver", Observer);
    try {
      const { rerender } = render(
        <RouteProgressRail {...route} progress={0.1} />,
      );
      expect(observe).not.toHaveBeenCalled();
      rerender(
        <RouteProgressRail {...route} activeLeg={undefined} progress={0.1} />,
      );
      expect(observe).toHaveBeenCalledTimes(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("with no position, counts the waypoints up to the active leg's start as passed", () => {
    const stairs = { ...escalator, id: "stairs", position: 0.2 };
    const at = { ...escalator, position: 0.45 };
    const later = { ...lift, position: 0.65 };
    const unknown = railWaypoints([stairs, at, later], null, undefined, 0.2);
    expect(unknown.next?.id).toBe("escalator");
    expect(unknown.rest.map((p) => p.id)).toEqual(["lift"]);
    // A known position keeps its own rule, and no leg leaves everything ahead.
    expect(
      railWaypoints([stairs, at, later], 0.2, undefined, 0.2).next?.id,
    ).toBe("stairs");
    expect(railWaypoints([stairs, at, later], null).next?.id).toBe("stairs");
    const { container } = render(
      <RouteProgressRail
        {...route}
        waypoints={[stairs, at, later]}
        activeLeg={{ start: 0.2, end: 0.45 }}
        progress={null}
      />,
    );
    expect(
      container.querySelectorAll(".kozmos-route-track-point"),
    ).toHaveLength(1);
  });

  it("draws the walking figure's eight frames, or the wheelchair alone in step-free", () => {
    const { container, rerender } = render(
      <RouteProgressRail {...route} progress={0.1} />,
    );
    expect(
      container.querySelectorAll(".kozmos-route-track-walk-strip > svg"),
    ).toHaveLength(8);
    rerender(
      <RouteProgressRail {...route} progress={0.1} traveller="wheelchair" />,
    );
    expect(container.querySelector(".kozmos-route-track-walk")).toBeNull();
    expect(
      container.querySelector(".kozmos-route-track-figure"),
    ).not.toBeNull();
  });

  it("walks only while the position moves, and stands still a moment after it stops", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(
      <RouteProgressRail {...route} progress={0.1} motion="directional" />,
    );
    const marker = () =>
      container.querySelector(".kozmos-route-track-location")!;
    expect(marker()).not.toHaveAttribute("data-moving");
    rerender(
      <RouteProgressRail {...route} progress={0.12} motion="directional" />,
    );
    expect(marker()).toHaveAttribute("data-moving");
    act(() => vi.advanceTimersByTime(1300));
    expect(marker()).not.toHaveAttribute("data-moving");
  });

  it("stops walking when guidance pauses mid-walk, and does not walk again on resume until it moves", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(
      <RouteProgressRail {...route} progress={0.1} motion="directional" />,
    );
    const marker = () =>
      container.querySelector(".kozmos-route-track-location")!;
    rerender(
      <RouteProgressRail {...route} progress={0.12} motion="directional" />,
    );
    expect(marker()).toHaveAttribute("data-moving");
    rerender(<RouteProgressRail {...route} progress={0.12} motion="none" />);
    expect(marker()).not.toHaveAttribute("data-moving");
    act(() => vi.advanceTimersByTime(5000));
    expect(marker()).not.toHaveAttribute("data-moving");
    rerender(
      <RouteProgressRail {...route} progress={0.12} motion="directional" />,
    );
    expect(marker()).not.toHaveAttribute("data-moving");
  });

  it("never walks when guidance is paused, the rail is static, or in step-free", () => {
    vi.useFakeTimers();
    for (const props of [
      { motion: "none" as const },
      { motion: "directional" as const, traveller: "wheelchair" as const },
    ]) {
      const { container, rerender, unmount } = render(
        <RouteProgressRail {...route} {...props} progress={0.1} />,
      );
      rerender(<RouteProgressRail {...route} {...props} progress={0.12} />);
      expect(
        container.querySelector(".kozmos-route-track-location"),
      ).not.toHaveAttribute("data-moving");
      unmount();
    }
  });
});
