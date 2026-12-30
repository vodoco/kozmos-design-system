import { fireEvent, render, screen, within } from "@testing-library/react";
import type {
  POIAction,
  POIDetailsPresentation,
  POIPresentation,
} from "@kozmos-ds/product-contracts";
import { Phone } from "@kozmos-ds/icons";
import { describe, expect, it, vi } from "vitest";
import { POIDetailPanel } from "./POIDetailPanel";

// Every action keeps its live regions mounted, empty until it has a message
// (GAP-226): the one region of a role that holds words.
const saying = (role: "alert" | "status") => {
  const held = screen.getAllByRole(role).filter((node) => node.textContent);
  expect(held).toHaveLength(1);
  return held[0];
};

// GAP-130: the product hands the visitor to its own app from the card's own
// action row, with its own words and icon, rather than from an outline Button
// drawn under the card.
const labels: Record<POIAction, string> = {
  navigate: "Go",
  favourite: "Favourite",
  bookmark: "Bookmark",
  share: "Share",
  order: "Order",
};

const poi: POIPresentation = {
  id: "gate-b12",
  name: "Gate B12",
  media: [],
  actions: ["navigate", "share"],
};

const details: POIDetailsPresentation = {
  supplementaryActions: [{ action: "call", label: "Call" }],
  hostActions: [
    {
      id: "open-in-app",
      label: "Get live directions in Pointr Express",
      iconName: "phone",
    },
    { id: "feedback", label: "Report a problem" },
  ],
};

describe("POIDetailPanel's host actions (GAP-130)", () => {
  it("draws them after the supplementary actions, in the order given, in the same strip", () => {
    render(
      <POIDetailPanel
        poi={poi}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
        onSupplementaryAction={vi.fn()}
        onHostAction={vi.fn()}
        icons={{ phone: Phone }}
      />,
    );
    const strip = screen.getByRole("group", { name: "Place actions" });
    expect(
      within(strip)
        .getAllByRole("button")
        .map((button) => button.textContent),
    ).toEqual([
      "Go",
      "Share",
      "Call",
      "Get live directions in Pointr Express",
      "Report a problem",
    ]);
    const handOff = within(strip).getByRole("button", {
      name: "Get live directions in Pointr Express",
    });
    expect(handOff).toHaveClass("kozmos-poi-action");
    expect(handOff).not.toHaveClass("kozmos-poi-action-primary");
    // Its icon leads, and is not read: the label is the action.
    const icon = handOff.querySelector("svg");
    expect(icon).not.toBeNull();
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(handOff.firstElementChild).toBe(icon);
    expect(
      within(strip)
        .getByRole("button", { name: "Report a problem" })
        .querySelector("svg"),
    ).toBeNull();
  });

  // Decision 290: as POIResultCard's `hostActionIcons`, the icons are the
  // product's own components, and no name is looked up.
  it("draws the icon the product gave for its name, 24 across, and none for a name it did not give", () => {
    render(
      <POIDetailPanel
        poi={poi}
        details={{
          hostActions: [
            { id: "call", label: "Call the desk", iconName: "phone" },
            { id: "odd", label: "Odd", iconName: "nope" },
            // A registry name the product gave no icon for draws none on the web.
            { id: "share", label: "Share it", iconName: "share-01" },
            // An inherited name is never a component.
            { id: "proto", label: "Proto", iconName: "constructor" },
          ],
        }}
        actionLabels={labels}
        onAction={vi.fn()}
        onHostAction={vi.fn()}
        icons={{ phone: Phone }}
      />,
    );
    const icon = screen
      .getByRole("button", { name: "Call the desk" })
      .querySelector("svg");
    expect(icon).toHaveClass("h-6", "w-6");
    expect(icon).toHaveAttribute("aria-hidden", "true");
    for (const name of ["Odd", "Share it", "Proto"])
      expect(
        screen.getByRole("button", { name }).querySelector("svg"),
        name,
      ).toBeNull();
  });

  it("draws no icon without `icons`, only the words", () => {
    render(
      <POIDetailPanel
        poi={poi}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
        onHostAction={vi.fn()}
      />,
    );
    const handOff = screen.getByRole("button", {
      name: "Get live directions in Pointr Express",
    });
    expect(handOff.querySelector("svg")).toBeNull();
    expect(handOff).toHaveTextContent("Get live directions in Pointr Express");
  });

  it("reports the pressed action's id and the POI's, apart from the panel's own handlers", () => {
    const onAction = vi.fn();
    const onSupplementaryAction = vi.fn();
    const onHostAction = vi.fn();
    render(
      <POIDetailPanel
        poi={poi}
        details={details}
        actionLabels={labels}
        onAction={onAction}
        onSupplementaryAction={onSupplementaryAction}
        onHostAction={onHostAction}
      />,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: "Get live directions in Pointr Express",
      }),
    );
    expect(onHostAction).toHaveBeenCalledTimes(1);
    expect(onHostAction).toHaveBeenCalledWith("open-in-app", "gate-b12");
    expect(onAction).not.toHaveBeenCalled();
    expect(onSupplementaryAction).not.toHaveBeenCalled();
  });

  it("draws the strip for host actions alone", () => {
    render(
      <POIDetailPanel
        poi={{ ...poi, actions: [] }}
        details={{ hostActions: details.hostActions }}
        actionLabels={labels}
        onAction={vi.fn()}
        onHostAction={vi.fn()}
      />,
    );
    expect(
      within(screen.getByRole("group", { name: "Place actions" })).getAllByRole(
        "button",
      ),
    ).toHaveLength(2);
  });

  it("draws them disabled without a handler, and honours disabled and loading", () => {
    const { rerender } = render(
      <POIDetailPanel
        poi={poi}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
      />,
    );
    expect(
      screen.getByRole("button", {
        name: "Get live directions in Pointr Express",
      }),
    ).toBeDisabled();

    const onHostAction = vi.fn();
    rerender(
      <POIDetailPanel
        poi={poi}
        details={{
          hostActions: [
            { id: "open-in-app", label: "Open in app", disabled: true },
            { id: "feedback", label: "Report a problem" },
          ],
        }}
        actionLabels={labels}
        onAction={vi.fn()}
        onHostAction={onHostAction}
        hostActionStates={{ feedback: { loading: true } }}
      />,
    );
    for (const name of ["Open in app", "Report a problem"]) {
      const button = screen.getByRole("button", { name });
      expect(button).toBeDisabled();
      fireEvent.click(button);
    }
    expect(onHostAction).not.toHaveBeenCalled();
  });

  // Decision 248: a loading action's spinner takes its icon's place, as Go's
  // takes its arrow's, and what it waits for is said with its name.
  it("draws a loading host action's spinner in its icon's place and says what it waits for", () => {
    render(
      <POIDetailPanel
        poi={poi}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
        onHostAction={vi.fn()}
        icons={{ phone: Phone }}
        hostActionStates={{
          "open-in-app": { loading: true, loadingLabel: "Opening the app…" },
        }}
      />,
    );
    const button = screen.getByRole("button", {
      name: "Get live directions in Pointr Express Opening the app…",
    });
    expect(button.querySelectorAll("svg")).toHaveLength(1);
    expect(button.querySelector("svg")).toHaveClass("kozmos-button-loader");
    expect(saying("status")).toHaveTextContent("Opening the app…");
  });

  it("says a host action's message after the panel's own, politely or as an alert", () => {
    render(
      <POIDetailPanel
        poi={poi}
        details={details}
        actionLabels={labels}
        onAction={vi.fn()}
        onHostAction={vi.fn()}
        actionStates={{ share: { message: "Link copied." } }}
        hostActionStates={{
          "open-in-app": {
            message: "Pointr Express is not installed.",
            messageTone: "error",
          },
          feedback: { message: "Thanks for telling us." },
        }}
      />,
    );
    expect(saying("alert")).toHaveTextContent(
      "Pointr Express is not installed.",
    );
    expect(
      screen
        .getAllByRole("status")
        .map((node) => node.textContent)
        .filter(Boolean),
    ).toEqual(["Link copied.", "Thanks for telling us."]);
  });
});
