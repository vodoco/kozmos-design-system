import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../Button";
import { ScannerViewfinder } from "./ScannerViewfinder";

// GAP-241: what is drawn over a camera. Where it all stands is
// e2e/ScannerViewfinder.spec.tsx's.
const words = {
  title: "Scan a code",
  closeLabel: "Close the scanner",
  hint: "Point the camera at the code on the wall.",
  onClose: () => {},
};

describe("ScannerViewfinder", () => {
  it("draws the app's words over the app's picture, and never a camera's", async () => {
    const onClose = vi.fn();
    const camera = vi.fn();
    vi.stubGlobal("navigator", {
      ...navigator,
      mediaDevices: { getUserMedia: camera, enumerateDevices: camera },
    });
    const { container } = render(
      <ScannerViewfinder
        {...words}
        onClose={onClose}
        action={<Button variant="link">Enter a code instead</Button>}
      >
        <video data-testid="feed" />
      </ScannerViewfinder>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "Scan a code",
    );
    expect(screen.getByRole("status")).toHaveTextContent(words.hint);
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["", "Enter a code instead"]);
    expect(container.querySelectorAll("video")).toHaveLength(1);
    expect(screen.getByTestId("feed").parentElement).toHaveClass(
      "kozmos-viewfinder-feed",
    );
    await userEvent.click(
      screen.getByRole("button", { name: "Close the scanner" }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(camera).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  it("names its square and ranks its title when asked", () => {
    const { rerender } = render(<ScannerViewfinder {...words} />);
    expect(screen.queryByRole("img")).toBeNull();
    rerender(
      <ScannerViewfinder
        {...words}
        frameLabel="Hold the code inside the square"
        titleLevel={2}
      />,
    );
    expect(screen.getByRole("img")).toHaveAccessibleName(
      "Hold the code inside the square",
    );
    expect(screen.getByRole("heading", { level: 2 })).toBeVisible();
  });

  it("marks a code it is told of, and says the new hint in the same place", () => {
    const { container, rerender } = render(<ScannerViewfinder {...words} />);
    const said = screen.getByRole("status");
    expect(container.firstChild).not.toHaveAttribute("data-detected");
    const marks = () =>
      [...container.querySelectorAll("span > svg")].filter(
        (icon) => !icon.closest("button"),
      );
    expect(marks()).toHaveLength(0);
    rerender(<ScannerViewfinder {...words} hint="Code found." detected />);
    expect(container.firstChild).toHaveAttribute("data-detected", "");
    expect(marks()).toHaveLength(1);
    expect(screen.getByRole("status")).toBe(said);
    expect(said).toHaveTextContent("Code found.");
  });

  it("takes a ref, a class, a style and attributes", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <ScannerViewfinder
        {...words}
        ref={ref}
        className="mine"
        style={{ height: 600 }}
        id="scan"
      />,
    );
    expect(ref.current).toHaveAttribute("id", "scan");
    expect(ref.current).toHaveClass("mine");
    expect(ref.current).toHaveStyle({ height: "600px", overflow: "hidden" });
  });
});
