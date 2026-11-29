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
const ALL_RAW_COLOURS = [
  {
    selector: "textarea.kozmos-feedback-comment",
    property: "background-color",
    colours: { light: "rgba(0, 0, 0, 0.05)", dark: "rgba(255, 255, 255, 0.1)" },
    gap: "GAP-311",
    // WebKit applies no @scope rule to a <textarea> (GAP-174), so the
    // utilities never reach it there: the owned .kozmos-washed-field rule
    // (packages/styles/src/styles/owned-native-fields.css) draws the wash
    // from the root's --kozmos-field-wash, which the suites follow as a
    // token.
    engines: ["chromium", "firefox"],
    reason:
      "React's FeedbackCard draws its comment on a raw wash, black at 5% light and white at 10% dark (bg-black/5 dark:bg-white/10, recipes/feedback-card.ts), which no token holds and tokens:raw:check already counts; Vue draws React's. A token role for it is 0.17.4's",
  },
];

/** What an allowance says it allows, for a suite's report. */
export const describeRawColour = ({ selector, property, colours, gap }) =>
  `${selector}'s ${property} at ${colours.light} light and ${colours.dark} dark (${gap})`;

/** The allowances for the engine this suite runs in (ADAPTIVE_BROWSER). */
export const RAW_COLOURS = ALL_RAW_COLOURS.filter(({ engines }) =>
  engines.includes(process.env.ADAPTIVE_BROWSER ?? "chromium"),
);
