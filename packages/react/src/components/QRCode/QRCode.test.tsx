import { createRef } from "react";
import { act, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { encodeQR, qrPath } from "../../recipes/qr-code";
import { QRCode } from "./QRCode";

// GAP-126. What a browser paints of it is e2e/QRCode.spec.tsx's.
const ROUTE = "https://example.com/r/4x9k2";
const NAME = "Opens the route on your phone";
const code = () => screen.getByRole("img", { name: NAME });
/** The screen's pixels the code's squares are, and where the first stands. */
const grid = () => {
  const [, start, , square] = code()
    .querySelector("path")!
    .getAttribute("transform")!
    .match(/translate\((\S+) (\S+)\) scale\((\S+)\)/)!;
  return { start: Number(start), square: Number(square) };
};
const ratio = (value: number) => vi.stubGlobal("devicePixelRatio", value);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("QRCode", () => {
  it("is one image, named by what it opens, and no stop for the keyboard", () => {
    const { container } = render(<QRCode label={NAME} value={ROUTE} />);
    expect(container.children).toHaveLength(1);
    expect(code()).toBe(container.firstElementChild);
    expect(code()).not.toHaveAttribute("tabindex");
    expect(container).toHaveTextContent("");
    expect(container.querySelector("title")).toBeNull();
  });

  it("draws the encoder's squares as one path", () => {
    render(<QRCode label={NAME} value={ROUTE} />);
    const paths = code().querySelectorAll("path");
    expect(paths).toHaveLength(1);
    expect(paths[0]).toHaveAttribute("d", qrPath(encodeQR(ROUTE), 0));
    expect(code().children).toHaveLength(1);
  });

  it("corrects 15 % unless told", () => {
    const { rerender } = render(<QRCode label={NAME} value={ROUTE} />);
    const drawn = () => code().querySelector("path")!.getAttribute("d");
    for (const level of ["low", "medium", "quartile", "high"] as const) {
      rerender(<QRCode errorCorrection={level} label={NAME} value={ROUTE} />);
      expect(drawn(), level).toBe(qrPath(encodeQR(ROUTE, level), 0));
    }
    rerender(<QRCode label={NAME} value={ROUTE} />);
    expect(drawn()).toBe(qrPath(encodeQR(ROUTE, "medium"), 0));
  });

  it("gives every square the same whole number of the screen's pixels", () => {
    // 29 squares and four light ones each side, 37, in 132.
    for (const [screen, square, start] of [
      [1, 3, 22],
      [2, 7, 30],
      [3, 10, 53],
      [1.25, 4, 24],
    ]) {
      ratio(screen);
      const { unmount } = render(<QRCode label={NAME} value={ROUTE} />);
      expect(grid(), `${screen}x`).toEqual({ square, start });
      expect(start).toBeGreaterThanOrEqual(4 * square);
      expect(code()).toHaveAttribute("width", "132");
      expect(code()).toHaveAttribute("height", "132");
      expect(code()).toHaveAttribute(
        "viewBox",
        `0 0 ${132 * screen} ${132 * screen}`,
      );
      unmount();
    }
  });

  it("finds its pixels again when the page is zoomed", () => {
    ratio(1);
    render(<QRCode label={NAME} value={ROUTE} />);
    expect(grid().square).toBe(3);
    ratio(2);
    act(() => void window.dispatchEvent(new Event("resize")));
    expect(grid().square).toBe(7);
  });

  it("keeps its light edge and draws every square on a tile too small for pixels", () => {
    ratio(1);
    render(<QRCode label={NAME} size={24} value={ROUTE} />);
    expect(grid().square).toBeCloseTo(24 / 37, 5);
    expect(grid().start).toBeCloseTo((4 * 24) / 37, 5);
    // The corner gives way to the code.
    expect(parseFloat(code().style.borderRadius)).toBeCloseTo((4 * 24) / 37, 3);
  });

  it("is drawn on a server at one pixel to one", () => {
    ratio(3);
    const html = renderToString(<QRCode label={NAME} value={ROUTE} />);
    expect(html).toContain('viewBox="0 0 132 132"');
    expect(html).toContain("scale(3)");
  });

  it("draws nothing, and warns, for a text no code holds", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container, rerender } = render(
      <QRCode label={NAME} value={"x".repeat(2332)} />,
    );
    expect(container).toBeEmptyDOMElement();
    expect(warn.mock.calls).toEqual([
      [
        'QRCode draws nothing. A QR code can\'t hold this text: 2332 characters at "medium" error correction.',
      ],
    ]);
    rerender(
      <QRCode errorCorrection="low" label={NAME} value={"x".repeat(2332)} />,
    );
    expect(code()).toBeInTheDocument();
    expect(warn).toHaveBeenCalledTimes(1);
  });

  it("draws nothing for no text, and says nothing: the address is on its way", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { container, rerender } = render(<QRCode label={NAME} value="" />);
    expect(container).toBeEmptyDOMElement();
    rerender(<QRCode label={NAME} value={ROUTE} />);
    expect(code()).toBeInTheDocument();
    expect(warn).not.toHaveBeenCalled();
  });

  it("takes an app's class, style, attributes and ref", () => {
    const ref = createRef<SVGSVGElement>();
    render(
      <QRCode
        className="mine"
        data-route="7"
        label={NAME}
        ref={ref}
        style={{ margin: 4 }}
        value={ROUTE}
      />,
    );
    expect(ref.current).toBe(code());
    expect(code()).toHaveClass("mine");
    expect(code()).toHaveAttribute("data-route", "7");
    expect(code().style.margin).toBe("4px");
    expect(code().style.background).toBe("var(--primitives-colors-white)");
  });
});
