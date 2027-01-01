import { createRef } from "react";
import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MapHeaderScrim } from "./MapHeaderScrim";

// GAP-243: the blur behind the words at the top of a map. What it draws is
// e2e/MapHeaderScrim.spec.tsx's.
describe("MapHeaderScrim", () => {
  it("is one empty box that a screen reader never meets", () => {
    const { container } = render(<MapHeaderScrim />);
    expect(container.innerHTML).toBe(
      '<div aria-hidden="true" class="kozmos-map-header-scrim" style="height: 180px;" data-kozmos-density="touch"></div>',
    );
  });

  it("reaches as far down as it is asked to", () => {
    const { container } = render(<MapHeaderScrim height={240} />);
    expect(container.firstElementChild).toHaveStyle({ height: "240px" });
  });

  it("takes an app's class, style, attributes and ref", () => {
    const ref = createRef<HTMLDivElement>();
    const { container } = render(
      <MapHeaderScrim
        className="mine"
        data-part="header"
        ref={ref}
        style={{ top: 12 }}
      />,
    );
    expect(ref.current).toBe(container.firstElementChild);
    expect(ref.current).toHaveClass("kozmos-map-header-scrim", "mine");
    expect(ref.current).toHaveAttribute("data-part", "header");
    expect(ref.current).toHaveStyle({ height: "180px", top: "12px" });
  });
});
