import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import { Slider } from "./Slider";
import "@testing-library/jest-dom/vitest";

describe("Slider", () => {
  it("forwards accessible names and merged descriptions to the interactive thumb", () => {
    render(
      <>
        <p id="hint">Adjust volume</p>
        <Slider
          defaultValue={[50]}
          aria-label="Volume"
          aria-describedby="hint"
          aria-invalid={false}
          error="Too loud"
        />
      </>,
    );
    const thumb = screen.getByRole("slider", { name: "Volume" });
    expect(thumb).toHaveAttribute("aria-invalid", "true");
    expect(thumb).toHaveAccessibleDescription("Adjust volume Too loud");
  });
  it("forwards external labelledby to the thumb", () => {
    render(
      <>
        <span id="volume">Sound level</span>
        <Slider defaultValue={[50]} aria-labelledby="volume" />
      </>,
    );
    expect(
      screen.getByRole("slider", { name: "Sound level" }),
    ).toBeInTheDocument();
  });
  it("renders correctly", () => {
    render(<Slider defaultValue={[50]} max={100} />);
    expect(screen.getByRole("slider")).toBeInTheDocument();
  });

  it("renders a thumb for each range value", () => {
    render(<Slider defaultValue={[20, 80]} max={100} />);
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(
      screen.getByRole("slider", { name: "Minimum value" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("slider", { name: "Maximum value" }),
    ).toBeInTheDocument();
  });

  it("names a range's thumbs in the product's own words", () => {
    render(
      <Slider
        defaultValue={[20, 50, 80]}
        thumbLabels={["Prix minimum", "Prix cible", "Prix maximum"]}
      />,
    );
    expect(
      screen
        .getAllByRole("slider")
        .map((thumb) => thumb.getAttribute("aria-label")),
    ).toEqual(["Prix minimum", "Prix cible", "Prix maximum"]);
    expect(screen.queryByRole("slider", { name: "Minimum value" })).toBeNull();
  });

  it("can reserve multiple thumbs before a value is supplied", () => {
    render(<Slider thumbCount={2} max={100} />);
    expect(screen.getAllByRole("slider")).toHaveLength(2);
  });

  it("renders label associated with the slider", () => {
    render(<Slider label="Volume" defaultValue={[50]} max={100} />);
    const label = screen.getByText("Volume");
    expect(label).toBeInTheDocument();
    expect(label.tagName).toBe("LABEL");
  });

  it("renders error message with aria-describedby linkage", () => {
    render(<Slider error="Value out of range" defaultValue={[50]} max={100} />);
    const slider = screen.getByRole("slider");
    expect(slider.closest('[aria-invalid="true"]')).toBeInTheDocument();

    const errorMessage = screen.getByText("Value out of range");
    expect(errorMessage).toBeInTheDocument();
  });

  // The owner's ruling (19 Dec): the track is outlined and the thumb ringed.
  // A ring as tall as the thumb stood round them both.
  it("outlines its track in error, and draws nothing round the slider", () => {
    const { container } = render(<Slider error defaultValue={[50]} />);
    const slider = container.querySelector(".kozmos-slider")!;
    expect(slider.className).not.toMatch(/\bring-/);
    const track = slider.querySelector(".kozmos-slider-track")!;
    expect(track).toHaveClass("border-destructive");
    expect(track).not.toHaveClass("border-input");
    expect(screen.getByRole("slider")).toHaveClass("border-destructive");
  });

  it("renders boolean error without error text", () => {
    render(<Slider error={true} defaultValue={[50]} max={100} />);
    const slider = screen.getByRole("slider");
    expect(slider.closest('[aria-invalid="true"]')).toBeInTheDocument();
  });

  it("shows the value bubble on the thumb, not the track", () => {
    render(
      <Slider defaultValue={[40]} label="Transparency" showValueTooltip />,
    );

    const thumb = screen.getByRole("slider");
    expect(screen.queryByRole("tooltip")).toBeNull();

    fireEvent.pointerEnter(thumb);
    const bubble = screen.getByRole("tooltip");
    expect(bubble).toHaveTextContent("40");
    // Inside the thumb is what makes it track the knob. Anchored to the track
    // it would sit still while the knob moved under it.
    expect(thumb).toContainElement(bubble);
  });

  it("keeps the bubble up through a drag, after the pointer leaves the thumb", () => {
    render(
      <Slider defaultValue={[40]} label="Transparency" showValueTooltip />,
    );
    const thumb = screen.getByRole("slider");

    fireEvent.pointerEnter(thumb);
    fireEvent.pointerDown(thumb);
    // The pointer outruns the knob on any real drag.
    fireEvent.pointerLeave(thumb);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    // Released outside the slider — still has to put itself away.
    fireEvent.pointerUp(document);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("formats the value when asked, and stays silent unless opted in", () => {
    const { rerender } = render(
      <Slider
        defaultValue={[40]}
        formatValue={(v) => `${v}%`}
        label="Transparency"
        showValueTooltip
      />,
    );
    fireEvent.pointerEnter(screen.getByRole("slider"));
    expect(screen.getByRole("tooltip")).toHaveTextContent("40%");

    rerender(<Slider defaultValue={[40]} label="Transparency" />);
    fireEvent.pointerEnter(screen.getByRole("slider"));
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  describe("showValue (GAP-163)", () => {
    const readout = (container: HTMLElement) =>
      container.querySelector(".kozmos-slider-readout");

    it("shows the value at rest, beside the track, and none unless asked", () => {
      const { container, rerender } = render(
        <Slider defaultValue={[60]} label="Opacity" />,
      );
      expect(readout(container)).toBeNull();
      rerender(<Slider defaultValue={[60]} label="Opacity" showValue />);
      const shown = readout(container);
      expect(shown).toHaveTextContent(/^60$/);
      // Beside the slider, not in it: inside, it would shorten the range the
      // thumbs are placed against.
      const slider = screen.getByRole("slider").closest(".kozmos-slider-row");
      expect(slider).toContainElement(shown as HTMLElement);
      const root = container.querySelector(".touch-none");
      expect(root).toContainElement(screen.getByRole("slider"));
      expect(root).not.toContainElement(shown as HTMLElement);
    });

    it("formats the readout with formatValue, and follows the value", () => {
      const { container } = render(
        <Slider
          defaultValue={[60]}
          label="Opacity"
          showValue
          formatValue={(v) => `${v}%`}
        />,
      );
      expect(readout(container)).toHaveTextContent("60%");
      fireEvent.keyDown(screen.getByRole("slider"), { key: "ArrowRight" });
      expect(readout(container)).toHaveTextContent("61%");
    });

    it("shows a range's two ends", () => {
      const { container } = render(
        <Slider defaultValue={[20, 80]} showValue />,
      );
      expect(readout(container)).toHaveTextContent("20 \u2013 80");
    });

    it("is not said twice: hidden from the reader, said by the thumb", () => {
      const { container } = render(
        <Slider
          defaultValue={[60]}
          label="Opacity"
          showValue
          formatValue={(v) => `${v}%`}
        />,
      );
      expect(readout(container)).toHaveAttribute("aria-hidden", "true");
      expect(screen.getByRole("slider", { name: "Opacity" })).toHaveAttribute(
        "aria-valuetext",
        "60%",
      );
    });

    it("leaves the bare number to the thumb when the format is not words", () => {
      render(
        <Slider
          defaultValue={[60]}
          label="Opacity"
          formatValue={(v) => <b>{v}</b>}
        />,
      );
      expect(screen.getByRole("slider")).not.toHaveAttribute("aria-valuetext");
    });

    it("puts the caller's class on the row, so it sizes the slider and its readout", () => {
      const { container } = render(
        <Slider defaultValue={[60]} showValue className="w-3/5" />,
      );
      expect(container.querySelector(".kozmos-slider-row")).toHaveClass(
        "w-3/5",
      );
    });

    it("keeps the caller's class on the slider when there is no readout", () => {
      const { container } = render(
        <Slider defaultValue={[60]} className="w-3/5" />,
      );
      expect(container.querySelector(".kozmos-slider-row")).toBeNull();
      expect(container.querySelector(".touch-none")).toHaveClass("w-3/5");
    });
  });
});

describe("a single thumb with no name (GAP-297)", () => {
  it("warns once in development, and not for a thumb that is named", async () => {
    vi.resetModules();
    const { Slider: Fresh } = await import("./Slider");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const unnamed = () =>
      warn.mock.calls.filter((call) =>
        String(call[0]).includes("Slider: a single thumb has no name"),
      );
    render(
      <>
        <Fresh defaultValue={[20]} label="Volume" />
        <Fresh defaultValue={[20]} aria-label="Volume" />
        <Fresh defaultValue={[20]} aria-labelledby="elsewhere" />
        <Fresh defaultValue={[20]} thumbLabels={["Volume"]} />
        <Fresh defaultValue={[20, 80]} />
      </>,
    );
    expect(unnamed()).toHaveLength(0);
    render(
      <>
        <Fresh defaultValue={[20]} />
        <Fresh defaultValue={[40]} />
      </>,
    );
    expect(unnamed()).toHaveLength(1);
    warn.mockRestore();
  });
});
