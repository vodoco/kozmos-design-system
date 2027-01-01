import { act, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { DesignConfigProvider } from "../../context/DesignConfigContext";
import { Dialog, DialogContent, DialogTitle } from "../Dialog/Dialog";
import { ThemeProvider } from "../ThemeProvider/ThemeProvider";
import { Hotspot, type HotspotProps } from "./Hotspot";

// GAP-324. jsdom lays nothing out, so each test places its boxes: every
// element reads the viewport (1024 by 768 from 0, 0) unless it is given one.
const boxes = new Map<Element, DOMRect>();
const place = (el: Element, x: number, y: number, w: number, h: number) =>
  void boxes.set(el, new DOMRect(x, y, w, h));
const layer = () => document.querySelector<HTMLElement>(".kozmos-hotspot");
const dot = () => document.querySelector<HTMLElement>(".kozmos-hotspot-dot")!;
const at = () => dot().style.transform;
const ripples = () => dot().getAttribute("data-ripples");

let frames: FrameRequestCallback[] = [];
const frame = () =>
  act(() => {
    const due = frames;
    frames = [];
    for (const call of due) call(0);
  });
const media = (reduced: boolean) =>
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: reduced && query.includes("prefers-reduced-motion: reduce"),
        addEventListener() {},
        removeEventListener() {},
      }) as unknown as MediaQueryList,
  );

beforeEach(() => {
  boxes.clear();
  frames = [];
  media(false);
  vi.stubGlobal("requestAnimationFrame", (call: FrameRequestCallback) =>
    frames.push(call),
  );
  vi.stubGlobal("cancelAnimationFrame", () => {
    frames = [];
  });
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
    function (this: Element) {
      return boxes.get(this) ?? new DOMRect(0, 0, 1024, 768);
    },
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A button at 100, 40, 120 by 44, and its hotspot. */
function Marked({
  hotspot,
  ...props
}: Partial<HotspotProps> & { hotspot?: React.Ref<HTMLDivElement> }) {
  const [button, setButton] = React.useState<HTMLButtonElement | null>(null);
  return (
    <>
      <button
        type="button"
        ref={(node) => {
          if (node && !boxes.has(node)) place(node, 100, 40, 120, 44);
          setButton(node);
        }}
      >
        Draw a room
      </button>
      <Hotspot ref={hotspot} target={button} {...props} />
    </>
  );
}
const button = () => document.querySelector("button")!;

describe("Hotspot", () => {
  it("is drawn in the theme's portal, hidden from readers, with what it is given", () => {
    const ref = React.createRef<HTMLDivElement>();
    const { container } = render(
      <ThemeProvider>
        <Marked hotspot={ref} className="mine" id="hint" />
      </ThemeProvider>,
    );
    expect(ref.current).toBe(layer());
    expect(layer()).toHaveClass("kozmos-hotspot", "mine");
    expect(layer()).toHaveAttribute("id", "hint");
    expect(layer()).toHaveAttribute("aria-hidden", "true");
    expect(button().parentElement).not.toContainElement(layer());
    expect(container.querySelector("[tabindex]")).toBeNull();
  });

  it("sits on the control's top right corner, and the top left right to left", () => {
    const { rerender } = render(<Marked />);
    expect(at()).toBe("translate(220px, 40px)");
    button().style.direction = "rtl";
    rerender(<Marked />);
    expect(at()).toBe("translate(100px, 40px)");
  });

  it("is placed in its layer's own coordinates", () => {
    render(<Marked />);
    place(layer()!, 60, 10, 800, 600);
    frame();
    expect(at()).toBe("translate(160px, 30px)");
  });

  it("follows the control every frame, and a virtual element and a rect", () => {
    render(<Marked />);
    place(button(), 300, 200, 120, 44);
    frame();
    expect(at()).toBe("translate(420px, 200px)");

    const point = { x: 50, y: 60 };
    const { rerender } = render(
      <Hotspot
        id="point"
        target={{
          getBoundingClientRect: () => new DOMRect(point.x, point.y, 0, 0),
        }}
      />,
    );
    const second = document.querySelector<HTMLElement>("#point span")!;
    expect(second.style.transform).toBe("translate(50px, 60px)");
    point.x = 70;
    frame();
    expect(second.style.transform).toBe("translate(70px, 60px)");
    rerender(
      <Hotspot
        id="point"
        target={{ top: 5, left: 10, width: 20, height: 30 }}
      />,
    );
    expect(second.style.transform).toBe("translate(30px, 5px)");
  });

  it("waits for a ref that is filled later, and for a control with a box", () => {
    const later: { current: HTMLElement | null } = { current: null };
    render(<Hotspot target={later} />);
    expect(dot().style.visibility).toBe("hidden");
    expect(ripples()).toBeNull();
    const control = document.body.appendChild(document.createElement("a"));
    place(control, 0, 0, 0, 0);
    later.current = control;
    frame();
    expect(dot().style.visibility).toBe("hidden");
    place(control, 10, 20, 30, 40);
    frame();
    expect(dot().style.visibility).toBe("visible");
    expect(at()).toBe("translate(40px, 20px)");
    expect(ripples()).toBe("3");
    control.remove();
  });

  it("leaves with a control scrolled out of what holds it", () => {
    render(
      <div data-testid="list" style={{ overflow: "auto" }}>
        <Marked />
      </div>,
    );
    const list = document.querySelector('[data-testid="list"]')!;
    place(list, 0, 40, 400, 300);
    frame();
    expect(dot().style.visibility).toBe("visible");
    place(button(), 100, 20, 120, 44);
    frame();
    expect(dot().style.visibility).toBe("hidden");
    place(button(), 100, 90, 120, 44);
    frame();
    expect(dot().style.visibility).toBe("visible");
  });

  it("ripples three times, then once more when hovered or focused", () => {
    render(<Marked />);
    expect(ripples()).toBe("3");
    expect(dot().style.animationIterationCount).toBe("3");
    fireEvent.pointerEnter(button());
    expect(ripples()).toBe("3");
    fireEvent.animationEnd(dot());
    expect(ripples()).toBeNull();
    fireEvent.pointerEnter(button());
    expect(ripples()).toBe("1");
    expect(dot().style.animationIterationCount).toBe("1");
    fireEvent.animationEnd(dot());
    expect(ripples()).toBeNull();
    fireEvent.focusIn(button());
    expect(ripples()).toBe("1");
  });

  it("ripples three times again on the next control, and lets the last go", () => {
    const both = (
      <>
        <button type="button" id="one" />
        <button type="button" id="two" />
      </>
    );
    const find = (id: string) => ({
      get current() {
        return document.getElementById(id);
      },
    });
    const { rerender } = render(
      <>
        {both}
        <Hotspot target={find("one")} />
      </>,
    );
    fireEvent.animationEnd(dot());
    rerender(
      <>
        {both}
        <Hotspot target={find("two")} />
      </>,
    );
    expect(ripples()).toBe("3");
    fireEvent.animationEnd(dot());
    fireEvent.pointerEnter(document.getElementById("one")!);
    expect(ripples()).toBeNull();
    fireEvent.pointerEnter(document.getElementById("two")!);
    expect(ripples()).toBe("1");
  });

  it("is still where motion is reduced, by the design config or the system", () => {
    const { unmount } = render(
      <DesignConfigProvider config={{ motion: "reduced" }}>
        <ThemeProvider>
          <Marked />
        </ThemeProvider>
      </DesignConfigProvider>,
    );
    expect(at()).not.toBe("");
    expect(ripples()).toBeNull();
    unmount();

    render(<Marked />);
    expect(ripples()).toBe("3");
    media(true);
    frame();
    expect(ripples()).toBeNull();
    fireEvent.pointerEnter(button());
    expect(ripples()).toBeNull();
  });

  it("is gone when it is not visible, and reads its control no longer", () => {
    const { rerender } = render(<Marked visible={false} />);
    expect(layer()).toBeNull();
    rerender(<Marked />);
    expect(layer()).toHaveAttribute("data-state", "open");
    expect(frames).toHaveLength(1);
    rerender(<Marked visible={false} />);
    expect(layer()).toBeNull();
    expect(frames).toHaveLength(0);
  });

  it("is drawn in a modal's own content, which hides the rest", () => {
    render(
      <ThemeProvider>
        <Dialog open>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle>Add a room</DialogTitle>
            <Marked />
          </DialogContent>
        </Dialog>
      </ThemeProvider>,
    );
    expect(document.querySelector('[role="dialog"]')).toContainElement(layer());
  });
});
