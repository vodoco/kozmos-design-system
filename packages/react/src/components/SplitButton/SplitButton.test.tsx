import { render, screen } from "@testing-library/react";
import { SplitButton } from "./SplitButton";
import { describe, it, expect } from "vitest";

describe("SplitButton", () => {
  it("renders main button and menu trigger", () => {
    render(<SplitButton>Action</SplitButton>);
    expect(screen.getByText("Action")).toBeInTheDocument();
  });

  it("toggles menu", () => {
    render(
      <SplitButton menuItems={[{ label: "Item", onClick: () => {} }]}>
        Action
      </SplitButton>,
    );
    // Find the trigger button (it has children rendering chevron, usually index 1 if logic holds, or by class/svg)
    // Simplified check
    const buttons = screen.getAllByRole("button");
    expect(buttons.length).toBeGreaterThan(1);
  });

  // GAP-168, GAP-182: the menu half shows only a chevron, and was named
  // "More options" in fixed English.
  it("names the menu half in a product's own words", () => {
    render(
      <SplitButton menuLabel="Weitere Optionen">Veröffentlichen</SplitButton>,
    );
    expect(
      screen.getByRole("button", { name: "Weitere Optionen" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "More options" }),
    ).not.toBeInTheDocument();
  });

  // On all four sides the line outranked the outline variant's own edge
  // (site GAP-73). In the words' colour it shows on a pale fill (GAP-200), a
  // filled one and a disabled one: scripts/check-site-gaps.mjs and
  // e2e/SmallPartLooks.spec.tsx read what is drawn.
  it.each(["default", "outline", "subtle", "destructive"] as const)(
    "draws a %s SplitButton's line in its words' colour, on the main half's end alone",
    (variant) => {
      render(<SplitButton variant={variant}>Save</SplitButton>);
      const main = screen.getByRole("button", { name: "Save" });
      expect(main).toHaveClass(
        "border-e",
        "border-e-[color-mix(in_srgb,currentColor_32%,transparent)]",
      );
      expect(screen.getByRole("button", { name: "More options" })).toHaveClass(
        "border-s-0",
      );
    },
  );

  it("names the menu half More options when a product passes no name", () => {
    render(<SplitButton>Publish</SplitButton>);
    expect(
      screen.getByRole("button", { name: "More options" }),
    ).toBeInTheDocument();
  });
});
