import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { SignalMeter } from "./SignalMeter";

// GAP-242: how strongly a thing is heard now. What the bar draws, and what a
// browser reads of it, is e2e/SignalMeter.spec.tsx's.
const meter = () => screen.getByRole("meter", { name: "Signal strength" });
const bar = () => meter().querySelector<HTMLElement>(".kozmos-progress-bar")!;

describe("SignalMeter", () => {
  it("is one meter, whose value is the app's own words", () => {
    render(
      <SignalMeter
        description="Strong · about 2 m away"
        label="Signal strength"
        reading="−58 dBm"
        tone="success"
        value={78}
        valueText="strong, about 2 metres"
      />,
    );
    expect(meter()).toHaveAttribute("aria-valuemin", "0");
    expect(meter()).toHaveAttribute("aria-valuemax", "100");
    expect(meter()).toHaveAttribute("aria-valuenow", "78");
    expect(meter()).toHaveAttribute("aria-valuetext", "strong, about 2 metres");
    // What it draws is not read a second time.
    expect(screen.queryByRole("progressbar")).toBeNull();
    for (const part of meter().children)
      expect(part).toHaveAttribute("aria-hidden", "true");
    expect(meter()).toHaveTextContent("−58 dBmStrong · about 2 m away");
    // Right to left it would be "dBm 58−" without a direction of its own.
    expect(meter().querySelector("bdi")).toHaveTextContent("−58 dBm");
  });

  it("reads its line of words when it is given none of its own, then its reading", () => {
    const { rerender } = render(
      <SignalMeter
        description="Strong, about 2 m away"
        label="Signal strength"
        reading="−58 dBm"
        value={78}
      />,
    );
    expect(meter()).toHaveAttribute("aria-valuetext", "Strong, about 2 m away");
    rerender(
      <SignalMeter label="Signal strength" reading="−58 dBm" value={78} />,
    );
    expect(meter()).toHaveAttribute("aria-valuetext", "−58 dBm");
    rerender(<SignalMeter label="Signal strength" value={78} />);
    expect(meter()).not.toHaveAttribute("aria-valuetext");
    expect(meter().children).toHaveLength(1);
  });

  it("holds its value between 0 and 100", () => {
    const { rerender } = render(
      <SignalMeter label="Signal strength" value={140} />,
    );
    const drawn = () => [
      meter().getAttribute("aria-valuenow"),
      (bar().firstElementChild as HTMLElement).style.width,
    ];
    expect(drawn()).toEqual(["100", "100%"]);
    rerender(<SignalMeter label="Signal strength" value={-3} />);
    expect(drawn()).toEqual(["0", "0%"]);
    rerender(<SignalMeter label="Signal strength" value={Number.NaN} />);
    expect(drawn()).toEqual(["0", "0%"]);
    rerender(<SignalMeter label="Signal strength" value={41.6} />);
    expect(drawn()).toEqual(["41.6", "41.6%"]);
  });

  it("changes without telling a screen reader: nothing in it is live", () => {
    const { container, rerender } = render(
      <SignalMeter label="Signal strength" reading="−80 dBm" value={20} />,
    );
    for (let value = 21; value < 60; value++)
      rerender(
        <SignalMeter
          label="Signal strength"
          reading={`−${100 - value} dBm`}
          value={value}
        />,
      );
    expect(meter()).toHaveAttribute("aria-valuenow", "59");
    expect(
      container.querySelector(
        "[aria-live], [role=status], [role=alert], [role=log], output",
      ),
    ).toBeNull();
  });

  it("takes an app's class, attributes and ref", () => {
    const ref = createRef<HTMLDivElement>();
    render(
      <SignalMeter
        className="mine"
        data-beacon="7"
        label="Signal strength"
        ref={ref}
        value={5}
      />,
    );
    expect(ref.current).toBe(meter());
    expect(meter()).toHaveClass("mine");
    expect(meter()).toHaveAttribute("data-beacon", "7");
  });
});
