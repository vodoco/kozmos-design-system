import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RouteOptionCard } from "./RouteOptionCard";

const option = {
  id: "quickest",
  label: "Quickest",
  durationSeconds: 240,
  durationLabel: "4 min",
  distanceMetres: 150,
  distanceLabel: "150 m",
  preference: "quickest" as const,
  selected: true,
  available: true,
};

describe("RouteOptionCard", () => {
  it("keeps repeated route identities scoped to their own warning and preserves caller descriptions", () => {
    render(
      <>
        <p id="context">Context</p>
        <RouteOptionCard
          option={{ ...option, warning: "First warning" }}
          onSelect={() => undefined}
          aria-describedby="context"
        />
        <RouteOptionCard
          option={{ ...option, warning: "Second warning" }}
          onSelect={() => undefined}
        />
      </>,
    );
    const first = screen.getByText("First warning");
    const second = screen.getByText("Second warning");
    expect(first.id).not.toBe(second.id);
    expect(first.closest("button")).toHaveAccessibleDescription(
      "Context First warning",
    );
    expect(second.closest("button")).toHaveAccessibleDescription(
      "Second warning",
    );
  });

  it("exposes selected state and emits the stable route ID", () => {
    const onSelect = vi.fn();
    render(<RouteOptionCard onSelect={onSelect} option={option} />);
    const button = screen.getByRole("button", { name: /Quickest/ });
    expect(button).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(button);
    expect(onSelect).toHaveBeenCalledWith("quickest");
  });

  it("keeps unavailable routes readable but disabled", () => {
    render(
      <RouteOptionCard
        onSelect={() => undefined}
        option={{
          ...option,
          available: false,
          selected: false,
          warning: "This route is temporarily unavailable.",
        }}
      />,
    );
    expect(screen.getByRole("button", { name: /Quickest/ })).toBeDisabled();
    expect(
      screen.getByText("This route is temporarily unavailable."),
    ).toBeVisible();
  });

  it("says its warning in the alert text role", () => {
    // `text-warning-foreground` was foreground 1000, the ink for a warning
    // fill: white on the white card in light and black on black in dark, so
    // the warning could not be seen (decision 250). The alert text role
    // reads 4.5:1 on the card in both themes.
    render(
      <RouteOptionCard
        onSelect={() => undefined}
        option={{
          ...option,
          warning: "Lift access is temporarily unavailable.",
        }}
      />,
    );
    const warning = screen.getByText("Lift access is temporarily unavailable.");
    expect(warning).toHaveClass("text-warning-text");
    expect(warning).not.toHaveClass("text-warning-foreground");
  });

  it("paints its fill, and the chosen option's tint, through the owned class", () => {
    // The chosen option's 5% tint was `bg-primary/5`, over nothing: on a
    // glass sheet the map showed through it while the others stood opaque.
    // The owned class paints the background colour, and the tint on it;
    // a `bg-*` utility beside it would outrank it (measured on glass in
    // check-adaptive-edge-cases.mjs).
    for (const selected of [true, false]) {
      const { unmount } = render(
        <RouteOptionCard
          option={{ ...option, selected }}
          onSelect={() => undefined}
        />,
      );
      const card = screen.getByRole("button", { name: /Quickest/ });
      expect(card.classList.contains("kozmos-route-option")).toBe(true);
      expect(card.className).not.toMatch(/(^|\s)bg-/);
      unmount();
    }
  });
});
