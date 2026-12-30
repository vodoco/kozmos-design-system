import { fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, it, expect, vi } from "vitest";
import { RadioGroup, RadioGroupItem } from "./Radio";
import "@testing-library/jest-dom/vitest";

describe("RadioGroup", () => {
  it("renders correctly", () => {
    render(
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
        <RadioGroupItem value="b" label="Option B" />
      </RadioGroup>,
    );
    expect(screen.getByRole("radiogroup")).toBeInTheDocument();
    expect(screen.getAllByRole("radio")).toHaveLength(2);
  });

  it("renders label associated with the group", () => {
    render(
      <RadioGroup label="Choose option" defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
      </RadioGroup>,
    );
    const label = screen.getByText("Choose option");
    expect(label).toBeInTheDocument();
    expect(label.tagName).toBe("LABEL");
  });

  it("is named by its label, the app's own name winning (GAP-578)", () => {
    const { rerender } = render(
      <RadioGroup label="Choose option" required defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
      </RadioGroup>,
    );
    // The label's words alone: the mark of a required field is not read.
    expect(
      screen.getByRole("radiogroup", { name: "Choose option" }),
    ).toBeInTheDocument();
    rerender(
      <RadioGroup label="Choose option" aria-label="Floor" defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
      </RadioGroup>,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Floor" }),
    ).toBeInTheDocument();
    rerender(
      <>
        <h2 id="heading">Building</h2>
        <RadioGroup
          label="Choose option"
          aria-labelledby="heading"
          defaultValue="a"
        >
          <RadioGroupItem value="a" label="Option A" />
        </RadioGroup>
      </>,
    );
    expect(
      screen.getByRole("radiogroup", { name: "Building" }),
    ).toBeInTheDocument();
  });

  it("renders error message with aria-describedby linkage", () => {
    render(
      <RadioGroup error="Selection required" defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
      </RadioGroup>,
    );
    const group = screen.getByRole("radiogroup");
    expect(group).toHaveAttribute("aria-invalid", "true");
    expect(group).toHaveAttribute("aria-describedby");

    const errorMessage = screen.getByText("Selection required");
    expect(errorMessage).toBeInTheDocument();
    expect(group.getAttribute("aria-describedby")).toBe(errorMessage.id);
  });

  it("renders item labels with correct htmlFor association", () => {
    render(
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
      </RadioGroup>,
    );
    const radio = screen.getByRole("radio");
    const label = screen.getByText("Option A");
    expect(label).toHaveAttribute("for", radio.id);
  });

  it("renders item error state", () => {
    render(
      <RadioGroup defaultValue="a">
        <RadioGroupItem value="a" label="Option A" error />
      </RadioGroup>,
    );
    const radio = screen.getByRole("radio");
    expect(radio).toHaveAttribute("aria-invalid", "true");
    expect(radio).toHaveClass("h-5", "w-5", "border-destructive");
    expect(screen.getByText("Option A")).toHaveClass("text-destructive-text");
  });
});

describe("RadioGroupItem keys (GAP-296)", () => {
  it.each(["default", "card"] as const)(
    "a %s item calls an app's onKeyDown, then prevents Enter",
    (variant) => {
      const heard: string[] = [];
      render(
        <RadioGroup aria-label="Level" defaultValue="a">
          <RadioGroupItem
            value="a"
            label="Option A"
            variant={variant}
            onKeyDown={(event) =>
              heard.push(`${event.key}:${event.defaultPrevented}`)
            }
          />
          <RadioGroupItem value="b" label="Option B" variant={variant} />
        </RadioGroup>,
      );
      const radio = screen.getAllByRole("radio")[0];
      const enter = fireEvent.keyDown(radio, { key: "Enter" });
      fireEvent.keyDown(radio, { key: "x" });
      // Called first, before Enter is prevented.
      expect(heard).toEqual(["Enter:false", "x:false"]);
      expect(enter).toBe(false);
    },
  );

  it.each([
    ["moves focus", false],
    ["keeps focus when the app prevents the key", true],
  ] as const)("an arrow %s", async (_name, prevent) => {
    render(
      <RadioGroup aria-label="Level" defaultValue="a">
        <RadioGroupItem
          value="a"
          label="Option A"
          onKeyDown={(event) => {
            if (prevent) event.preventDefault();
          }}
        />
        <RadioGroupItem value="b" label="Option B" />
      </RadioGroup>,
    );
    const [first, second] = screen.getAllByRole("radio");
    first.focus();
    fireEvent.keyDown(first, { key: "ArrowDown" });
    // Radix moves focus a task later.
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(document.activeElement).toBe(prevent ? first : second);
  });
});

// Decision 254 (the owner's ruling of 13 Dec): an item's own `checked`
// stays deprecated and ignored until 1.0, as #682 left it, and says so once
// an item in development, so no product loses it silently.
describe("RadioGroupItem's own checked (decision 254)", () => {
  const IGNORED_CHECKED =
    "RadioGroupItem: checked is deprecated and ignored, as the group's value alone chooses an item; it is removed in 1.0. Pass the item's value to the group as its value or defaultValue instead (v-model or default-value in Vue).";

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("chooses nothing, and says so once an item in development", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const levels = (checked: boolean | undefined) => (
      // Strict Mode draws twice and runs each effect twice: still once.
      <React.StrictMode>
        <RadioGroup aria-label="Level" defaultValue="a">
          <RadioGroupItem value="a" label="Option A" checked={false} />
          <RadioGroupItem value="b" label="Option B" checked={checked} />
          <RadioGroupItem value="c" label="Option C" />
        </RadioGroup>
      </React.StrictMode>
    );
    const { rerender } = render(levels(true));
    rerender(levels(true));
    rerender(levels(false));
    const [a, b, c] = screen.getAllByRole("radio");
    // The group's value alone chooses: not b, which says it is checked,
    // and still a, which says it is not.
    expect(a).toHaveAttribute("aria-checked", "true");
    expect(b).toHaveAttribute("aria-checked", "false");
    expect(c).toHaveAttribute("aria-checked", "false");
    expect(b).not.toHaveAttribute("checked");
    // Once for each item that passed it, however often it is drawn.
    expect(warn.mock.calls).toEqual([[IGNORED_CHECKED], [IGNORED_CHECKED]]);
  });

  it("says it as an item is first given it", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const levels = (checked: boolean | undefined) => (
      <RadioGroup aria-label="Level" defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
        <RadioGroupItem value="b" label="Option B" checked={checked} />
      </RadioGroup>
    );
    const { rerender } = render(levels(undefined));
    expect(warn).not.toHaveBeenCalled();
    rerender(levels(true));
    rerender(levels(undefined));
    rerender(levels(true));
    expect(warn.mock.calls).toEqual([[IGNORED_CHECKED]]);
    expect(screen.getAllByRole("radio")[0]).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("says nothing without it, and nothing in production", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    const { unmount } = render(
      <RadioGroup aria-label="Level" defaultValue="a">
        <RadioGroupItem value="a" label="Option A" />
        <RadioGroupItem value="b" label="Option B" variant="card" />
        <RadioGroupItem value="c" label="Option C" variant="tile" />
      </RadioGroup>,
    );
    expect(warn).not.toHaveBeenCalled();
    unmount();
    vi.stubEnv("NODE_ENV", "production");
    render(
      <RadioGroup aria-label="Level" defaultValue="a">
        <RadioGroupItem value="a" label="Option A" checked />
      </RadioGroup>,
    );
    expect(warn).not.toHaveBeenCalled();
  });
});
