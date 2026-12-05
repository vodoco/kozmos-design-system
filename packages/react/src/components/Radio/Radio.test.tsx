import { fireEvent, render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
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
