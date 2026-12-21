import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { ColorPicker } from "./ColorPicker";

afterEach(cleanup);

describe("ColorPicker", () => {
  it("keeps popup state on the toggle, not the textbox, and merges descriptions", () => {
    render(
      <>
        <p id="hint">Brand guidance</p>
        <ColorPicker
          label="Color"
          error="Choose a color"
          aria-invalid={false}
          aria-describedby="hint"
        />
      </>,
    );
    const input = screen.getByRole("textbox", { name: "Color" });
    expect(input).not.toHaveAttribute("aria-expanded");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Brand guidance Choose a color");
    expect(
      screen.getByRole("button", { name: "Show color picker" }),
    ).toHaveAttribute("aria-expanded", "false");
  });
  it("renders an editable hex field with a label", () => {
    render(<ColorPicker label="Brand color" defaultValue="#135bec" />);

    expect(screen.getByRole("textbox", { name: "Brand color" })).toHaveValue(
      "#135BEC",
    );
  });

  it("emits normalized values from text and native color input changes", () => {
    const onValueChange = vi.fn();
    render(<ColorPicker label="Brand color" onValueChange={onValueChange} />);

    fireEvent.change(screen.getByRole("textbox", { name: "Brand color" }), {
      target: { value: "#abc" },
    });
    fireEvent.change(screen.getByLabelText("Brand color color"), {
      target: { value: "#7c3aed" },
    });

    expect(onValueChange).toHaveBeenNthCalledWith(1, "#AABBCC");
    expect(onValueChange).toHaveBeenNthCalledWith(2, "#7C3AED");
  });

  it("renders preset buttons that can choose a color", () => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        defaultOpen
        label="Theme"
        presets={["#135bec", "#0f766e"]}
        onValueChange={onValueChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Use #0F766E" }));

    expect(onValueChange).toHaveBeenCalledWith("#0F766E");
  });

  it("exposes responsive picker controls when expanded", () => {
    const onOpenChange = vi.fn();
    const onAlphaChange = vi.fn();
    const onFormatChange = vi.fn();

    render(
      <ColorPicker
        label="Theme"
        onAlphaChange={onAlphaChange}
        onFormatChange={onFormatChange}
        onOpenChange={onOpenChange}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Show color picker" }));

    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(
      screen.getByRole("button", { name: "Choose saturation and lightness" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Hue")).toBeInTheDocument();
    expect(screen.getByLabelText("Color palette")).toHaveValue(
      "Kozmos Design System 2.0",
    );
    expect(screen.queryByLabelText("Hex value")).toBeNull();

    fireEvent.change(screen.getByLabelText("Opacity"), {
      target: { value: "72" },
    });
    fireEvent.change(screen.getByLabelText("Color format"), {
      target: { value: "rgb" },
    });

    expect(onAlphaChange).toHaveBeenCalledWith(72);
    expect(onFormatChange).toHaveBeenCalledWith("rgb");

    fireEvent.change(screen.getByLabelText("Color format"), {
      target: { value: "hex" },
    });

    expect(screen.getByLabelText("Hex value")).toHaveValue("#135BEC");
  });

  it("links helper and error text through aria-describedby", () => {
    const { rerender } = render(
      <ColorPicker label="Theme" helperText="Use a six digit hex value." />,
    );

    const helper = screen.getByText("Use a six digit hex value.");
    expect(screen.getByRole("textbox", { name: "Theme" })).toHaveAttribute(
      "aria-describedby",
      helper.id,
    );

    rerender(<ColorPicker label="Theme" error="Color is required." />);

    const error = screen.getByText("Color is required.");
    expect(screen.getByRole("textbox", { name: "Theme" })).toHaveAttribute(
      "aria-describedby",
      error.id,
    );
    expect(screen.getByRole("textbox", { name: "Theme" })).toHaveAttribute(
      "aria-invalid",
      "true",
    );
  });

  it("can hide preset controls for compact forms", () => {
    render(<ColorPicker showPresets={false} />);

    expect(screen.queryByRole("group", { name: /presets/i })).toBeNull();
  });
});

describe("a controlled ColorPicker's hex field (GAP-318)", () => {
  /** A picker whose owner takes every colour it hears, as a form's state does. */
  function Owner({
    onValueChange,
  }: {
    onValueChange: (value: string) => void;
  }) {
    const [value, setValue] = React.useState("#135BEC");
    return (
      <ColorPicker
        label="Brand color"
        defaultOpen
        defaultFormat="hex"
        value={value}
        onValueChange={(next) => {
          onValueChange(next);
          setValue(next);
        }}
      />
    );
  }

  it.each(["Brand color", "Hex value"])(
    "keeps each character typed in %s, and reports the colour once it is whole",
    (name) => {
      const onValueChange = vi.fn();
      render(<Owner onValueChange={onValueChange} />);
      const field = screen.getByLabelText(name, { selector: "input" });
      // One character deleted is kept, though it is no colour yet.
      fireEvent.change(field, { target: { value: "#135BE" } });
      expect(field).toHaveValue("#135BE");
      let typed = "";
      for (const character of "#0F766E") {
        typed += character;
        fireEvent.change(field, { target: { value: typed } });
        expect(field).toHaveValue(typed);
      }
      // #0F7 is a whole colour on the way, as it is uncontrolled.
      expect(onValueChange.mock.calls).toEqual([["#00FF77"], ["#0F766E"]]);
    },
  );

  it("still shows the owner's colour when it refuses a whole one, or sets another", () => {
    const { rerender } = render(
      <ColorPicker label="Brand color" value="#135BEC" />,
    );
    const field = screen.getByRole("textbox", { name: "Brand color" });
    fireEvent.change(field, { target: { value: "#0F766E" } });
    expect(field).toHaveValue("#135BEC");
    fireEvent.change(field, { target: { value: "#13" } });
    expect(field).toHaveValue("#13");
    rerender(<ColorPicker label="Brand color" value="#7C3AED" />);
    expect(field).toHaveValue("#7C3AED");
    // What was typed is gone once the owner moves past it: its colour coming
    // back draws the colour, not the old text.
    rerender(<ColorPicker label="Brand color" value="#135BEC" />);
    expect(field).toHaveValue("#135BEC");
  });
});

describe("ColorPicker's hue on a grey (GAP-319)", () => {
  const hueOf = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map(
      (at) => parseInt(hex.slice(at, at + 2), 16) / 255,
    );
    const max = Math.max(r, g, b);
    const delta = max - Math.min(r, g, b);
    const h =
      max === r
        ? ((g - b) / delta) % 6
        : max === g
          ? (b - r) / delta + 2
          : (r - g) / delta + 4;
    return (h * 60 + 360) % 360;
  };

  it.each([
    ["the hue slider", "Hue"],
    ["the Hue value field", "Hue value"],
  ])(
    "holds a hue chosen on a grey by %s, and colours it once saturation is raised",
    (_, name) => {
      const onValueChange = vi.fn();
      render(
        <ColorPicker
          label="Theme"
          defaultValue="#808080"
          defaultOpen
          defaultFormat="hsl"
          onValueChange={onValueChange}
        />,
      );
      const hue = screen.getByLabelText(name, { selector: "input" });
      fireEvent.change(hue, { target: { value: "200" } });
      expect(hue).toHaveValue(name === "Hue" ? "200" : 200);
      fireEvent.keyDown(
        screen.getByRole("button", { name: "Choose saturation and lightness" }),
        { key: "ArrowRight", shiftKey: true },
      );
      const raised = onValueChange.mock.calls.at(-1)![0] as string;
      expect(raised).not.toBe("#808080");
      expect(Math.abs(hueOf(raised) - 200)).toBeLessThanOrEqual(3);
    },
  );
});

describe("ColorPicker's colour-area thumb (GAP-317)", () => {
  it("is ringed and outlined in token roles, with no raw colour of its own", () => {
    render(<ColorPicker label="Theme" defaultOpen />);
    const thumb = screen
      .getByRole("button", { name: "Choose saturation and lightness" })
      .querySelector("span") as HTMLElement;
    const raw = [...thumb.classList].filter((name) =>
      /(white|black|rgba?\(|#[0-9a-f]{3,8}\b)/i.test(name),
    );
    expect(raw).toEqual([]);
    expect(thumb).toHaveClass("border-background", "ring-1", "ring-input");
  });
});
