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
// No part of Kozmos holds a theme's colours written in: FeedbackCard's comment
// box took the field wash on 2026-11-30 and RoutingInputGroup's fields on
// 2026-12-30 (GAP-311), ColorPicker's colour-area thumb took token roles for
// its ring and outline (GAP-317), and SaveLocationCard's disc took the
// background and the subtle border (GAP-537, decision 295).
const ALL_RAW_COLOURS = [];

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

// A chart on a map: the map's layers take hexes, never a token's name, so its
// legend has the very colours the map was given, read from the page's theme
// (packages/charts/src/map/colours.ts) and read again when that changes. Each
// key by its own place, at its own colour only.
for (const [selector, light, dark] of [
  ...[
    ["#CAD9FC", "#082975"],
    ["#7EA2F6", "#0D44C2"],
    ["#5887F3", "#1051E8"],
    ["#1051E8", "#5887F3"],
    ["#0B369C", "#A4BEF9"],
    ["#E3E4E8", "#17191C"],
  ].map((colours, at) => [
    `[aria-label="Visits by space"] .kozmos-chart-keys > :nth-child(${at + 1}) > *`,
    ...colours,
  ]),
  ...["Visits by place", "Walks between places"].map((label) => [
    `[aria-label="${label}"] .kozmos-chart-keys .kozmos-chart-swatch`,
    "#1051E8",
    "#5887F3",
  ]),
])
  ALL_RAW_COLOURS.push({
    selector,
    property: "background-color",
    colours: { light: hexToRgb(light), dark: hexToRgb(dark) },
    gap: "GAP-038",
    engines: ["chromium", "firefox", "webkit"],
    reason:
      "a map's legend has the colours the map itself was given, which MapLibre reads as hexes and never as a token's name",
  });

// A code to scan: its squares are black on a tile that is white in both
// themes, as a scanner reads them, and no role is black in both.
ALL_RAW_COLOURS.push({
  selector: `svg[aria-label="Opens the route on your phone"] > path`,
  property: "fill",
  colours: { light: hexToRgb("#000000"), dark: hexToRgb("#000000") },
  gap: "GAP-126",
  engines: ["chromium", "firefox", "webkit"],
  reason:
    "QRCode's squares are black in both themes (QR_CODE_INK in recipes/qr-code.ts): a code that followed the theme could not be read",
});

/** What an allowance says it allows, for a suite's report. */
export const describeRawColour = ({ selector, property, colours, gap }) =>
  `${selector}'s ${property} at ${colours.light} light and ${colours.dark} dark (${gap})`;

/** The allowances for the engine this suite runs in (ADAPTIVE_BROWSER). */
export const RAW_COLOURS = ALL_RAW_COLOURS.filter(({ engines }) =>
  engines.includes(process.env.ADAPTIVE_BROWSER ?? "chromium"),
);
