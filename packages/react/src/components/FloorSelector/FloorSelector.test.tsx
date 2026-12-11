import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as React from "react";
import { useState } from "react";
import { ChevronUp } from "@kozmos-ds/icons";
import { AnalyticsProvider } from "../../utils/analytics";
import { MapPopupRegionContext } from "../AdaptiveMapShell/map-popup-region";
import { FloorSelector } from "./FloorSelector";
import { afterEach, beforeEach, describe, it, expect, vi } from "vitest";

describe("FloorSelector", () => {
  // GAP-301: the stepper and the lists are opaque, as SwiftUI and Compose
  // draw them, with no blur of the map: they were white at 90% and 80% with a
  // 4px blur, glass outside the glass role.
  it.each(["compact-stepper", "vertical-list", "horizontal-list"] as const)(
    "draws %s on the opaque page surface with no blur",
    (variant) => {
      render(
        <FloorSelector
          floors={["2", "1", "g"]}
          selectedFloor="1"
          onFloorSelect={() => undefined}
          variant={variant}
          label="Floors"
        />,
      );
      const surface = screen.getByRole("group", { name: /Floors/ });
      expect(surface.className.split(/\s+/)).toContain("bg-background");
      expect(surface.className).not.toMatch(/backdrop-blur|bg-background\//);
    },
  );

  it("preserves an absent selection and cannot step until the host selects a supplied floor", () => {
    const onSelect = vi.fn();
    const floors = ["2", "1", "g"];
    const { rerender } = render(
      <FloorSelector
        floors={floors}
        selectedFloor="1"
        onFloorSelect={onSelect}
        variant="compact-stepper"
      />,
    );
    expect(screen.getByRole("button", { name: "Floor down" })).toBeEnabled();
    rerender(
      <FloorSelector
        floors={["2", "g"]}
        selectedFloor="1"
        onFloorSelect={onSelect}
        variant="compact-stepper"
      />,
    );
    expect(screen.getByText("1")).toBeVisible();
    for (const name of ["Floor up", "Floor down"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    expect(onSelect).not.toHaveBeenCalled();
    rerender(
      <FloorSelector
        floors={floors}
        selectedFloor="g"
        onFloorSelect={onSelect}
        variant="compact-stepper"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Floor up" }));
    expect(onSelect).toHaveBeenCalledWith("1");
  });
  it.each(["vertical-list", "horizontal-list", "collapsible"] as const)(
    "hides supplied counts by default in %s, visually and from assistive technology",
    async (variant) => {
      const { container } = render(
        <FloorSelector
          floors={[
            {
              id: "g",
              label: "Ground floor",
              shortLabel: "GF",
              resultCount: 7,
            },
          ]}
          selectedFloor="g"
          onFloorSelect={() => undefined}
          variant={variant}
        />,
      );
      if (variant === "collapsible")
        fireEvent.click(screen.getByRole("button", { name: "Ground floor" }));
      expect(screen.queryByRole("button", { name: /7 results/ })).toBeNull();
      expect(
        document.querySelector("[data-floor-selector-result-count]"),
      ).toBeNull();
      expect(container).not.toHaveTextContent("7");
    },
  );
  it("renders floors and handles selection", () => {
    const onSelect = vi.fn();
    render(
      <FloorSelector
        floors={["1", "2", "3"]}
        selectedFloor="1"
        onFloorSelect={onSelect}
      />,
    );

    expect(
      screen.getByRole("group", { name: "Floor selector" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "2" }));
    expect(onSelect).toHaveBeenCalledWith("2");
  });

  it("supports labelled horizontal floors and disabled options", () => {
    render(
      <FloorSelector
        floors={[
          { id: "g", label: "Ground floor", shortLabel: "GF" },
          { id: "1", label: "First floor", shortLabel: "1F", disabled: true },
        ]}
        selectedFloor="g"
        onFloorSelect={() => undefined}
        variant="horizontal-list"
      />,
    );

    expect(
      screen.getByRole("button", { name: "Ground floor" }),
    ).toHaveTextContent("GF");
    expect(screen.getByRole("button", { name: "First floor" })).toBeDisabled();
  });

  it("steps through available floors in compact mode", () => {
    const onSelect = vi.fn();
    render(
      <FloorSelector
        floors={[
          { id: "2", label: "Second floor", shortLabel: "2F" },
          { id: "1", label: "First floor", shortLabel: "1F", disabled: true },
          { id: "g", label: "Ground floor", shortLabel: "GF" },
        ]}
        selectedFloor="2"
        onFloorSelect={onSelect}
        variant="compact-stepper"
      />,
    );

    // Down from the second floor lands on the ground: the first is closed.
    expect(screen.getByRole("button", { name: "Floor up" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Floor down" }));
    expect(onSelect).toHaveBeenCalledWith("g");
  });

  it("calls the stepper's buttons Floor up and Floor down, as iOS and Android do", () => {
    // One pair of names on all three platforms. The previous level in list
    // order is on the up chevron, so a venue that lists its levels top first,
    // as the native tests do, goes up with "Floor up".
    const onSelect = vi.fn();
    render(
      <FloorSelector
        floors={[
          { id: "2", label: "Second floor", shortLabel: "2F" },
          { id: "1", label: "First floor", shortLabel: "1F" },
          { id: "g", label: "Ground floor", shortLabel: "GF" },
        ]}
        selectedFloor="1"
        onFloorSelect={onSelect}
        variant="compact-stepper"
      />,
    );

    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
    const [up, down] = buttons;
    expect(up).toHaveAccessibleName("Floor up");
    expect(down).toHaveAccessibleName("Floor down");
    // The name sits on the button that draws the up chevron.
    const chevronUp = render(<ChevronUp />)
      .container.querySelector("path")
      ?.getAttribute("d");
    expect(chevronUp).toBeTruthy();
    expect(up.querySelector("path")).toHaveAttribute("d", chevronUp);
    fireEvent.click(up);
    fireEvent.click(down);
    expect(onSelect.mock.calls).toEqual([["2"], ["g"]]);
  });

  it("lets the product name the stepper's two buttons", () => {
    render(
      <FloorSelector
        floors={["1", "2", "3"]}
        nextFloorLabel="Nächste Etage"
        onFloorSelect={() => undefined}
        previousFloorLabel="Vorherige Etage"
        selectedFloor="2"
        variant="compact-stepper"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Vorherige Etage" }),
    ).toBeVisible();
    expect(screen.getByRole("button", { name: "Nächste Etage" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Floor up" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Floor down" })).toBeNull();
  });

  it("marks the levels that hold results, and says how many", () => {
    // GAP-070. Only the hollow pins said the answer was upstairs, and only
    // once the map was looked at.
    render(
      <FloorSelector
        showResultCounts
        floors={[
          { id: "1", label: "Level 1", shortLabel: "1" },
          { id: "2", label: "Level 2", shortLabel: "2", resultCount: 3 },
          { id: "3", label: "Level 3", shortLabel: "3", resultCount: 0 },
        ]}
        onFloorSelect={() => undefined}
        resultCountLabel={(count) => `${count} Ergebnisse`}
        selectedFloor="1"
      />,
    );
    // The count joins the floor's own label, in the product's words.
    expect(
      screen.getByRole("button", { name: "Level 2, 3 Ergebnisse" }),
    ).toBeVisible();
    // Zero is not "unknown", and neither is marked: a level with no results
    // reads as itself.
    expect(screen.getByRole("button", { name: "Level 3" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Level 1" })).toBeVisible();
    // Said once, not twice: the marker is hidden from assistive technology.
    // Scoped to its own button: Level 3's short label is also "3", which is
    // exactly the collision a badge on a numbered control invites.
    const level2 = screen.getByRole("button", {
      name: "Level 2, 3 Ergebnisse",
    });
    expect(within(level2).getByText("3")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it("says one result in the singular until the product says otherwise", () => {
    // The default read "1 results". iOS and Android say "1 result".
    render(
      <FloorSelector
        showResultCounts
        floors={[
          { id: "1", label: "Level 1", shortLabel: "1", resultCount: 1 },
          { id: "2", label: "Level 2", shortLabel: "2", resultCount: 2 },
        ]}
        onFloorSelect={() => undefined}
        selectedFloor="1"
      />,
    );
    expect(
      screen.getByRole("button", { name: "Level 1, 1 result" }),
    ).toBeVisible();
    expect(
      screen.getByRole("button", { name: "Level 2, 2 results" }),
    ).toBeVisible();
  });

  it("marks and says only a count above zero", () => {
    // A negative count is no count: it was drawn as "-2" and said as
    // "-2 results". iOS and Android mark only a count above zero.
    render(
      <FloorSelector
        showResultCounts
        floors={[
          { id: "1", label: "Level 1", shortLabel: "1", resultCount: -2 },
          { id: "2", label: "Level 2", shortLabel: "2" },
        ]}
        onFloorSelect={() => undefined}
        selectedFloor="2"
      />,
    );
    const level1 = screen.getByRole("button", { name: "Level 1" });
    expect(within(level1).queryByText("-2")).toBeNull();
  });
});

// Row 79 (GAP-080): the SDK's level switcher, as Olcay's board draws it
// (decision 38). At rest one map-control tile showing the current level's
// short label; activated, it grows into a column of every level, top floor
// first (decision 29), the current one outlined; a choice, Escape or a tap
// outside closes it, handing focus back to the tile. The level the visitor is
// on carries a dot.
describe("FloorSelector collapsible", () => {
  const levels = [
    { id: "2", label: "Second floor", shortLabel: "2F" },
    { id: "1", label: "First floor", shortLabel: "1F" },
    { id: "g", label: "Ground floor", shortLabel: "GF" },
  ];

  function Controlled({
    onSelect,
    userFloor,
  }: {
    onSelect?: (floor: string) => void;
    userFloor?: string;
  }) {
    const [floor, setFloor] = useState("1");
    return (
      <FloorSelector
        floors={levels}
        onFloorSelect={(next) => {
          onSelect?.(next);
          setFloor(next);
        }}
        selectedFloor={floor}
        userFloor={userFloor}
        variant="collapsible"
      />
    );
  }

  /** The tile, found in its group: open, the column has a level of that name too. */
  const tileNamed = (name: string) =>
    within(screen.getByRole("group", { name: "Floor selector" })).getByRole(
      "button",
      { name },
    );

  /** Opens the column from the tile and returns both. */
  async function open(name = "First floor") {
    const tile = tileNamed(name);
    fireEvent.click(tile);
    const list = await screen.findByRole("dialog", { name: "Floor selector" });
    return { tile, list };
  }

  const dotsIn = (element: HTMLElement) =>
    element.querySelectorAll("[data-floor-selector-user-level]");

  it("rests as one map-control tile showing the current level's short label", () => {
    render(
      <FloorSelector
        floors={levels}
        onFloorSelect={() => undefined}
        selectedFloor="1"
        variant="collapsible"
      />,
    );
    const group = screen.getByRole("group", { name: "Floor selector" });
    const buttons = within(group).getAllByRole("button");
    // One tile, not a button per level.
    expect(buttons).toHaveLength(1);
    const [tile] = buttons;
    // Named by the level it is on, and closed.
    expect(tile).toHaveAccessibleName("First floor");
    expect(tile).toHaveAttribute("aria-expanded", "false");
    expect(tile).toHaveTextContent("1F");
    // Drawn by the map control itself, so it is styled as one.
    expect(tile).toHaveAttribute("data-presentation", "icon-only");
    // Middle floor: both availability indicators, but still just one button.
    expect(tile.querySelectorAll("[data-floor-direction]")).toHaveLength(2);
    expect(dotsIn(tile)).toHaveLength(0);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it.each([
    ["2", ["down"]],
    ["1", ["up", "down"]],
    ["g", ["up"]],
  ])(
    "shows available floor directions at %s without adding actions",
    (floor, directions) => {
      render(
        <FloorSelector
          floors={levels}
          selectedFloor={floor}
          onFloorSelect={() => undefined}
          variant="collapsible"
        />,
      );
      const tile = screen.getByRole("button");
      expect(
        Array.from(tile.querySelectorAll("[data-floor-direction]"), (node) =>
          node.getAttribute("data-floor-direction"),
        ),
      ).toEqual(directions);
      for (const indicator of tile.querySelectorAll("[data-floor-direction]")) {
        expect(indicator).toHaveAttribute("aria-hidden", "true");
      }
    },
  );

  it("shows no directions for a single floor or an unknown selection", () => {
    const { rerender } = render(
      <FloorSelector
        floors={[levels[1]]}
        selectedFloor="1"
        onFloorSelect={() => undefined}
        variant="collapsible"
      />,
    );
    expect(
      screen.getByRole("button").querySelectorAll("[data-floor-direction]"),
    ).toHaveLength(0);
    rerender(
      <FloorSelector
        floors={levels}
        selectedFloor="missing"
        onFloorSelect={() => undefined}
        variant="collapsible"
      />,
    );
    expect(
      screen.getByRole("button").querySelectorAll("[data-floor-direction]"),
    ).toHaveLength(0);
  });

  it("does not promise a direction whose remaining floors are disabled", () => {
    render(
      <FloorSelector
        floors={levels.map((floor) => ({
          ...floor,
          disabled: floor.id === "2",
        }))}
        selectedFloor="1"
        onFloorSelect={() => undefined}
        variant="collapsible"
      />,
    );
    expect(
      Array.from(
        screen.getByRole("button").querySelectorAll("[data-floor-direction]"),
        (node) => node.getAttribute("data-floor-direction"),
      ),
    ).toEqual(["down"]);
  });

  it("shows the full floor name on keyboard focus without creating another action", async () => {
    render(<Controlled />);
    const tile = tileNamed("First floor");
    act(() => tile.focus());
    // A visual hint: the bubble shows the name, but the tile already says it.
    expect((await screen.findAllByText("First floor")).length).toBeGreaterThan(
      0,
    );
    expect(tile).not.toHaveAttribute("aria-describedby");
    expect(tile).toHaveAccessibleDescription("");
    expect(
      within(
        screen.getByRole("group", { name: "Floor selector" }),
      ).getAllByRole("button"),
    ).toHaveLength(1);
  });

  it("never describes a level by the name it already has", async () => {
    render(<Controlled />);
    const { list } = await open();
    for (const row of within(list).getAllByRole("button")) {
      act(() => row.focus());
      expect(row).not.toHaveAttribute("aria-describedby");
      expect(row).toHaveAccessibleDescription("");
    }
  });

  it("grows into a column of every level, says it is open, and moves focus to the current level", async () => {
    render(<Controlled />);
    const { tile, list } = await open();
    expect(tile).toHaveAttribute("aria-expanded", "true");
    const rows = within(list).getAllByRole("button");
    // Top floor first, each level its short label, as the tile shows it.
    expect(rows.map((row) => row.getAttribute("aria-label"))).toEqual([
      "Second floor",
      "First floor",
      "Ground floor",
    ]);
    expect(rows.map((row) => row.textContent)).toEqual(["2F", "1F", "GF"]);
    expect(rows.map((row) => row.getAttribute("aria-pressed"))).toEqual([
      "false",
      "true",
      "false",
    ]);
    await waitFor(() => expect(rows[1]).toHaveFocus());
  });

  it("sizes the column's levels to the tile, so its bottom level lies over it whatever size the map control takes", async () => {
    // jsdom lays nothing out: the tile says it is 48 square, as the shared
    // map-control surface may make it.
    render(<Controlled />);
    const tile = tileNamed("First floor");
    Object.defineProperty(tile, "offsetWidth", {
      configurable: true,
      value: 48,
    });
    Object.defineProperty(tile, "offsetHeight", {
      configurable: true,
      value: 48,
    });
    fireEvent.click(tile);
    const list = await screen.findByRole("dialog", { name: "Floor selector" });
    for (const level of within(list).getAllByRole("button")) {
      expect(level).toHaveStyle({ height: "48px", minWidth: "48px" });
    }
  });

  it("closes after a choice, hands focus back to the tile, and the tile names the new level", async () => {
    const onSelect = vi.fn();
    render(<Controlled onSelect={onSelect} />);
    const { list } = await open();
    fireEvent.click(within(list).getByRole("button", { name: "Ground floor" }));
    expect(onSelect).toHaveBeenCalledWith("g");
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    // Focus lands on the tile, which is named by the level now shown: that is
    // how a screen reader hears the choice was made.
    const tile = tileNamed("Ground floor");
    expect(tile).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(tile).toHaveFocus());
  });

  it("closes on Escape without choosing, and hands focus back to the tile", async () => {
    const onSelect = vi.fn();
    render(<Controlled onSelect={onSelect} />);
    const { tile, list } = await open();
    await waitFor(() =>
      expect(
        within(list).getByRole("button", { name: "First floor" }),
      ).toHaveFocus(),
    );
    fireEvent.keyDown(document.activeElement as Element, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSelect).not.toHaveBeenCalled();
    expect(tile).toHaveAttribute("aria-expanded", "false");
    await waitFor(() => expect(tile).toHaveFocus());
  });

  it("closes on a tap outside, and hands focus back to the tile", async () => {
    const onSelect = vi.fn();
    render(
      <>
        <Controlled onSelect={onSelect} />
        <div data-testid="map" style={{ height: 200, width: 200 }} />
      </>,
    );
    const { tile } = await open();
    // Radix listens for a press outside from the tick after it opens, so the
    // press that opened it does not close it again.
    await new Promise((resolve) => setTimeout(resolve, 0));
    // A press, as a finger or a mouse makes one: Radix's Popover dismisses on
    // the click that ends a primary press outside it, not on its pointerdown.
    const map = screen.getByTestId("map");
    fireEvent.pointerDown(map);
    fireEvent.click(map);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(onSelect).not.toHaveBeenCalled();
    await waitFor(() => expect(tile).toHaveFocus());
  });

  it("leaves focus where a tap outside put it, on another control", async () => {
    // A visitor who taps the search field with the column open is typing
    // next, not choosing a level: taking focus back would close their
    // keyboard.
    render(
      <>
        <Controlled />
        <input aria-label="Search" />
      </>,
    );
    await open();
    await new Promise((resolve) => setTimeout(resolve, 0));
    const search = screen.getByRole("textbox", { name: "Search" });
    fireEvent.pointerDown(search);
    search.focus();
    fireEvent.click(search);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(search).toHaveFocus();
  });

  it("closes when the tile is activated again, as a screen reader can while the column covers it", async () => {
    render(<Controlled />);
    const { tile } = await open();
    fireEvent.click(tile);
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(tile).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the levels that hold results in the column, and not on the tile", async () => {
    render(
      <FloorSelector
        showResultCounts
        floors={[
          { ...levels[0], resultCount: 3 },
          { ...levels[1], resultCount: 1 },
          { ...levels[2], resultCount: 0 },
        ]}
        onFloorSelect={() => undefined}
        selectedFloor="1"
        variant="collapsible"
      />,
    );
    // The tile is the level in view: it marks nothing and says no count.
    const tile = tileNamed("First floor");
    expect(
      tile.querySelectorAll("[data-floor-selector-result-count]"),
    ).toHaveLength(0);
    const { list } = await open();
    const second = within(list).getByRole("button", {
      name: "Second floor, 3 results",
    });
    expect(within(second).getByText("3")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    within(list).getByRole("button", { name: "First floor, 1 result" });
    within(list).getByRole("button", { name: "Ground floor" });
  });

  it("lists a closed level but does not let it be chosen", async () => {
    render(
      <FloorSelector
        floors={[levels[0], { ...levels[1], disabled: true }, levels[2]]}
        onFloorSelect={() => undefined}
        selectedFloor="2"
        variant="collapsible"
      />,
    );
    const { list } = await open("Second floor");
    expect(
      within(list).getByRole("button", { name: "First floor" }),
    ).toBeDisabled();
  });

  it("reports the column opening, as iOS does", async () => {
    const dispatched = vi.fn();
    render(
      <AnalyticsProvider batchDelayMs={0} onDispatch={dispatched}>
        <Controlled />
      </AnalyticsProvider>,
    );
    await open();
    await waitFor(() =>
      expect(dispatched.mock.calls.flat(2)).toContainEqual(
        expect.objectContaining({
          component: "FloorSelector",
          eventName: "floor_selector_expanded",
          properties: { floor: "1" },
        }),
      ),
    );
  });

  // Decision 38: the level the visitor is on carries a dot, as the SDK's
  // switcher marks it, and assistive technology hears it with the level.
  describe("the visitor's level", () => {
    it("marks the visitor's level in the column whichever level is shown, and says so", async () => {
      render(<Controlled userFloor="g" />);
      const { list } = await open();
      const ground = within(list).getByRole("button", {
        name: "Ground floor, your level",
      });
      // Drawn once and said once: the dot itself is hidden.
      const [dot] = [...dotsIn(ground)];
      expect(dot).toBeTruthy();
      expect(dot).toHaveAttribute("aria-hidden", "true");
      // On that level only.
      expect(dotsIn(list)).toHaveLength(1);
      within(list).getByRole("button", { name: "First floor" });
    });

    it("marks the closed tile only while it shows the visitor's level", () => {
      const { rerender } = render(
        <FloorSelector
          floors={levels}
          onFloorSelect={() => undefined}
          selectedFloor="1"
          userFloor="g"
          variant="collapsible"
        />,
      );
      // The tile shows the first floor; the visitor is on the ground.
      const tile = tileNamed("First floor");
      expect(dotsIn(tile)).toHaveLength(0);
      rerender(
        <FloorSelector
          floors={levels}
          onFloorSelect={() => undefined}
          selectedFloor="g"
          userFloor="g"
          variant="collapsible"
        />,
      );
      const onTheirLevel = tileNamed("Ground floor, your level");
      expect(dotsIn(onTheirLevel)).toHaveLength(1);
    });

    it("draws no dot and says nothing without the visitor's level", async () => {
      render(<Controlled />);
      const { list } = await open();
      expect(dotsIn(document.body)).toHaveLength(0);
      expect(
        within(list)
          .getAllByRole("button")
          .map((row) => row.getAttribute("aria-label")),
      ).toEqual(["Second floor", "First floor", "Ground floor"]);
    });

    it("says the visitor's level in the product's words", () => {
      render(
        <FloorSelector
          floors={levels}
          onFloorSelect={() => undefined}
          selectedFloor="1"
          userFloor="1"
          userFloorLabel="Ihre Ebene"
          variant="collapsible"
        />,
      );
      tileNamed("First floor, Ihre Ebene");
    });

    it("keeps the dot and a result count apart on one level", async () => {
      // The dot takes the level's top trailing corner, as on the SDK's board;
      // the count moves to its bottom trailing corner in this column, so
      // neither covers the other.
      render(
        <FloorSelector
          showResultCounts
          floors={[{ ...levels[0], resultCount: 3 }, levels[1], levels[2]]}
          onFloorSelect={() => undefined}
          selectedFloor="1"
          userFloor="2"
          variant="collapsible"
        />,
      );
      const { list } = await open();
      const second = within(list).getByRole("button", {
        name: "Second floor, your level, 3 results",
      });
      const [dot] = [...dotsIn(second)];
      const count = second.querySelector("[data-floor-selector-result-count]");
      expect(dot).toHaveClass("top-1");
      expect(count).toHaveClass("bottom-0.5");
      expect(count).not.toHaveClass("top-0.5");
    });
  });
});

describe("FloorSelector collapsible: a prop change shows in the commit it arrives in", () => {
  const levels = [
    { id: "2", label: "Second floor", shortLabel: "2F" },
    { id: "1", label: "First floor", shortLabel: "1F" },
    { id: "g", label: "Ground floor", shortLabel: "GF" },
  ];
  // The host's layout effect reads the DOM of each commit it makes, after
  // React has written it and before any effect of the selector's own can
  // correct it.
  const useCommitEffect =
    typeof window === "undefined" ? React.useEffect : React.useLayoutEffect;
  const noRoom = {
    boundary: null,
    available: false,
    focusFallback: () => undefined,
  };

  describe.each([
    ["outside StrictMode", undefined],
    ["under StrictMode", React.StrictMode],
  ] as const)("%s", (_, wrapper) => {
    it.each([
      ["its levels are gone", { floors: [] }],
      ["the map has no room for it", { region: noRoom }],
    ] as const)(
      "closes the column in the commit where %s, and leaves it closed",
      async (_, change) => {
        const commits: { expanded?: string | null; column: string }[] = [];
        function Host({
          floors = levels,
          region = null,
        }: {
          floors?: readonly (typeof levels)[number][];
          region?: typeof noRoom | null;
        }) {
          useCommitEffect(() => {
            const column = document.querySelector('[role="dialog"]');
            commits.push({
              expanded: document
                .querySelector('[aria-haspopup="dialog"]')
                ?.getAttribute("aria-expanded"),
              // Radix keeps a closing column in the DOM, marked closed, for
              // the commit that closes it.
              column: column?.getAttribute("data-state") ?? "gone",
            });
          });
          return (
            <MapPopupRegionContext.Provider value={region}>
              <FloorSelector
                floors={[...floors]}
                onFloorSelect={() => undefined}
                selectedFloor="1"
                variant="collapsible"
              />
            </MapPopupRegionContext.Provider>
          );
        }
        const { rerender } = render(<Host />, { wrapper });
        fireEvent.click(screen.getByRole("button", { name: "First floor" }));
        await screen.findByRole("dialog", { name: "Floor selector" });

        commits.length = 0;
        rerender(<Host {...change} />);
        expect(commits.length).toBeGreaterThan(0);
        for (const commit of commits)
          expect(commit).toEqual({
            expanded: "false",
            column: expect.stringMatching(/^(closed|gone)$/),
          });
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

        // Back as it was, the column waits for the visitor to open it.
        rerender(<Host />);
        expect(
          screen.getByRole("button", { name: "First floor" }),
        ).toHaveAttribute("aria-expanded", "false");
        expect(screen.queryByRole("dialog")).toBeNull();
      },
    );
  });
});

describe("FloorSelector collapsible: GAP-233", () => {
  const levels = [
    { id: "2", label: "Second floor", shortLabel: "2F" },
    { id: "1", label: "First floor", shortLabel: "1F" },
    { id: "g", label: "Ground floor", shortLabel: "GF" },
  ];

  describe("a closing column", () => {
    // jsdom runs no animation, so Radix would unmount the column in the
    // commit that closes it. A stylesheet that names an exit animation keeps
    // it mounted, marked closed, until its animationend: the window a tap or
    // a key could land in. Radix's Presence reads that animation from the
    // style declaration it took as the column mounted, which a browser keeps
    // live; jsdom's is a snapshot, so each read here is a fresh one.
    let sheet: HTMLStyleElement;
    beforeEach(() => {
      const computed = window.getComputedStyle.bind(window);
      vi.spyOn(window, "getComputedStyle").mockImplementation(
        (element, pseudo) =>
          new Proxy({} as CSSStyleDeclaration, {
            get: (_, name) => {
              const live = computed(element, pseudo);
              const value = Reflect.get(live, name);
              return typeof value === "function" ? value.bind(live) : value;
            },
          }),
      );
      sheet = document.createElement("style");
      sheet.textContent =
        ".kozmos-floor-selector-list[data-state='open'] { animation-name: enter; }" +
        ".kozmos-floor-selector-list[data-state='closed'] { animation-name: exit; }";
      document.head.append(sheet);
    });
    afterEach(() => {
      sheet.remove();
      vi.restoreAllMocks();
    });

    function Controlled({ onSelect }: { onSelect: (floor: string) => void }) {
      const [floor, setFloor] = useState("1");
      return (
        <FloorSelector
          floors={levels}
          onFloorSelect={(next) => {
            onSelect(next);
            setFloor(next);
          }}
          selectedFloor={floor}
          variant="collapsible"
        />
      );
    }

    async function openAndCloseOnEscape(onSelect: (floor: string) => void) {
      render(<Controlled onSelect={onSelect} />);
      fireEvent.click(screen.getByRole("button", { name: "First floor" }));
      const column = await screen.findByRole("dialog", {
        name: "Floor selector",
      });
      const first = within(column).getByRole("button", {
        name: "First floor",
      });
      await waitFor(() => expect(first).toHaveFocus());
      fireEvent.keyDown(first, { key: "Escape" });
      // Still drawn, playing its exit animation.
      expect(column).toHaveAttribute("data-state", "closed");
      expect(column).toBeInTheDocument();
      return column;
    }

    it("takes no pointer, and a tap on a level as it closes chooses nothing", async () => {
      const onSelect = vi.fn();
      const column = await openAndCloseOnEscape(onSelect);
      expect(column).toHaveStyle({ pointerEvents: "none" });
      // Inert, so assistive technology neither reads nor acts on it.
      expect(column).toHaveAttribute("inert");
      fireEvent.click(
        within(column).getByRole("button", { name: "Ground floor" }),
      );
      expect(onSelect).not.toHaveBeenCalled();
    });

    it("hands focus to the tile as it starts to close, never to the page, and a level a key still reaches chooses nothing", async () => {
      const onSelect = vi.fn();
      const column = await openAndCloseOnEscape(onSelect);
      const tile = within(
        screen.getByRole("group", { name: "Floor selector" }),
      ).getByRole("button", { name: "First floor" });
      // In the commit that closes it, before inert would blur the level.
      expect(tile).toHaveFocus();
      // A button activated from the keyboard is clicked.
      const level = within(column).getByRole("button", {
        name: "First floor",
      });
      fireEvent.keyDown(level, { key: "Enter" });
      fireEvent.click(level);
      fireEvent.keyDown(level, { key: " " });
      fireEvent.click(level);
      expect(onSelect).not.toHaveBeenCalled();
      // The exit animation ends; jsdom's events carry no animationName.
      const end = new Event("animationend");
      Object.defineProperty(end, "animationName", { value: "exit" });
      act(() => {
        column.dispatchEvent(end);
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(tile).toHaveFocus();
    });

    it("opened again before it is gone, it takes the pointer, is no longer inert, and focus goes to the current level", async () => {
      const onSelect = vi.fn();
      const column = await openAndCloseOnEscape(onSelect);
      expect(column).toHaveAttribute("inert");
      // Enter on the tile again: it has focus, and is clicked.
      const tile = within(
        screen.getByRole("group", { name: "Floor selector" }),
      ).getByRole("button", { name: "First floor" });
      act(() => tile.focus());
      fireEvent.click(tile);
      expect(column).toHaveAttribute("data-state", "open");
      expect(column).not.toHaveAttribute("inert");
      expect(column.style.pointerEvents).toBe("");
      // Focus goes where an opening puts it: the current level.
      expect(
        within(column).getByRole("button", { name: "First floor" }),
      ).toHaveFocus();
      fireEvent.click(
        within(column).getByRole("button", { name: "Ground floor" }),
      );
      expect(onSelect).toHaveBeenCalledWith("g");
    });

    it("an open column takes the pointer and chooses as before", async () => {
      const onSelect = vi.fn();
      render(<Controlled onSelect={onSelect} />);
      fireEvent.click(screen.getByRole("button", { name: "First floor" }));
      const column = await screen.findByRole("dialog", {
        name: "Floor selector",
      });
      expect(column.style.pointerEvents).toBe("");
      fireEvent.click(
        within(column).getByRole("button", { name: "Ground floor" }),
      );
      expect(onSelect).toHaveBeenCalledTimes(1);
      expect(onSelect).toHaveBeenCalledWith("g");
    });
  });

  describe("a reopened column's first commit", () => {
    // jsdom lays nothing out: the list overflows when the test says so.
    let overflows = false;
    beforeEach(() => {
      overflows = false;
      vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.classList.contains("kozmos-floor-selector-scroll") &&
            overflows
            ? 400
            : 0;
        },
      );
      vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockImplementation(
        function (this: HTMLElement) {
          return this.classList.contains("kozmos-floor-selector-scroll")
            ? 200
            : 0;
        },
      );
    });
    afterEach(() => vi.restoreAllMocks());

    // A Profiler is told of every commit in the selector's tree, its own
    // state's included, after React has written the DOM and before the
    // browser paints it: it reads each commit as it is drawn.
    type Commit = {
      open: boolean;
      scrollable: string | null;
      bar: string | null;
    };
    function Host({
      floors,
      commits,
    }: {
      floors: readonly (typeof levels)[number][];
      commits: Commit[];
    }) {
      return (
        <React.Profiler
          id="floor-selector"
          onRender={() => {
            const column = document.querySelector('[role="dialog"]');
            if (column?.getAttribute("data-state") !== "open") return;
            commits.push({
              open: true,
              scrollable: column.getAttribute("data-scrollable"),
              bar:
                column
                  .querySelector(".kozmos-floor-selector-scroll")
                  ?.getAttribute("data-kozmos-scrollbar") ?? null,
            });
          }}
        >
          <FloorSelector
            floors={[...floors]}
            onFloorSelect={() => undefined}
            selectedFloor="1"
            variant="collapsible"
          />
        </React.Profiler>
      );
    }

    async function openColumn() {
      fireEvent.click(screen.getByRole("button", { name: "First floor" }));
      return screen.findByRole("dialog", { name: "Floor selector" });
    }
    async function closeColumn(column: HTMLElement) {
      fireEvent.keyDown(column, { key: "Escape" });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    }

    it("does not draw the last opening's scroll affordance when the list no longer overflows", async () => {
      const commits: Commit[] = [];
      const many = [
        ...levels,
        ...["b1", "b2", "b3", "b4", "b5"].map((id) => ({
          id,
          label: id,
          shortLabel: id,
        })),
      ];
      overflows = true;
      const { rerender } = render(<Host floors={many} commits={commits} />);
      let column = await openColumn();
      await waitFor(() =>
        expect(column).toHaveAttribute("data-scrollable", "true"),
      );
      await closeColumn(column);

      // Fewer levels between the openings: this list fits.
      overflows = false;
      rerender(<Host floors={levels} commits={commits} />);
      commits.length = 0;
      column = await openColumn();
      expect(commits[0]).toEqual({ open: true, scrollable: null, bar: null });
      for (const commit of commits)
        expect(commit).toEqual({ open: true, scrollable: null, bar: null });
      expect(column).not.toHaveAttribute("data-scrollable");
    });

    it("measures its own opening when the list overflows now and did not before", async () => {
      const commits: Commit[] = [];
      const { rerender } = render(<Host floors={levels} commits={commits} />);
      let column = await openColumn();
      expect(column).not.toHaveAttribute("data-scrollable");
      await closeColumn(column);

      overflows = true;
      rerender(<Host floors={levels} commits={commits} />);
      commits.length = 0;
      column = await openColumn();
      // Unplaced, the column has no height to overflow: its first commit
      // draws no scroll affordance, and its measure then draws its own.
      expect(commits[0]).toEqual({ open: true, scrollable: null, bar: null });
      await waitFor(() =>
        expect(column).toHaveAttribute("data-scrollable", "true"),
      );
    });

    it("keeps the scroll affordance while the column plays its exit animation", async () => {
      const sheet = document.createElement("style");
      sheet.textContent =
        ".kozmos-floor-selector-list[data-state='open'] { animation-name: enter; }" +
        ".kozmos-floor-selector-list[data-state='closed'] { animation-name: exit; }";
      document.head.append(sheet);
      try {
        overflows = true;
        render(<Host floors={levels} commits={[]} />);
        const column = await openColumn();
        await waitFor(() =>
          expect(column).toHaveAttribute("data-scrollable", "true"),
        );
        fireEvent.keyDown(column, { key: "Escape" });
        expect(column).toHaveAttribute("data-state", "closed");
        // A list that stopped scrolling mid-exit would jump to its top.
        expect(column).toHaveAttribute("data-scrollable", "true");
      } finally {
        sheet.remove();
      }
    });
  });
});
