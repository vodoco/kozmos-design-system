/**
 * Colours the Vue colour suites (check-vue-themes.mjs,
 * check-vue-token-references.mjs) allow without a token, each by name: the
 * element (a selector), the property, the exact colour it may paint in each
 * theme, the gap register row that tracks giving it a role, and why. Every
 * other colour drawn, in the same stories too, is held to a token as
 * before, and so is this element at any other colour. An allowance no story
 * draws fails in both suites, so none outlives its part. scripts/vue/in-page.mjs
 * (colourProvenance) marks a reading allowed. `engines` are the browsers
 * that draw the raw colour, each held to drawing it; another engine is
 * held to tokens there as everywhere.
 */
// None for a theme's colour since 2026-11-30, when FeedbackCard's comment
// box took the field wash (GAP-311), but ColorPicker's colour-area thumb.
const ALL_RAW_COLOURS = [];

// ColorPicker's colour-area thumb (GAP-317): ringed in raw white with a raw
// black 45% outline (`border-white shadow-[0_0_0_1px_rgba(0,0,0,0.45)]`,
// COLOR_PICKER_AREA_THUMB_CLASS in recipes/color-picker.ts), as React's.
const COLOR_AREA_THUMB =
  'button[aria-label="Choose saturation and lightness"] > span';
for (const side of ["top", "right", "bottom", "left"])
  ALL_RAW_COLOURS.push({
    selector: COLOR_AREA_THUMB,
    property: `border-${side}-color`,
    colours: { light: "rgb(255, 255, 255)", dark: "rgb(255, 255, 255)" },
    gap: "GAP-317",
    engines: ["chromium", "firefox", "webkit"],
    reason:
      "React's ColorPicker rings its colour area's thumb in raw white (border-white, recipes/color-picker.ts), over any colour and theme, which no token holds; Vue draws React's",
  });
ALL_RAW_COLOURS.push({
  selector: COLOR_AREA_THUMB,
  property: "box-shadow",
  colours: { light: "rgba(0, 0, 0, 0.45)", dark: "rgba(0, 0, 0, 0.45)" },
  gap: "GAP-317",
  engines: ["chromium", "firefox", "webkit"],
  reason:
    "React's ColorPicker outlines its colour area's thumb in raw black at 45% (shadow-[0_0_0_1px_rgba(0,0,0,0.45)], recipes/color-picker.ts), which no token holds; Vue draws React's",
});

// ColorPicker's default presets (COLOR_PICKER_DEFAULT_PRESETS in
// recipes/color-picker.ts), each painted as the colour it offers: the
// product's data, as a persona's colour is (GAP-106), never a theme's, and
// so they stay (GAP-317). Each preset by its own name, at its own colour only.
const hexToRgb = (hex) =>
  `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(", ")})`;
for (const preset of [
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
])
  ALL_RAW_COLOURS.push({
    selector: `[role="group"] > button[aria-label="Use ${preset}"]`,
    property: "background-color",
    colours: { light: hexToRgb(preset), dark: hexToRgb(preset) },
    gap: "GAP-317",
    engines: ["chromium", "firefox", "webkit"],
    reason: `React's ColorPicker paints its ${preset} preset as the colour it offers (style backgroundColor, its default presets in recipes/color-picker.ts): the product's data, not a theme's, as GAP-317's row keeps it; Vue draws React's`,
  });

/** What an allowance says it allows, for a suite's report. */
export const describeRawColour = ({ selector, property, colours, gap }) =>
  `${selector}'s ${property} at ${colours.light} light and ${colours.dark} dark (${gap})`;

/** The allowances for the engine this suite runs in (ADAPTIVE_BROWSER). */
export const RAW_COLOURS = ALL_RAW_COLOURS.filter(({ engines }) =>
  engines.includes(process.env.ADAPTIVE_BROWSER ?? "chromium"),
);
