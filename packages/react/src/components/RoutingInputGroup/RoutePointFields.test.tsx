import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import React from "react";
import { describe, expect, it, vi } from "vitest";
import { AnalyticsProvider } from "../../utils/analytics";
import { RoutingInputGroup } from "./RoutingInputGroup";
import type { RoutingInputGroupProps } from "./RoutingInputGroup";
import {
  heldRoute,
  placesFor,
  routeActions,
  type HeldRoute,
} from "./RoutingInputGroup.fixtures";

/** An app that holds the route, and tells the test what it was asked. */
function App({
  start,
  asked = vi.fn(),
  ...props
}: { start: HeldRoute; asked?: (...words: unknown[]) => void } & Partial<
  Omit<RoutingInputGroupProps, "ref">
>) {
  const [route, setRoute] = React.useState(start);
  const on =
    <Args extends unknown[]>(
      name: string,
      act: (held: HeldRoute, ...args: Args) => HeldRoute,
    ) =>
    (...args: Args) => {
      asked(name, ...args);
      setRoute((held) => act(held, ...args));
    };
  return (
    <RoutingInputGroup
      points={route.points}
      onEditPoint={on("edit", routeActions.edit)}
      editingPointId={route.editing}
      query={route.query}
      onPointChange={on("type", (held, _: string, words: string) =>
        routeActions.type(held, words),
      )}
      options={placesFor(route)}
      onSelectPlace={on("choose", (held, id, place) =>
        routeActions.choose(held, id, place.value),
      )}
      onCancelEdit={on("cancel", routeActions.cancel)}
      onSwap={on("swap", routeActions.swap)}
      onAddPoint={on("add", routeActions.add)}
      onRemovePoint={on("remove", routeActions.remove)}
      onMovePoint={on("move", routeActions.move)}
      {...props}
    />
  );
}

const button = (name: string | RegExp) => screen.getByRole("button", { name });
/** The places, as they stand from the start to the end. */
const order = () =>
  screen
    .getAllByRole("listitem")
    .map(
      (row) =>
        within(row).getAllByRole("button")[0].getAttribute("aria-label")!,
    );

describe("RoutingInputGroup with each point a place (decision 345)", () => {
  it("draws each point as a button named by its end, its place and where that is", () => {
    render(<App start={heldRoute()} />);
    expect(order()).toEqual([
      "From, Door 6, Ground floor",
      "To, Dining Hall, Level 2",
    ]);
    expect(screen.getByText("From · Ground floor")).toBeVisible();
    expect(screen.queryByRole("combobox")).toBeNull();
    // Two points: nothing to take out, and the swap moves them.
    expect(screen.queryByRole("button", { name: /^(Remove|Move)/ })).toBeNull();
    expect(button("Swap route points")).toBeVisible();
    expect(button("Add a stop")).toHaveTextContent("Add a stop");
  });

  it("numbers the stops once there are two, and lets the app name a point", () => {
    const { rerender } = render(<App start={heldRoute("coffee")} />);
    expect(order()[1]).toBe("Stop, Coffee, Ground floor");
    rerender(<App key="two" start={heldRoute("coffee", "library")} />);
    expect(order().map((name) => name.split(",")[0])).toEqual([
      "From",
      "Stop 1",
      "Stop 2",
      "To",
    ]);
    rerender(
      <App
        key="words"
        start={heldRoute("coffee")}
        pointLabel={(index, count) => `${index + 1}/${count}`}
      />,
    );
    expect(order()[1]).toBe("2/3, Coffee, Ground floor");
  });

  it("swaps two points, and has no swap with a stop", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute()} asked={asked} />);
    await userEvent.click(button("Swap route points"));
    expect(asked).toHaveBeenLastCalledWith("swap");
    expect(order()[0]).toBe("From, Dining Hall, Level 2");
    await userEvent.click(button("Add a stop"));
    await userEvent.keyboard("{ArrowDown}{Enter}");
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.queryByRole("button", { name: /Swap/ })).toBeNull();
  });

  it("starts each search with no place picked, whatever the last one had", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute()} asked={asked} />);
    const search = (name: string) => screen.getByRole("combobox", { name });
    // Another point's search, and then the same point's again.
    await userEvent.click(button("Add a stop"));
    await userEvent.keyboard("{ArrowDown}{Escape}");
    for (const [open, name] of [
      ["Add a stop", "Stop"],
      [/^From/, "From"],
      [/^From/, "From"],
    ] as const) {
      await userEvent.click(button(open));
      expect(search(name)).not.toHaveAttribute("aria-activedescendant");
      await userEvent.keyboard("{Enter}");
      expect(asked).not.toHaveBeenCalledWith(
        "choose",
        expect.anything(),
        expect.anything(),
      );
      await userEvent.keyboard("{ArrowDown}");
      expect(search(name)).toHaveAttribute("aria-activedescendant");
      // Words typed and taken out again are a search of their own too.
      await userEvent.keyboard("zz{Backspace}{Backspace}");
      expect(search(name)).not.toHaveAttribute("aria-activedescendant");
      await userEvent.keyboard("{ArrowDown}{Escape}");
    }
  });

  it("adds a stop as a field being typed in, offering what is on the way", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute()} asked={asked} />);
    await userEvent.click(button("Add a stop"));
    const field = screen.getByRole("combobox", { name: "Stop" });
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("placeholder", "Search for a stop");
    expect(field).toHaveAttribute("aria-expanded", "true");
    const places = screen.getByRole("listbox");
    expect(field).toHaveAttribute("aria-controls", places.id);
    expect(
      within(places).getByRole("group", { name: "On your way" }),
    ).toBeVisible();
    expect(
      within(places)
        .getAllByRole("option")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringMatching(/Coffee.*Ground floor.*\+1 min/),
      expect.stringMatching(/Pharmacy.*Ground floor.*\+2 min/),
      expect.stringMatching(/Library.*Level 2.*\+3 min/),
    ]);
    // What is on the way is offered, not picked: Enter chooses nothing yet.
    expect(field).not.toHaveAttribute("aria-activedescendant");
    await userEvent.keyboard("{Enter}");
    expect(asked).toHaveBeenLastCalledWith("add");

    await userEvent.keyboard("{ArrowDown}{ArrowDown}");
    expect(field.getAttribute("aria-activedescendant")).toBe(
      screen.getByRole("option", { name: /Pharmacy/ }).id,
    );
    await userEvent.keyboard("{Enter}");
    expect(asked).toHaveBeenLastCalledWith(
      "choose",
      "stop-1",
      expect.objectContaining({ value: "pharmacy" }),
    );
    expect(order()[1]).toBe("Stop, Pharmacy, Ground floor");
    expect(button("Stop, Pharmacy, Ground floor")).toHaveFocus();
  });

  it("picks the first place found with Enter once words are typed", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute()} asked={asked} />);
    await userEvent.click(button(/^To/));
    expect(asked).toHaveBeenLastCalledWith("edit", "to");
    const field = screen.getByRole("combobox", { name: "To" });
    await userEvent.type(field, "lect");
    expect(asked).toHaveBeenLastCalledWith("type", "to", "lect");
    expect(field).toHaveValue("lect");
    await userEvent.keyboard("{Enter}");
    expect(button("To, Lecture theatre, Level 1")).toHaveFocus();
  });

  it("chooses a place by a press", async () => {
    render(<App start={heldRoute()} />);
    await userEvent.click(button("Add a stop"));
    await userEvent.click(screen.getByRole("option", { name: /Library/ }));
    expect(button("Stop, Library, Level 2")).toHaveFocus();
    expect(screen.queryByRole("listbox")).toBeNull();
  });

  it("takes the new stop away with Cancel and with Escape, and gives the focus back", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute()} asked={asked} />);
    await userEvent.click(button("Add a stop"));
    await userEvent.click(button("Cancel Stop"));
    expect(asked).toHaveBeenLastCalledWith("cancel", "stop-1");
    expect(order()).toHaveLength(2);
    expect(button("Add a stop")).toHaveFocus();
    await userEvent.keyboard("{Enter}{Escape}");
    expect(asked).toHaveBeenLastCalledWith("cancel", "stop-1");
    expect(button("Add a stop")).toHaveFocus();
  });

  it("keeps the place when its change is given up", async () => {
    render(<App start={heldRoute()} />);
    await userEvent.click(button(/^From/));
    await userEvent.keyboard("lib{Escape}");
    expect(button("From, Door 6, Ground floor")).toHaveFocus();
  });

  it("gives up one search as another point is pressed", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute()} asked={asked} />);
    await userEvent.click(button("Add a stop"));
    await userEvent.click(button(/^To/));
    expect(asked.mock.calls.slice(-2)).toEqual([
      ["cancel", "stop-1"],
      ["edit", "to"],
    ]);
    expect(screen.getByRole("combobox", { name: "To" })).toHaveFocus();
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });

  it("holds only the search while a place is looked for", () => {
    render(<App start={routeActions.add(heldRoute("coffee"))} />);
    expect(
      screen.queryByRole("button", { name: /^(Swap|Add|Remove|Move)/ }),
    ).toBeNull();
    // It opened with the page, so it took no focus.
    expect(screen.getByRole("combobox")).not.toHaveFocus();
  });

  it("says what the search has to say", () => {
    const { rerender } = render(
      <App start={routeActions.add(heldRoute())} options={[]} />,
    );
    expect(screen.getByRole("combobox")).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    expect(screen.queryByRole("listbox")).toBeNull();
    rerender(
      <App
        start={routeActions.add(heldRoute())}
        options={[]}
        statusText="No place has that name."
      />,
    );
    expect(
      screen.getByText("No place has that name.").closest('[role="status"]'),
    ).not.toBeNull();
  });

  it("takes a stop out, never an end, and passes the focus on", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute("coffee", "library")} asked={asked} />);
    expect(
      screen
        .getAllByRole("button", { name: /^Remove/ })
        .map((one) => one.getAttribute("aria-label")),
    ).toEqual(["Remove Coffee", "Remove Library"]);
    await userEvent.click(button("Remove Coffee"));
    expect(asked).toHaveBeenLastCalledWith("remove", "stop-1");
    expect(button("Stop, Library, Level 2")).toHaveFocus();
  });

  it("moves a point by the arrows on its handle, and says where it is", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute("coffee", "library")} asked={asked} />);
    button("Move Coffee").focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(asked).toHaveBeenLastCalledWith("move", "stop-1", 2);
    expect(order().map((name) => name.split(", ")[1])).toEqual([
      "Door 6",
      "Library",
      "Coffee",
      "Dining Hall",
    ]);
    expect(button("Move Coffee")).toHaveFocus();
    expect(screen.getByText("Coffee moved to 3 of 4")).toHaveAttribute(
      "role",
      "status",
    );
    await userEvent.keyboard("{ArrowDown}");
    expect(order()[3]).toBe("To, Coffee, Ground floor");
    asked.mockClear();
    await userEvent.keyboard("{ArrowDown}");
    expect(asked).not.toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Move up" })).toBeNull();
  });

  it("moves a point step by step after a press on its handle, without a drag", async () => {
    const asked = vi.fn();
    render(<App start={heldRoute("coffee", "library")} asked={asked} />);
    await userEvent.click(button("Move Coffee"));
    expect(screen.getByRole("group", { name: "Move Coffee" })).toContainElement(
      button("Move up"),
    );
    expect(button("Move up")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Remove Coffee" })).toBeNull();
    await userEvent.click(button("Move down"));
    expect(asked).toHaveBeenLastCalledWith("move", "stop-1", 2);
    expect(button("Move down")).toHaveFocus();
    await userEvent.click(button("Move down"));
    expect(asked).toHaveBeenLastCalledWith("move", "stop-1", 3);
    // It is the last: there is one way left to go, and the focus is on it.
    expect(screen.queryByRole("button", { name: "Move down" })).toBeNull();
    expect(button("Move up")).toHaveFocus();
    expect(screen.getByText("Coffee moved to 4 of 4")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(button("Move Coffee")).toHaveFocus();
    expect(screen.queryByRole("button", { name: "Move up" })).toBeNull();
  });

  it("gives a point its buttons again once something else is pressed or focused", async () => {
    render(<App start={heldRoute("coffee")} />);
    await userEvent.click(button("Move Coffee"));
    await userEvent.click(button("Move Door 6"));
    expect(button("Remove Coffee")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Move up" })).toBeNull();
    expect(button("Move down")).toHaveFocus();
    await userEvent.tab();
    expect(button("Stop, Coffee, Ground floor")).toHaveFocus();
    expect(button("Move Door 6")).toBeInTheDocument();
    await userEvent.click(button("Move Door 6"));
    await userEvent.click(document.body);
    expect(button("Move Door 6")).toBeInTheDocument();
  });

  it("says nothing of an order the app did not take", async () => {
    render(<App start={heldRoute("coffee")} onMovePoint={vi.fn()} />);
    button("Move Coffee").focus();
    await userEvent.keyboard("{ArrowUp}");
    expect(screen.queryByText(/moved to/)).toBeNull();
  });

  it("reports each thing done once, and no press besides", async () => {
    const onDispatch = vi.fn();
    const { unmount } = render(
      <AnalyticsProvider onDispatch={onDispatch}>
        <App start={heldRoute("coffee")} />
      </AnalyticsProvider>,
    );
    button("Move Coffee").focus();
    await userEvent.keyboard("{ArrowUp}");
    await userEvent.click(button("Remove Door 6"));
    await userEvent.click(button("Swap route points"));
    await userEvent.click(button("Add a stop"));
    unmount();
    expect(
      onDispatch.mock.calls[0][0].map(
        (event: { eventName: string; properties: unknown }) => [
          event.eventName,
          event.properties,
        ],
      ),
    ).toEqual([
      ["point_moved", { pointId: "stop-1" }],
      ["point_removed", { pointId: "from" }],
      ["points_swapped", {}],
      ["point_added", {}],
    ]);
  });

  it("draws a part alone in a panel that is the card", () => {
    const { container, rerender } = render(<App start={heldRoute()} />);
    expect(container.firstElementChild).toHaveClass("shadow-overlay", "p-4");
    rerender(<App start={heldRoute()} presentation="hosted" />);
    expect(container.firstElementChild).not.toHaveClass("shadow-overlay");
    expect(container.firstElementChild).not.toHaveClass("p-4");
  });

  it("keeps the points typed in place without onEditPoint, and their new props off the page", () => {
    const { container } = render(
      <RoutingInputGroup
        points={heldRoute().points}
        onPointChange={vi.fn()}
        onAddPoint={vi.fn()}
        query="coffee"
        statusText="Looking"
      />,
    );
    expect(screen.getAllByRole("textbox")).toHaveLength(2);
    expect(button("Add route point")).toBeVisible();
    expect(container.firstElementChild?.getAttributeNames()).not.toContain(
      "query",
    );
    act(() => {
      fireEvent.change(screen.getAllByRole("textbox")[0], {
        target: { value: "x" },
      });
    });
    expect(screen.queryByRole("combobox")).toBeNull();
  });
});
