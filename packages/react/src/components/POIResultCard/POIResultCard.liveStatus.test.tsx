import { render, screen } from "@testing-library/react";
import type {
  LiveStatusPresentation,
  POIPresentation,
  POIResultPresentation,
} from "@kozmos-ds/product-contracts";
import { describe, expect, it, vi } from "vitest";
import { POIResultCard } from "./POIResultCard";
import { RouteSummary } from "../RouteSummary";

/**
 * Decision 241 (GAP-348, GAP-349 folded in): a place's live status is drawn
 * in words with its emotion on a result and under RouteSummary's
 * destination, apart from its opening hours. Out of date it is grey with its
 * time; expired, the product clears it on the result and on its place, and
 * nothing is drawn.
 */
const poi: POIPresentation = {
  id: "room-3b",
  name: "Meeting Room 3B",
  floorLabel: "Level 3",
  media: [],
  availability: "open",
  availabilityLabel: "Open",
  actions: [],
};

const result = (
  liveStatus?: LiveStatusPresentation,
): POIResultPresentation => ({
  poiId: poi.id,
  resultIndex: 1,
  selected: false,
  featured: false,
  liveStatus,
});

const cases: readonly [LiveStatusPresentation, string, string][] = [
  [{ state: "available", label: "Available" }, "Available", "success"],
  [{ state: "busy", label: "Busy" }, "Busy", "danger"],
  [{ state: "unknown", label: "Status unknown" }, "Status unknown", "warning"],
  [
    { state: "busy", label: "Busy", staleLabel: "As of 09:36" },
    "Busy · As of 09:36",
    "neutral",
  ],
];

describe("POIResultCard's live status", () => {
  it.each(cases)(
    "draws %o as its words in its tone, apart from the opening hours",
    (status, words, tone) => {
      render(
        <POIResultCard poi={poi} result={result(status)} onSelect={vi.fn()} />,
      );
      const line = screen.getByText(words);
      expect(line).toHaveClass("kozmos-live-status");
      expect(line).toHaveAttribute("data-tone", tone);
      // The opening hours keep their own line and their own words.
      expect(screen.getByText("Open")).not.toHaveClass("kozmos-live-status");
      // Read as words with the result, the stale time with them.
      expect(
        screen.getByRole("button", { name: new RegExp(`${words}$`) }),
      ).toBeInTheDocument();
    },
  );

  it("draws the place's status when the result carries none, and the result's over it", () => {
    const place = {
      ...poi,
      liveStatus: { state: "available", label: "Available" },
    } satisfies POIPresentation;
    const { rerender } = render(
      <POIResultCard poi={place} result={result()} onSelect={vi.fn()} />,
    );
    expect(screen.getByText("Available")).toHaveAttribute(
      "data-tone",
      "success",
    );
    rerender(
      <POIResultCard
        poi={place}
        result={result({ state: "busy", label: "Busy" })}
        onSelect={vi.fn()}
      />,
    );
    expect(screen.queryByText("Available")).toBeNull();
    expect(screen.getByText("Busy")).toHaveAttribute("data-tone", "danger");
  });

  it("draws nothing for an expired status, or one with no words", () => {
    const { container, rerender } = render(
      <POIResultCard poi={poi} result={result()} onSelect={vi.fn()} />,
    );
    expect(container.querySelector(".kozmos-live-status")).toBeNull();
    rerender(
      <POIResultCard
        poi={poi}
        result={result({ state: "busy", label: "" })}
        onSelect={vi.fn()}
      />,
    );
    expect(container.querySelector(".kozmos-live-status")).toBeNull();
  });
});

describe("RouteSummary's destination status", () => {
  it.each(cases)(
    "draws %o on the line under the name, before the place",
    (status, words, tone) => {
      render(
        <RouteSummary
          destination="Meeting Room 3B"
          destinationStatus={status}
          locationText="Level 3 · Building A"
        />,
      );
      const line = screen.getByText(words);
      expect(line.tagName).toBe("P");
      expect(line).toHaveClass("kozmos-live-status");
      expect(line).toHaveAttribute("data-tone", tone);
      const heading = screen.getByRole("heading", { name: "Meeting Room 3B" });
      expect(heading.nextElementSibling).toBe(line);
      expect(line.nextElementSibling).toHaveTextContent("Level 3 · Building A");
    },
  );

  it("draws the status alone under the name, with no location text", () => {
    render(
      <RouteSummary
        destination="Meeting Room 3B"
        destinationStatus={{ state: "available", label: "Available" }}
      />,
    );
    const heading = screen.getByRole("heading", { name: "Meeting Room 3B" });
    expect(heading.nextElementSibling).toHaveTextContent("Available");
    expect(heading).not.toHaveClass("basis-40");
  });

  it("draws nothing once the status has expired", () => {
    const { container } = render(
      <RouteSummary destination="Meeting Room 3B" locationText="Level 3" />,
    );
    expect(container.querySelector(".kozmos-live-status")).toBeNull();
  });
});
