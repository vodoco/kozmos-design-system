import { createRef } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShieldTick } from "@kozmos-ds/icons";
import { CompletionBurst } from "./CompletionBurst";

// GAP-244: a thing is done. What it draws and when it moves is
// e2e/CompletionBurst.spec.tsx's.
describe("CompletionBurst", () => {
  it("is a mark and its sparks that a screen reader never meets", () => {
    const { container } = render(<CompletionBurst />);
    const burst = container.firstElementChild!;
    expect(container.children).toHaveLength(1);
    expect(burst).toHaveAttribute("aria-hidden", "true");
    expect(burst).toHaveTextContent("");
    expect(burst.querySelectorAll(":scope > svg > path")).toHaveLength(4);
    expect(
      burst.querySelectorAll(".kozmos-completion-burst-disc > svg"),
    ).toHaveLength(1);
  });

  it("draws the app's icon in place of the tick", () => {
    const { container } = render(
      <CompletionBurst icon={<ShieldTick data-testid="own" />} />,
    );
    const drawn = container.querySelectorAll(
      ".kozmos-completion-burst-disc > *",
    );
    expect(drawn).toHaveLength(1);
    expect(drawn[0]).toHaveAttribute("data-testid", "own");
  });

  it("plays again when its key changes, and not when anything else does", () => {
    const { container, rerender } = render(<CompletionBurst key="1" />);
    const first = container.querySelector("svg");
    rerender(<CompletionBurst key="1" className="mine" />);
    expect(container.querySelector("svg")).toBe(first);
    rerender(<CompletionBurst key="2" className="mine" />);
    expect(container.querySelector("svg")).not.toBe(first);
  });

  it("takes an app's class, style, attributes and ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <CompletionBurst
        className="mine"
        data-part="done"
        ref={ref}
        style={{ marginTop: 12 }}
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toHaveClass("mine");
    expect(ref.current).toHaveAttribute("data-part", "done");
    expect(ref.current).toHaveStyle({ marginTop: "12px", width: "260px" });
  });
});
