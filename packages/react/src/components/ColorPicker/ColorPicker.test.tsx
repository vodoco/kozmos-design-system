import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import "@testing-library/jest-dom/vitest";
import { ColorPicker, type ColorPickerLabels } from "./ColorPicker";

afterEach(cleanup);

/** Opens one of the panel's lists and chooses a row in it. */
const choose = (list: string, row: string) => {
  fireEvent.keyDown(screen.getByRole("combobox", { name: list }), {
    key: "Enter",
  });
  fireEvent.keyDown(screen.getByRole("option", { name: row }), {
    key: "Enter",
  });
};
/** Presses a key on one of the panel's sliders. */
const press = (slider: string, key: string, times = 1) => {
  for (let index = 0; index < times; index++)
    fireEvent.keyDown(screen.getByRole("slider", { name: slider }), { key });
};
/** What one of the panel's sliders says it is at. */
const at = (slider: string) =>
  Number(
    screen.getByRole("slider", { name: slider }).getAttribute("aria-valuenow"),
  );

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
    expect(screen.getByRole("slider", { name: "Hue" })).toBeInTheDocument();
    expect(
      screen.getByRole("combobox", { name: "Color palette" }),
    ).toHaveTextContent("Kozmos Design System 2.0");
    expect(screen.queryByLabelText("Hex value")).toBeNull();

    press("Opacity", "ArrowLeft", 28);
    choose("Color format", "RGB");

    expect(onAlphaChange).toHaveBeenLastCalledWith(72);
    expect(onFormatChange).toHaveBeenCalledWith("rgb");

    choose("Color format", "HEX");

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
      if (name === "Hue") press("Hue", "PageUp", 20);
      else
        fireEvent.change(screen.getByLabelText(name), {
          target: { value: "200" },
        });
      expect(at("Hue")).toBe(200);
      expect(screen.getByLabelText("Hue value")).toHaveValue(200);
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

// Nothing was chosen on a slider yet: a grey still has the hue of the colour
// that was there, and it went to red.
describe("ColorPicker's hue on a grey from elsewhere", () => {
  const drawn = () => screen.getByRole("textbox", { name: "Theme" });

  it.each([
    [
      "a preset",
      () =>
        fireEvent.click(screen.getByRole("button", { name: "Use #808080" })),
    ],
    [
      "its hex",
      () => fireEvent.change(drawn(), { target: { value: "#808080" } }),
    ],
  ])("keeps the hue of the colour before it, by %s", (_, grey) => {
    render(
      <ColorPicker
        label="Theme"
        defaultValue="#0F766E"
        defaultOpen
        presets={["#0F766E", "#808080", "#C2410C"]}
      />,
    );
    expect(at("Hue")).toBe(175);
    grey();
    expect(drawn()).toHaveValue("#808080");
    expect(at("Hue")).toBe(175);
    // A colour brings its own.
    fireEvent.click(screen.getByRole("button", { name: "Use #C2410C" }));
    expect(at("Hue")).toBe(17);
    grey();
    expect(at("Hue")).toBe(17);
  });

  it("keeps it where the app sets the grey", () => {
    const { rerender } = render(
      <ColorPicker label="Theme" value="#0F766E" open />,
    );
    rerender(<ColorPicker label="Theme" value="#000000" open />);
    expect(at("Hue")).toBe(175);
  });

  it("keeps it through a hex typed a letter at a time", () => {
    render(<ColorPicker label="Theme" defaultValue="#0F766E" defaultOpen />);
    for (const value of ["", "#", "#8", "#80", "#8080", "#808080"])
      fireEvent.change(drawn(), { target: { value } });
    expect(at("Hue")).toBe(175);
  });

  it("starts a grey at red", () => {
    render(<ColorPicker label="Theme" defaultValue="#808080" defaultOpen />);
    expect(at("Hue")).toBe(0);
  });
});

// Eight bits a channel hold fewer colours than HSL has steps: read back from
// its hex, a step on a dark or a pale colour was the step before it.
describe("ColorPicker keeps the step it was given (GAP-604)", () => {
  it.each(["#111827", "#747B8B", "#C7CAD1", "#374151"])(
    "moves %s's hue by every press of an arrow key, both ways",
    (defaultValue) => {
      render(
        <ColorPicker label="Theme" defaultValue={defaultValue} defaultOpen />,
      );
      const start = at("Hue");
      press("Hue", "ArrowRight", 12);
      expect(at("Hue")).toBe(start + 12);
      press("Hue", "ArrowLeft", 24);
      expect(at("Hue")).toBe(start - 12);
    },
  );

  it("moves a dark colour's saturation, and keeps it at black", () => {
    render(<ColorPicker label="Theme" defaultValue="#111827" defaultOpen />);
    const area = screen.getByRole("button", {
      name: "Choose saturation and lightness",
    });
    for (let index = 0; index < 5; index++)
      fireEvent.keyDown(area, { key: "ArrowRight" });
    expect(screen.getByLabelText("Saturation value")).toHaveValue(44);
    for (let index = 0; index < 2; index++)
      fireEvent.keyDown(area, { key: "ArrowDown", shiftKey: true });
    expect(screen.getByRole("textbox", { name: "Theme" })).toHaveValue(
      "#000000",
    );
    expect(screen.getByLabelText("Saturation value")).toHaveValue(44);
  });

  it("stays at the end of the hues, which is red as their start is", () => {
    render(<ColorPicker label="Theme" defaultOpen />);
    press("Hue", "End");
    expect(at("Hue")).toBe(360);
    press("Hue", "ArrowRight");
    expect(at("Hue")).toBe(360);
  });

  it("follows a colour that is set another way", () => {
    render(<ColorPicker label="Theme" defaultValue="#111827" defaultOpen />);
    press("Hue", "ArrowRight", 3);
    fireEvent.click(screen.getByRole("button", { name: "Use #0F766E" }));
    expect(at("Hue")).toBe(175);
  });
});

describe("ColorPicker's sliders and lists are Kozmos's (GAP-525)", () => {
  it("draws no engine's own range or select", () => {
    const { container } = render(<ColorPicker label="Theme" defaultOpen />);
    expect(container.querySelectorAll("input[type=range]")).toHaveLength(0);
    // Radix keeps a hidden <select> in a form alone.
    expect(container.querySelectorAll("select")).toHaveLength(0);
    expect(screen.getAllByRole("slider")).toHaveLength(2);
    expect(screen.getAllByRole("combobox")).toHaveLength(2);
  });

  it("paints the hues on one slider and the colour's ramp on the other", () => {
    render(<ColorPicker label="Theme" defaultValue="#0F766E" defaultOpen />);
    const paint = (name: string) =>
      screen
        .getByRole("slider", { name })
        .closest<HTMLElement>(".kozmos-slider")!
        .style.getPropertyValue("--kozmos-slider-paint");
    expect(paint("Hue").match(/#[0-9a-f]{6}/g)).toHaveLength(7);
    expect(paint("Opacity")).toContain("transparent calc(0% + 0.625rem)");
    expect(paint("Opacity")).toContain("#0F766E calc(100% + -0.625rem)");
  });

  it.each([
    ["disabled", { disabled: true }],
    ["read-only", { readOnly: true }],
  ])("moves nothing while it is %s", (_, props) => {
    const onValueChange = vi.fn();
    render(
      <ColorPicker
        label="Theme"
        defaultOpen
        onValueChange={onValueChange}
        {...props}
      />,
    );
    press("Hue", "ArrowRight");
    press("Opacity", "ArrowLeft");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(at("Opacity")).toBe(100);
    for (const name of ["Color format", "Color palette"])
      expect(screen.getByRole("combobox", { name })).toBeDisabled();
  });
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

// Each box as a finger leaves it, in e2e/ColorPickerPanel.spec.tsx.
describe("ColorPicker's typed text and its colour (GAP-622)", () => {
  it("keeps the colour there was while half a hex is typed in the field", () => {
    render(
      <ColorPicker
        label="Theme"
        defaultValue="#0F766E"
        defaultOpen
        defaultFormat="hex"
      />,
    );
    const field = screen.getByRole("textbox", { name: "Theme" });
    fireEvent.change(field, { target: { value: "#0F76" } });
    expect(field).toHaveValue("#0F76");
    expect(screen.getByLabelText("Hex value")).toHaveValue("#0F766E");
    expect(screen.getByLabelText("Theme color")).toHaveValue("#0f766e");
    expect(at("Hue")).toBe(175);
    expect(screen.getByRole("button", { name: "Use #135BEC" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("rounds a typed number to a whole one", () => {
    render(<ColorPicker label="Theme" defaultOpen />);
    const hue = screen.getByLabelText("Hue value");
    fireEvent.change(hue, { target: { value: "120.6" } });
    fireEvent.blur(hue);
    expect(hue).toHaveValue(121);
  });
});

describe("ColorPicker's words are the app's (GAP-623)", () => {
  /** Every word, in a language of its own: a name with no "Ω" is English. */
  const labels: ColorPickerLabels = {
    swatch: (label) => `Ω swatch ${label}`,
    show: "Ω show",
    hide: "Ω hide",
    area: "Ω area",
    hue: "Ω hue",
    opacity: "Ω opacity",
    format: "Ω format",
    hexValue: "Ω hex value",
    redValue: "Ω red value",
    greenValue: "Ω green value",
    blueValue: "Ω blue value",
    hueValue: "Ω hue value",
    saturationValue: "Ω saturation value",
    lightnessValue: "Ω lightness value",
    opacityValue: "Ω opacity value",
    palette: "Ω palette",
    presets: (label) => `Ω presets ${label}`,
    preset: (color) => `Ω ${color}`,
  };
  const names = (container: HTMLElement) => [
    ...new Set(
      [...container.querySelectorAll("[aria-label]")].map(
        (part) => part.getAttribute("aria-label")!,
      ),
    ),
  ];

  it("leaves no English in any format, open or closed", () => {
    const read: string[] = [];
    for (const format of ["hex", "rgb", "hsl"] as const) {
      const { container, unmount } = render(
        <ColorPicker
          label="Ω"
          paletteLabel="Ω"
          labels={labels}
          defaultOpen
          defaultFormat={format}
          presets={["#135BEC"]}
        />,
      );
      read.push(...names(container));
      for (const slider of ["Ω hue", "Ω opacity"])
        expect(screen.getByText(slider)).toBeInTheDocument();
      fireEvent.click(screen.getByRole("button", { name: "Ω hide" }));
      read.push(...names(container));
      unmount();
    }
    expect(read.filter((name) => !name.startsWith("Ω"))).toEqual([]);
    // Every word is read by something.
    const written = Object.entries(labels).map(([key, word]) =>
      typeof word === "string"
        ? word
        : word(key === "preset" ? "#135BEC" : "Ω"),
    );
    expect(written.filter((word) => !read.includes(word))).toEqual([]);
  });

  it("keeps English where a word is left out", () => {
    render(
      <ColorPicker label="Theme" labels={{ hue: "Farbton" }} defaultOpen />,
    );
    expect(screen.getByRole("slider", { name: "Farbton" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "Opacity" })).toBeInTheDocument();
  });
});
