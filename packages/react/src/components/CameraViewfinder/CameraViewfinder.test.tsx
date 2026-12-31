import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CameraViewfinder } from "./CameraViewfinder";

// GAP-246: the scanner's frame with a wider square and a shutter. Where it all
// stands is e2e/CameraViewfinder.spec.tsx's.
const words = {
  title: "Photo of the beacon",
  closeLabel: "Close the camera without a photo",
  hint: "Frame the beacon with its label in view.",
  shutterLabel: "Take the photo",
};

describe("CameraViewfinder", () => {
  it("tells the app when the shutter is pressed, and when it is closed", async () => {
    const [onClose, onShutter] = [vi.fn(), vi.fn()];
    render(
      <CameraViewfinder {...words} onClose={onClose} onShutter={onShutter}>
        <video data-testid="feed" />
      </CameraViewfinder>,
    );
    expect(screen.getByTestId("feed")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(words.hint);
    await userEvent.click(
      screen.getByRole("button", { name: "Take the photo" }),
    );
    expect(onShutter).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();
    await userEvent.click(
      screen.getByRole("button", { name: "Close the camera without a photo" }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onShutter).toHaveBeenCalledTimes(1);
  });

  it("hears one press while busy, keeps focus, and can still be closed", async () => {
    const [onClose, onShutter] = [vi.fn(), vi.fn()];
    const viewfinder = (busy: boolean) => (
      <CameraViewfinder
        {...words}
        busy={busy}
        onClose={onClose}
        onShutter={onShutter}
      />
    );
    const { rerender } = render(viewfinder(false));
    const shutter = screen.getByRole("button", { name: "Take the photo" });
    expect(shutter).not.toHaveAttribute("aria-busy");
    expect(shutter.querySelector("svg")).toBeNull();
    await userEvent.click(shutter);
    rerender(viewfinder(true));
    expect(shutter).toHaveAttribute("aria-busy", "true");
    expect(shutter).toHaveAttribute("aria-disabled", "true");
    expect(shutter.querySelectorAll("svg")).toHaveLength(1);
    expect(shutter).toHaveFocus();
    await userEvent.click(shutter);
    await userEvent.keyboard("{Enter} ");
    expect(onShutter).toHaveBeenCalledTimes(1);
    await userEvent.click(
      screen.getByRole("button", { name: "Close the camera without a photo" }),
    );
    expect(onClose).toHaveBeenCalledTimes(1);
    rerender(viewfinder(false));
    await userEvent.click(shutter);
    expect(onShutter).toHaveBeenCalledTimes(2);
  });

  it("says the shutter's words once", () => {
    render(
      <CameraViewfinder {...words} onClose={() => {}} onShutter={() => {}} />,
    );
    const said = screen.getAllByText("Take the photo");
    expect(said).toHaveLength(1);
    expect(said[0]).toHaveAttribute("aria-hidden", "true");
  });

  it("takes a ref, a class, a style and attributes", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <CameraViewfinder
        {...words}
        onClose={() => {}}
        onShutter={() => {}}
        ref={ref}
        className="mine"
        style={{ height: 600 }}
        id="photo"
      />,
    );
    expect(ref.current).toHaveAttribute("id", "photo");
    expect(ref.current).toHaveClass("mine");
    expect(ref.current).toHaveStyle({ height: "600px", overflow: "hidden" });
  });
});
