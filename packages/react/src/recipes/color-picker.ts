/**
 * ColorPicker's recipe: the classes its swatch, field, toggle, panel,
 * colour area, sliders, value fields and presets are drawn with, the
 * backgrounds each is painted with, and the colour arithmetic between hex,
 * RGB and HSL, for every framework that draws one. React's `ColorPicker`
 * and Vue's `KozmosColorPicker` draw and compute from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */
import { cn } from "../utils";
import { zoomedRem } from "./kiosk";
import { SLIDER_PAINTED_CLASS, sliderPaint } from "./slider";

/** The presets a ColorPicker offers when it is given none. */
export const COLOR_PICKER_DEFAULT_PRESETS = [
  "#135BEC",
  "#8FB4FF",
  "#7C3AED",
  "#0F766E",
  "#1492A6",
  "#2E97CC",
  "#0EA5E9",
  "#38BDF8",
  "#C2410C",
  "#B91C1C",
  "#A16207",
  "#CA8A04",
  "#15803D",
  "#22C55E",
  "#BE185D",
  "#EC4899",
  "#4F46E5",
  "#6366F1",
  "#7E22CE",
  "#A855F7",
  "#111827",
  "#374151",
  "#747B8B",
  "#C7CAD1",
];

/** What a hex field accepts: three or six hex digits, with or without `#`. */
export const COLOR_PICKER_HEX_PATTERN = "^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$";

export interface ColorPickerRgb {
  r: number;
  g: number;
  b: number;
}

export interface ColorPickerHsl {
  h: number;
  s: number;
  l: number;
}

export function colorPickerClamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** A hex colour as `#RRGGBB`, upper case; `fallback` for anything else. */
export function normalizeHexColor(
  value: string | undefined,
  fallback = "#135BEC",
) {
  const raw = typeof value === "string" ? value.trim() : "";
  const hex = raw.replace(/^#/, "");

  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return `#${hex
      .split("")
      .map((part) => part + part)
      .join("")
      .toUpperCase()}`;
  }

  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return `#${hex.toUpperCase()}`;
  }

  return fallback;
}

/** Whether a text is a whole hex colour, three or six digits. */
export function isHexColor(value: string | undefined) {
  const raw = typeof value === "string" ? value.trim() : "";
  const hex = raw.replace(/^#/, "");
  return /^[0-9a-fA-F]{3}$/.test(hex) || /^[0-9a-fA-F]{6}$/.test(hex);
}

/**
 * What a controlled picker's hex field has had typed into it, and the
 * owner's colour it was typed over.
 */
export interface ColorPickerDraft {
  text: string;
  over: string;
}

/**
 * The text a controlled hex field shows (GAP-318): what was typed while it
 * is no colour yet and the owner's colour has not moved since, or while the
 * owner has taken the colour it is; otherwise the owner's colour, so a
 * whole colour the owner refuses, or a colour it sets, is drawn. An
 * uncontrolled field shows its own text.
 */
export function colorPickerFieldText(
  value: string,
  draft: ColorPickerDraft | null,
) {
  if (!draft) return value;
  if (isHexColor(draft.text))
    return isHexColor(value) &&
      normalizeHexColor(draft.text) === normalizeHexColor(value)
      ? draft.text
      : value;
  return draft.over === value ? draft.text : value;
}

export function hexToRgb(value: string): ColorPickerRgb {
  const hex = normalizeHexColor(value).slice(1);
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
  };
}

function componentToHex(value: number) {
  return colorPickerClamp(Math.round(value), 0, 255)
    .toString(16)
    .padStart(2, "0");
}

export function rgbToHex({ r, g, b }: ColorPickerRgb) {
  return `#${componentToHex(r)}${componentToHex(g)}${componentToHex(
    b,
  )}`.toUpperCase();
}

export function rgbToHsl({ r, g, b }: ColorPickerRgb): ColorPickerHsl {
  const red = r / 255;
  const green = g / 255;
  const blue = b / 255;
  const max = Math.max(red, green, blue);
  const min = Math.min(red, green, blue);
  const lightness = (max + min) / 2;
  const delta = max - min;

  if (delta === 0) {
    return { h: 0, s: 0, l: Math.round(lightness * 100) };
  }

  const saturation =
    lightness > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let hue = 0;
  if (max === red) hue = (green - blue) / delta + (green < blue ? 6 : 0);
  if (max === green) hue = (blue - red) / delta + 2;
  if (max === blue) hue = (red - green) / delta + 4;

  return {
    h: Math.round(hue * 60),
    s: Math.round(saturation * 100),
    l: Math.round(lightness * 100),
  };
}

/**
 * A colour's HSL, as it was last chosen while the colour is still the one
 * that gives. Eight bits a channel hold fewer colours than HSL has steps, so
 * a dark, pale or grey colour's HSL read back from its hex can be the step
 * before: the arrow keys then went nowhere (GAP-604), a hue of 360 jumped to
 * 0, and black, white and every grey lost the hue and the saturation chosen
 * on them. A grey from elsewhere has `shownHue`, the hue of the last colour
 * there was, which colours it once saturation is raised (GAP-319). Both are
 * null until there is one.
 */
export function colorPickerHeldHsl(
  value: string,
  chosen: ColorPickerHsl | null,
  shownHue: number | null,
): ColorPickerHsl {
  if (chosen && rgbToHex(hslToRgb(chosen)) === normalizeHexColor(value))
    return chosen;
  const hsl = rgbToHsl(hexToRgb(value));
  return hsl.s === 0 && shownHue !== null ? { ...hsl, h: shownHue } : hsl;
}

/** An HSL within its bounds and whole, as the picker keeps the one chosen. */
export function colorPickerBoundHsl({ h, s, l }: ColorPickerHsl) {
  return {
    h: colorPickerClamp(Math.round(h), 0, 360),
    s: colorPickerClamp(Math.round(s), 0, 100),
    l: colorPickerClamp(Math.round(l), 0, 100),
  };
}

export function hslToRgb({ h, s, l }: ColorPickerHsl): ColorPickerRgb {
  const hue = (((h % 360) + 360) % 360) / 360;
  const saturation = colorPickerClamp(s, 0, 100) / 100;
  const lightness = colorPickerClamp(l, 0, 100) / 100;

  if (saturation === 0) {
    const value = Math.round(lightness * 255);
    return { r: value, g: value, b: value };
  }

  const q =
    lightness < 0.5
      ? lightness * (1 + saturation)
      : lightness + saturation - lightness * saturation;
  const p = 2 * lightness - q;
  const hueToRgb = (offset: number) => {
    let t = hue + offset;
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  return {
    r: Math.round(hueToRgb(1 / 3) * 255),
    g: Math.round(hueToRgb(0) * 255),
    b: Math.round(hueToRgb(-1 / 3) * 255),
  };
}

/**
 * The ids the field is described by: its description's, then its string
 * error's or else its helper's, space-separated ("" for none).
 */
export function colorPickerDescribedBy({
  hasDescription,
  descriptionId,
  error,
  errorId,
  helperId,
  helperText,
}: {
  hasDescription: boolean;
  descriptionId?: string;
  error?: boolean | string;
  errorId?: string;
  helperId?: string;
  helperText?: string;
}) {
  return [
    hasDescription ? descriptionId : null,
    error && typeof error === "string" ? errorId : helperText ? helperId : null,
  ]
    .filter(Boolean)
    .join(" ");
}

/**
 * The colour area's step for an arrow key, and the HSL it moves to, or null
 * for a key the area does not take. Shift steps ten.
 */
export function colorPickerAreaKey(
  key: string,
  shiftKey: boolean,
  hsl: ColorPickerHsl,
): ColorPickerHsl | null {
  const step = shiftKey ? 10 : 1;
  if (key === "ArrowRight")
    return { ...hsl, s: colorPickerClamp(hsl.s + step, 0, 100) };
  if (key === "ArrowLeft")
    return { ...hsl, s: colorPickerClamp(hsl.s - step, 0, 100) };
  if (key === "ArrowUp")
    return { ...hsl, l: colorPickerClamp(hsl.l + step, 0, 100) };
  if (key === "ArrowDown")
    return { ...hsl, l: colorPickerClamp(hsl.l - step, 0, 100) };
  return null;
}

/** The saturation and lightness a pointer at (x, y) in the area's box picks. */
export function colorPickerAreaPoint(
  rect: { left: number; top: number; width: number; height: number },
  clientX: number,
  clientY: number,
) {
  const s = colorPickerClamp(
    ((clientX - rect.left) / rect.width) * 100,
    0,
    100,
  );
  const l = colorPickerClamp(
    100 - ((clientY - rect.top) / rect.height) * 100,
    0,
    100,
  );
  return { s: Math.round(s), l: Math.round(l) };
}

/** The hue at full saturation and half lightness, the area's right edge. */
export function colorPickerHueColor(hsl: ColorPickerHsl) {
  return rgbToHex(hslToRgb({ h: hsl.h, s: 100, l: 50 }));
}

/** The area's paint: black up from the bottom over white to the hue. */
export function colorPickerAreaBackground(hueColor: string) {
  return `linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, ${hueColor})`;
}

/** The hue slider's paint: every hue, from red round to red. */
export const COLOR_PICKER_HUE_PAINT = sliderPaint([
  "#ff0000",
  "#ffff00",
  "#00ff00",
  "#00ffff",
  "#0000ff",
  "#ff00ff",
  "#ff0000",
]);

/** The opacity slider's paint: clear to the colour. */
export function colorPickerOpacityPaint(color: string) {
  return sliderPaint(["transparent", color]);
}

/**
 * The presets' columns: as many swatches as fit, the first on the panel's
 * start edge and the last on its end (owned CSS spreads them).
 */
export const COLOR_PICKER_PRESET_COLUMNS = `repeat(auto-fill, ${zoomedRem(2)})`;

/** The field and its panel. */
export const COLOR_PICKER_CLASS =
  "kozmos-color-picker w-full min-w-0 space-y-2";
/** The row the swatch, the field and the toggle sit in. */
export const COLOR_PICKER_ROW_CLASS =
  "relative flex w-full min-w-0 items-center";
/** The native colour input drawn as the field's swatch (owned CSS: GAP-174). */
export const COLOR_PICKER_SWATCH_CLASS =
  "kozmos-reset kozmos-color-picker-swatch";
/**
 * The label that holds the swatch over the field's start, and on touch its
 * 44 target (GAP-523): a press there is a press on the swatch.
 */
export const COLOR_PICKER_SWATCH_LABEL_CLASS =
  "kozmos-color-picker-swatch-label";
/**
 * The text field's own classes after Input's: the owned classes hold the
 * room in WebKit; the utilities, scoped and nearer, let a caller's class
 * win where @scope reaches the field (Chromium, Firefox).
 */
export const COLOR_PICKER_INPUT_CLASS =
  "kozmos-color-picker-input kozmos-color-picker-value";
export const COLOR_PICKER_INPUT_ROOM_CLASS =
  "min-w-0 uppercase tabular-nums pl-12 pr-12";
export const COLOR_PICKER_TOGGLE_CLASS =
  "kozmos-color-picker-toggle inline-flex h-9 w-9 items-center justify-center rounded-icon-control text-muted-foreground ring-offset-background transition hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:text-disabled-foreground";
export const COLOR_PICKER_TOGGLE_ICON_CLASS = "h-4 w-4";
export const COLOR_PICKER_PANEL_CLASS =
  "w-full min-w-0 space-y-3 rounded-control border bg-popover p-3 text-popover-foreground shadow-overlay";
/**
 * Nested inside the popover at p-3 plus its 1px border, so the area's
 * radius is the popover's minus 13 — R_outer = R_inner + padding, see
 * docs/nested-radius.md. Figma derives the same number. A finger on it
 * chooses: `touch-none`, or the page took the drag and scrolled (GAP-625).
 */
export const COLOR_PICKER_AREA_CLASS =
  "relative block h-36 w-full touch-none overflow-hidden rounded-[calc(var(--semantics-radius-control)*1px_-_13px)] border ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed";
/**
 * The colour area's thumb: a ring of the page's own surface over the colour
 * and a 1px outline of the input border role around it (GAP-317), each a
 * token role in both themes, so one stands clear of a dark colour and the
 * other of a light one. They were raw white and black at 45%.
 */
export const COLOR_PICKER_AREA_THUMB_CLASS =
  "absolute h-5 w-5 rounded-pill border-2 border-background ring-1 ring-input";
/**
 * The label a value's box sits in, which holds its 44 target on touch
 * (GAP-523): a press there is a press on the box. An <input> draws no
 * ::after of its own.
 */
export const COLOR_PICKER_TARGET_CLASS =
  "kozmos-color-picker-target flex min-w-0 flex-1 basis-11";
/** The one hex box, which holds seven signs. */
export const COLOR_PICKER_HEX_TARGET_CLASS = "basis-24";
/** The hue and opacity sliders: Kozmos's Slider, its track the scale. */
export const COLOR_PICKER_SLIDER_CLASS = SLIDER_PAINTED_CLASS;
/**
 * The panel's value boxes, the swatch and the field's room are owned CSS:
 * WebKit applies no scoped utility to an <input> (GAP-174).
 */
export const COLOR_PICKER_CONTROL_CLASS =
  "kozmos-reset kozmos-color-picker-control";
export const COLOR_PICKER_VALUE_CLASS = "kozmos-color-picker-value";
/**
 * The format and the values on one row, which the values' boxes fill between
 * them; those that find no room in it fill the next.
 */
export const COLOR_PICKER_VALUES_CLASS =
  "kozmos-color-picker-values flex w-full min-w-0 flex-wrap gap-2";
/** What holds the format's Select: as wide as its words and their chevron. */
export const COLOR_PICKER_FORMAT_CLASS = "w-[4.5rem] shrink-0";
/**
 * The trigger of the panel's two Selects, the format's and the palette's: 36
 * tall as the value boxes beside them, 44 to press. Read-only, its words are
 * there to be read.
 */
export function colorPickerSelectClass({
  format = false,
  readOnly = false,
}: { format?: boolean; readOnly?: boolean } = {}) {
  return cn(
    "kozmos-tap-target relative h-9",
    format && "px-2",
    readOnly && "disabled:text-foreground",
  );
}
export const COLOR_PICKER_PRESETS_CLASS = "kozmos-color-picker-presets";
/**
 * A preset swatch, ringed while it is the colour chosen. A rounded square,
 * as the field's is (decision 318), its corner the same quarter of its side:
 * 8 of 32, half a control's, where the field's is 6 of 24. On the control's
 * whole 16 it drew a circle.
 */
export function colorPickerPresetClass(selected: boolean) {
  return cn(
    "h-8 w-8 rounded-[calc(var(--semantics-radius-control)*0.5px)] border border-input ring-offset-background transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed",
    selected && "ring-2 ring-ring ring-offset-2",
  );
}

/**
 * The words the picker's parts are named by, in the product's language:
 * English, unless an app gives its own (GAP-623). The two sliders' names are
 * drawn; the others are read out.
 */
export interface ColorPickerLabels {
  /** The field's swatch, which opens the browser's own picker. */
  swatch: (label?: string) => string;
  /** The field's button while the panel is closed, and while it is open. */
  show: string;
  hide: string;
  /** The square. */
  area: string;
  /** The sliders. */
  hue: string;
  opacity: string;
  /** The list of formats, and each format's boxes. */
  format: string;
  hexValue: string;
  redValue: string;
  greenValue: string;
  blueValue: string;
  hueValue: string;
  saturationValue: string;
  lightnessValue: string;
  opacityValue: string;
  /** The palette's list, the presets' group and each preset. */
  palette: string;
  presets: (label?: string) => string;
  preset: (color: string) => string;
}

export const COLOR_PICKER_LABELS: ColorPickerLabels = {
  swatch: (label) => (label ? `${label} color` : "Choose color"),
  show: "Show color picker",
  hide: "Hide color picker",
  area: "Choose saturation and lightness",
  hue: "Hue",
  opacity: "Opacity",
  format: "Color format",
  hexValue: "Hex value",
  redValue: "Red value",
  greenValue: "Green value",
  blueValue: "Blue value",
  hueValue: "Hue value",
  saturationValue: "Saturation value",
  lightnessValue: "Lightness value",
  opacityValue: "Opacity value",
  palette: "Color palette",
  presets: (label) => (label ? `${label} presets` : "Color presets"),
  preset: (color) => `Use ${color}`,
};

/** Each format's number boxes: the box's word, what it changes and its end. */
export const COLOR_PICKER_BOXES = {
  rgb: [
    ["redValue", "r", 255],
    ["greenValue", "g", 255],
    ["blueValue", "b", 255],
  ],
  hsl: [
    ["hueValue", "h", 360],
    ["saturationValue", "s", 100],
    ["lightnessValue", "l", 100],
  ],
} as const;
