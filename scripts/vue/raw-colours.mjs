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
// None since 2026-11-30: FeedbackCard's comment box, the last (GAP-311),
// takes the field wash, --kozmos-field-wash.
const ALL_RAW_COLOURS = [];

/** What an allowance says it allows, for a suite's report. */
export const describeRawColour = ({ selector, property, colours, gap }) =>
  `${selector}'s ${property} at ${colours.light} light and ${colours.dark} dark (${gap})`;

/** The allowances for the engine this suite runs in (ADAPTIVE_BROWSER). */
export const RAW_COLOURS = ALL_RAW_COLOURS.filter(({ engines }) =>
  engines.includes(process.env.ADAPTIVE_BROWSER ?? "chromium"),
);
