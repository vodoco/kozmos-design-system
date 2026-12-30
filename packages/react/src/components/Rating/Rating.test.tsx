import { fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { Rating } from "./Rating";

describe("Rating", () => {
  // The two this file had before the scale became a variant, kept: the second
  // is the plain case — a click that SETS a value — which the rest of this
  // file only ever exercises by clearing one.
  it("renders one option per step of the scale", () => {
    render(<Rating max={5} value={3} />);
    expect(screen.getAllByRole("radio")).toHaveLength(5);
  });

  it("reports the value that was clicked", () => {
    const onChange = vi.fn();
    render(<Rating max={5} onChange={onChange} />);
    fireEvent.click(screen.getAllByRole("radio")[3]);
    expect(onChange).toHaveBeenCalledWith(4);
  });

  it("announces what is chosen, not what the pointer is over", () => {
    // aria-checked read from the hover value, so a pointer passing over the
    // fifth star made a screen reader announce five when the answer was three.
    render(<Rating onChange={vi.fn()} value={3} />);
    const stars = screen.getAllByRole("radio");
    fireEvent.mouseEnter(stars[4]);
    expect(stars[2]).toHaveAttribute("aria-checked", "true");
    expect(stars[4]).toHaveAttribute("aria-checked", "false");
  });

  it("is one tab stop, and the arrows move within it", () => {
    // Five stars meant five tab stops: a keyboard visitor tabbed through the
    // whole scale to get past a rating.
    const onChange = vi.fn();
    render(<Rating onChange={onChange} value={3} />);
    const stars = screen.getAllByRole("radio");
    expect(stars.map((s) => s.tabIndex)).toEqual([-1, -1, 0, -1, -1]);

    fireEvent.keyDown(stars[2], { key: "ArrowRight" });
    expect(onChange).toHaveBeenLastCalledWith(4);
    fireEvent.keyDown(stars[2], { key: "ArrowLeft" });
    expect(onChange).toHaveBeenLastCalledWith(2);
    fireEvent.keyDown(stars[2], { key: "Home" });
    expect(onChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(stars[2], { key: "End" });
    expect(onChange).toHaveBeenLastCalledWith(5);
  });

  it("does not run off either end", () => {
    const onChange = vi.fn();
    render(<Rating onChange={onChange} value={5} />);
    fireEvent.keyDown(screen.getAllByRole("radio")[4], { key: "ArrowRight" });
    expect(onChange).not.toHaveBeenCalled();
  });

  it("clears when the chosen one is chosen again", () => {
    const onChange = vi.fn();
    render(<Rating onChange={onChange} value={3} />);
    fireEvent.click(screen.getAllByRole("radio")[2]);
    expect(onChange).toHaveBeenCalledWith(0);
  });

  it("stays readable when it is read-only", () => {
    // It was a radiogroup of DISABLED radios, which leaves the tab order
    // entirely: a rating meant only to be read could not be reached at all.
    const { container } = render(<Rating readOnly value={4} />);
    expect(
      screen.getByRole("img", { name: "Rated 4 out of 5 stars" }),
    ).toBeVisible();
    expect(container.querySelectorAll("button")).toHaveLength(0);
    expect(screen.queryByRole("radiogroup")).toBeNull();
  });

  describe("read-only halves (decision 181)", () => {
    // What each star draws: full, half or empty, start to end.
    const drawn = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('[role="img"] > *')).map((star) =>
        star.querySelector("[data-rating-half]")
          ? "half"
          : star.matches(".fill-data-yellow")
            ? "full"
            : "empty",
      );

    it.each([
      [4.3, 4.5, ["full", "full", "full", "full", "half"]],
      [4.2, 4, ["full", "full", "full", "full", "empty"]],
      [4.25, 4.5, ["full", "full", "full", "full", "half"]],
      [0.4, 0.5, ["half", "empty", "empty", "empty", "empty"]],
      [2.75, 3, ["full", "full", "full", "empty", "empty"]],
    ])(
      "rounds %s to the nearest half, %s, and says so",
      (value, rounded, stars) => {
        const { container } = render(<Rating readOnly value={value} />);
        expect(
          screen.getByRole("img", {
            name: `Rated ${rounded} out of 5 stars`,
          }),
        ).toBeVisible();
        expect(drawn(container)).toEqual(stars);
      },
    );

    it("gives a caller's label the rounded value it draws", () => {
      const valueLabel = vi.fn(() => "4,5 sur 5");
      render(<Rating readOnly value={4.3} valueLabel={valueLabel} />);
      expect(valueLabel).toHaveBeenCalledWith(4.5, 5, "stars");
      expect(screen.getByRole("img", { name: "4,5 sur 5" })).toBeVisible();
    });

    it("draws the half as the filled star clipped to its inline start", () => {
      // start-0, a logical side: the left half in a left-to-right page and
      // the right half in a right-to-left one, over the same empty star.
      const { container } = render(<Rating readOnly value={1.5} />);
      const half = container.querySelector("[data-rating-half]");
      expect(half).toHaveClass("start-0", "w-1/2", "overflow-hidden");
      expect(half?.querySelector("svg")).toHaveClass(
        "h-6",
        "w-6",
        "fill-data-yellow",
        "text-data-yellow",
      );
      expect(half?.parentElement?.querySelector(":scope > svg")).toHaveClass(
        "h-6",
        "w-6",
        "text-muted-foreground",
      );
    });

    it("leaves editing whole: a half is only ever read", () => {
      const { container } = render(<Rating onChange={vi.fn()} value={4.5} />);
      expect(container.querySelector("[data-rating-half]")).toBeNull();
      expect(
        screen.getAllByRole("radio").map((r) => r.getAttribute("aria-checked")),
      ).toEqual(["false", "false", "false", "false", "false"]);
    });
  });

  it('size="sm" draws every mark at 16, chosen, read and halved (GAP-507)', () => {
    const { container } = render(
      <>
        <Rating onChange={vi.fn()} size="sm" value={3} />
        <Rating readOnly size="sm" value={2.5} />
        <Rating onChange={vi.fn()} size="sm" variant="thumbs" />
        <Rating readOnly size="sm" value={2} variant="thumbs" />
      </>,
    );
    const marks = [...container.querySelectorAll("svg")];
    // Five, five and the half's second, two and two.
    expect(marks).toHaveLength(15);
    for (const mark of marks) expect(mark).toHaveClass("h-4", "w-4");
    for (const option of screen.getAllByRole("radio"))
      expect(option).toHaveAttribute("data-size", "sm");
    render(<Rating data-testid="plain" onChange={vi.fn()} />);
    expect(screen.getByTestId("plain").querySelector("[data-size]")).toBeNull();
  });

  it("takes its words from the caller", () => {
    // "Rating" and "Rate 3 out of 5 stars" were fixed English, and the second
    // says "stars" whatever the scale is.
    render(
      <Rating
        itemLabel={(v) => `Nota ${v}`}
        label="Valoración"
        onChange={vi.fn()}
        value={0}
      />,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Valoración" }),
    ).toBeVisible();
    expect(screen.getByRole("radio", { name: "Nota 1" })).toBeVisible();
  });

  describe("thumbs", () => {
    it("is a choice of two, and only the chosen one fills", () => {
      // Stars mean "at least this many", so four fill. A thumbs-up is not
      // "two thumbs": exactly the one chosen fills.
      const { container } = render(
        <Rating onChange={vi.fn()} value={2} variant="thumbs" />,
      );
      const options = screen.getAllByRole("radio");
      expect(options).toHaveLength(2);
      expect(options[0]).toHaveAttribute("aria-checked", "false");
      expect(options[1]).toHaveAttribute("aria-checked", "true");
      // The chosen thumb is the theme's tint ringed in theme 600, as the
      // natives draw it, not a fill (decision 59).
      const chosen = container.querySelectorAll(".border-primary");
      expect(chosen).toHaveLength(1);
      expect(chosen[0]).toHaveClass(
        "bg-[var(--primitives-colors-theme-0)]",
        "text-primary",
      );
    });

    it("ignores max, and names the two without saying stars", () => {
      render(<Rating max={5} onChange={vi.fn()} variant="thumbs" />);
      expect(screen.getAllByRole("radio")).toHaveLength(2);
      expect(screen.getByRole("radio", { name: "Poor" })).toBeVisible();
      expect(screen.getByRole("radio", { name: "Good" })).toBeVisible();
    });

    it("starts unanswered so a dialog can keep Submit disabled", () => {
      const { container } = render(
        <Rating onChange={vi.fn()} variant="thumbs" />,
      );
      expect(
        screen
          .getAllByRole("radio")
          .every((o) => o.getAttribute("aria-checked") === "false"),
      ).toBe(true);
      expect(container.querySelectorAll(".border-primary")).toHaveLength(0);
    });

    it("does not preview on hover, because there is no scale to preview", () => {
      const { container } = render(
        <Rating onChange={vi.fn()} value={0} variant="thumbs" />,
      );
      fireEvent.mouseEnter(screen.getAllByRole("radio")[1]);
      expect(container.querySelectorAll(".border-primary")).toHaveLength(0);
    });

    describe("up first (GAP-507)", () => {
      const held = (props: Partial<React.ComponentProps<typeof Rating>>) => {
        const onChange = vi.fn();
        function Held() {
          const [value, setValue] = React.useState(0);
          return (
            <Rating
              onChange={(next) => {
                onChange(next);
                setValue(next);
              }}
              thumbsUpFirst
              value={value}
              variant="thumbs"
              {...props}
            />
          );
        }
        render(<Held />);
        return onChange;
      };

      it("draws up before down, and each keeps its value", () => {
        const onChange = held({});
        const [first, second] = screen.getAllByRole("radio");
        expect(first).toHaveAccessibleName("Good");
        expect(second).toHaveAccessibleName("Poor");
        // Unanswered, the first seen is the one tab stop.
        expect(first.tabIndex).toBe(0);
        expect(second.tabIndex).toBe(-1);
        fireEvent.click(first);
        expect(onChange).toHaveBeenLastCalledWith(2);
        fireEvent.click(second);
        expect(onChange).toHaveBeenLastCalledWith(1);
        fireEvent.click(second);
        expect(onChange).toHaveBeenLastCalledWith(0);
      });

      it.each([
        ["left to right", "ltr", "ArrowRight", "ArrowLeft"],
        ["right to left", "rtl", "ArrowLeft", "ArrowRight"],
      ])(
        "the arrows, Home and End follow what is seen, %s",
        (_name, direction, onward, back) => {
          const onChange = held({
            style: { direction: direction as "ltr" | "rtl" },
          });
          const [up, down] = screen.getAllByRole("radio");
          const press = (from: HTMLElement, key: string) =>
            fireEvent.keyDown(from, { key });
          press(up, onward);
          expect(down).toHaveFocus();
          expect(onChange).toHaveBeenLastCalledWith(1);
          press(down, back);
          expect(up).toHaveFocus();
          expect(onChange).toHaveBeenLastCalledWith(2);
          press(up, "ArrowDown");
          expect(down).toHaveFocus();
          press(down, "Home");
          expect(up).toHaveFocus();
          expect(onChange).toHaveBeenLastCalledWith(2);
          press(up, "End");
          expect(down).toHaveFocus();
          expect(onChange).toHaveBeenLastCalledWith(1);
        },
      );

      it("leaves the stars rising", () => {
        render(<Rating onChange={vi.fn()} thumbsUpFirst value={1} />);
        expect(screen.getAllByRole("radio")[0]).toHaveAccessibleName(
          "Rate 1 out of 5 stars",
        );
      });
    });

    it("reads as a rating, not a scale, when read-only", () => {
      render(<Rating readOnly value={1} variant="thumbs" />);
      expect(screen.getByRole("img", { name: "Rated poor" })).toBeVisible();
    });
  });
});
