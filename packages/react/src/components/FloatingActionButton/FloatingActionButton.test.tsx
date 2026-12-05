import { render, screen } from "@testing-library/react";
import { FloatingActionButton } from "./FloatingActionButton";
import { describe, it, expect } from "vitest";

describe("FloatingActionButton", () => {
  it("renders correctly", () => {
    render(<FloatingActionButton>Test</FloatingActionButton>);
    expect(screen.getByText("Test")).toBeInTheDocument();
  });
});

describe('FloatingActionButton placement="fixed" (GAP-308)', () => {
  it("sits at the inline end, which flips with the direction, not at the right", () => {
    render(<FloatingActionButton placement="fixed" aria-label="Add" />);
    const button = screen.getByRole("button", { name: "Add" });
    expect(button).toHaveClass("fixed", "bottom-6", "end-6");
    expect(button).not.toHaveClass("right-6");
  });
});
