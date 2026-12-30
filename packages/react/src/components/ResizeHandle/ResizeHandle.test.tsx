import * as React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import { ResizeHandle, type ResizeHandleProps } from "./ResizeHandle";

const handle = () => screen.getByRole("separator");
const width = () => Number(handle().getAttribute("aria-valuenow"));
const key = (name: string, init = {}) =>
  fireEvent.keyDown(handle(), { key: name, ...init });

/** A pointer at x; `id` is which finger. */
const pointer = (
  type: "pointerDown" | "pointerMove" | "pointerUp" | "lostPointerCapture",
  clientX: number,
  { id = 1, button = 0 } = {},
) => fireEvent[type](handle(), { clientX, pointerId: id, button });
/** From one x to another, and up; then the click a browser sends. */
const drag = (from: number, ...to: number[]) => {
  pointer("pointerDown", from);
  for (const x of to) pointer("pointerMove", x);
  pointer("pointerUp", to[to.length - 1]!);
  fireEvent.click(handle(), { detail: 1 });
};
const press = () => {
  pointer("pointerDown", 200);
  pointer("pointerUp", 200);
  fireEvent.click(handle(), { detail: 1 });
};

const draw = (props: Partial<ResizeHandleProps> = {}, rtl = false) => {
  const onValueChange = vi.fn();
  const onValueCommit = vi.fn();
  render(
    <div dir={rtl ? "rtl" : "ltr"} style={{ direction: rtl ? "rtl" : "ltr" }}>
      <ResizeHandle
        min={160}
        max={400}
        defaultValue={240}
        style={{ direction: rtl ? "rtl" : "ltr" }}
        onValueChange={onValueChange}
        onValueCommit={onValueCommit}
        {...props}
      />
    </div>,
  );
  return { onValueChange, onValueCommit };
};

afterEach(() => vi.restoreAllMocks());

describe("ResizeHandle", () => {
  it("is a focusable separator with the panel's width and its limits", async () => {
    draw();
    expect(handle()).toHaveAccessibleName("Resize panel");
    expect(handle()).toHaveAttribute("tabindex", "0");
    expect(handle()).toHaveAttribute("aria-orientation", "vertical");
    expect(handle()).toHaveAttribute("aria-valuenow", "240");
    expect(handle()).toHaveAttribute("aria-valuemin", "160");
    expect(handle()).toHaveAttribute("aria-valuemax", "400");
    expect((await axe(handle().parentElement!)).violations).toEqual([]);
  });

  it("starts at its least width when no width is given", () => {
    draw({ defaultValue: undefined });
    expect(width()).toBe(160);
  });

  it("takes the product's words, or the element that names it", () => {
    draw({ label: "Resize the assistant" });
    expect(handle()).toHaveAccessibleName("Resize the assistant");
    expect(handle()).not.toHaveAttribute("aria-labelledby");
  });

  it("moves the way an arrow points, a step at a time, within its limits", () => {
    const { onValueChange, onValueCommit } = draw();
    key("ArrowRight");
    expect(width()).toBe(256);
    key("ArrowLeft");
    key("ArrowLeft");
    expect(width()).toBe(224);
    key("End");
    expect(width()).toBe(400);
    key("ArrowRight");
    expect(width()).toBe(400);
    key("Home");
    expect(width()).toBe(160);
    key("ArrowLeft");
    expect(width()).toBe(160);
    // Nothing is told where nothing changed.
    const told = [[256], [240], [224], [400], [160]];
    expect(onValueChange.mock.calls).toEqual(told);
    expect(onValueCommit.mock.calls).toEqual(told);
  });

  it("takes the app's step", () => {
    draw({ step: 50 });
    key("ArrowRight");
    expect(width()).toBe(290);
  });

  it.each([
    ["a panel at the end", { panelPlacement: "end" }, false],
    ["right to left", {}, true],
  ] as const)("%s grows as the handle moves left", (_name, props, rtl) => {
    draw(props, rtl);
    key("ArrowLeft");
    expect(width()).toBe(256);
    drag(200, 180);
    expect(width()).toBe(276);
  });

  it("a panel at the end, right to left, grows as it moves right", () => {
    draw({ panelPlacement: "end" }, true);
    key("ArrowRight");
    expect(width()).toBe(256);
    drag(200, 220);
    expect(width()).toBe(276);
  });

  it("leaves the arrows with a modifier, and every other key, alone", () => {
    draw();
    for (const name of ["ctrlKey", "metaKey", "altKey"])
      expect(key("ArrowRight", { [name]: true })).toBe(true);
    expect(key("ArrowUp")).toBe(true);
    expect(key("Tab")).toBe(true);
    expect(width()).toBe(240);
    expect(key("ArrowRight")).toBe(false);
  });

  it("follows a drag past the handle, and says the width once at its end", () => {
    const { onValueChange, onValueCommit } = draw();
    const capture = vi.spyOn(Element.prototype, "setPointerCapture");
    pointer("pointerDown", 240);
    expect(capture).toHaveBeenCalledWith(1);
    pointer("pointerMove", 242);
    expect(width()).toBe(240);
    expect(handle()).not.toHaveAttribute("data-dragging");
    pointer("pointerMove", 300);
    expect(width()).toBe(300);
    expect(handle()).toHaveAttribute("data-dragging");
    pointer("pointerMove", 900);
    expect(width()).toBe(400);
    pointer("pointerMove", 20);
    expect(width()).toBe(160);
    expect(onValueCommit).not.toHaveBeenCalled();
    pointer("pointerUp", 20);
    pointer("lostPointerCapture", 20);
    expect(handle()).not.toHaveAttribute("data-dragging");
    expect(onValueChange.mock.calls).toEqual([[300], [400], [160]]);
    expect(onValueCommit.mock.calls).toEqual([[160]]);
    pointer("pointerMove", 300);
    expect(width()).toBe(160);
  });

  it("ends a drag the browser took away", () => {
    const { onValueCommit } = draw();
    pointer("pointerDown", 240);
    pointer("pointerMove", 260);
    pointer("lostPointerCapture", 260);
    expect(handle()).not.toHaveAttribute("data-dragging");
    expect(onValueCommit.mock.calls).toEqual([[260]]);
  });

  it("ignores a second pointer while one is down, and other buttons", () => {
    draw();
    pointer("pointerDown", 240);
    pointer("pointerDown", 100, { id: 2 });
    pointer("pointerMove", 180, { id: 2 });
    expect(width()).toBe(240);
    pointer("pointerUp", 180, { id: 2 });
    pointer("pointerMove", 250);
    expect(width()).toBe(250);
    pointer("pointerUp", 250);
    pointer("pointerDown", 250, { button: 2 });
    pointer("pointerMove", 300);
    expect(width()).toBe(250);
  });

  it("stays open at its least width unless the app lets it collapse", () => {
    draw();
    drag(240, 10);
    expect(width()).toBe(160);
    key("Enter");
    press();
    expect(width()).toBe(160);
  });

  it("collapses past half its least width, and opens again on the way back", () => {
    const { onValueCommit } = draw({ collapsible: true });
    expect(handle()).toHaveAttribute("aria-valuemin", "0");
    pointer("pointerDown", 240);
    pointer("pointerMove", 85);
    expect(width()).toBe(160);
    pointer("pointerMove", 75);
    expect(width()).toBe(0);
    expect(handle()).toHaveAttribute("data-collapsed");
    pointer("pointerMove", 90);
    expect(width()).toBe(160);
    pointer("pointerMove", 60);
    pointer("pointerUp", 60);
    // The click that ends a drag is no press.
    fireEvent.click(handle(), { detail: 1 });
    expect(width()).toBe(0);
    expect(onValueCommit.mock.calls).toEqual([[0]]);
    // It comes back as wide as it was before the drag.
    press();
    expect(width()).toBe(240);
  });

  it("collapses on a press and on Enter, and comes back as it was", () => {
    const { onValueCommit } = draw({ collapsible: true });
    press();
    expect(width()).toBe(0);
    press();
    expect(width()).toBe(240);
    key("ArrowRight");
    key("Enter");
    expect(width()).toBe(0);
    key("Enter");
    expect(width()).toBe(256);
    // A screen reader's press has no pointer.
    fireEvent.click(handle(), { detail: 0 });
    expect(width()).toBe(0);
    expect(onValueCommit.mock.calls).toEqual([
      [0],
      [240],
      [256],
      [0],
      [256],
      [0],
    ]);
  });

  it("a collapsed panel opens at its least by the arrow that widens it", () => {
    draw({ collapsible: true, defaultValue: 0 });
    key("ArrowLeft");
    expect(width()).toBe(0);
    key("ArrowRight");
    expect(width()).toBe(160);
  });

  it("a panel drawn collapsed opens at its least width", () => {
    draw({ collapsible: true, defaultValue: 0 });
    press();
    expect(width()).toBe(160);
  });

  it("waits for the app when it is controlled", () => {
    const { onValueChange } = draw({ value: 240 });
    key("ArrowRight");
    drag(200, 230);
    expect(onValueChange.mock.calls).toEqual([[256], [270]]);
    expect(width()).toBe(240);
  });

  it("follows a controlled width, and remembers it", () => {
    const Owner = () => {
      const [value, setValue] = React.useState(200);
      return (
        <>
          <button onClick={() => setValue(320)}>Wide</button>
          <ResizeHandle
            min={160}
            max={400}
            collapsible
            value={value}
            onValueChange={setValue}
          />
        </>
      );
    };
    render(<Owner />);
    fireEvent.click(screen.getByText("Wide"));
    expect(width()).toBe(320);
    press();
    expect(width()).toBe(0);
    press();
    expect(width()).toBe(320);
  });

  it("calls the app's handlers first, and stands back when they prevent it", () => {
    const onKeyDown = vi.fn((event: React.KeyboardEvent) =>
      event.preventDefault(),
    );
    draw({ onKeyDown, className: "mine", id: "edge" });
    key("ArrowRight");
    expect(onKeyDown).toHaveBeenCalledTimes(1);
    expect(width()).toBe(240);
    expect(handle()).toHaveClass("kozmos-resize-handle", "mine");
    expect(handle()).toHaveAttribute("id", "edge");
  });

  it("gives its element to a ref", () => {
    const ref = React.createRef<HTMLDivElement>();
    render(<ResizeHandle ref={ref} min={0} max={10} />);
    expect(ref.current).toBe(handle());
  });
});
