/**
 * Token references for @kozmos-ds/vue, over every story of the built Vue
 * Storybook (Vue 3 Phase 0, P0.5), in a light and a dark root: Vue's
 * counterpart of check-token-references.mjs, which holds React's parts to
 * their tokens on a built fixture.
 *
 * - No unresolved var(). Every var() a drawn element reads, from a rule it
 *   matches or its own style attribute, names a property set where the
 *   element is, or gives a fallback that does. A part drawn outside a Kozmos
 *   root reads every token unset, and draws as the browser's defaults.
 * - No raw colour. Every colour a drawn element paints (its text, fill,
 *   borders, outline, shadows, an SVG's fill and stroke, its ::before and
 *   ::after) is taken from a colour token of the theme: read again with
 *   every such token set to a sentinel colour of its own, it moves
 *   (scripts/vue/in-page.mjs, colourProvenance). A token at a lower alpha,
 *   mixed by color-mix(), or reached through currentColor moves with it; a
 *   colour written in stays put, even one a token happens to hold, as black
 *   and white are held in both themes. A story's own scaffolding is held
 *   to it too: examples use only Kozmos. Everything drawn in <body> is read
 *   but Storybook's own chrome. No colour is allowed without a token: a
 *   glass surface's 1px edge, allowed by name until then (decision 167),
 *   reads the glass edge's colour token since decision 208 (GAP-229). A
 *   colour that moves with a part's product-data property instead (a
 *   persona's own colour, in-page.mjs DATA_COLOURS) is the product's.
 *
 * scripts/vue/coverage.mjs says which stories are drawn; one it does not
 * name fails here before any is.
 *
 *   ADAPTIVE_BROWSER=chromium|firefox|webkit VUE_STORYBOOK_URL=… \
 *     node scripts/check-vue-token-references.mjs
 */
import {
  finish,
  launch,
  newStoryPage,
  openStory,
  storiesFor,
} from "./vue/stories.mjs";
import { describeRawColour, RAW_COLOURS } from "./vue/raw-colours.mjs";

const SUITE = "token-references";

/**
 * Properties a drawn element may read unset, each with why it draws right
 * without them, and only where the rule named in `from` reads it. Any other
 * name read unset fails, and so does this one read by any other rule.
 * Every story is drawn inside a KozmosDesignConfigProvider, which sets the
 * glass spotlight's position (GAP-291), as React's preview is.
 */
const UNSET_BY_DESIGN = {
  "--tw-shadow-color": {
    from: ":scope .shadow-\\[0_0_0_1px_rgba\\(0\\,0\\,0\\,0\\.45\\)\\]",
    reason:
      "ColorPicker's colour-area thumb outline, shadow-[0_0_0_1px_rgba(0,0,0,0.45)] (recipes/color-picker.ts, GAP-317), is the one arbitrary shadow Kozmos draws: Tailwind writes --tw-shadow-colored beside it from --tw-shadow-color, which only a shadow-<colour> class sets, and box-shadow reads --tw-shadow, not the coloured one, so the outline draws as React's",
  },
};
const unsetSeen = new Map(
  Object.keys(UNSET_BY_DESIGN).map((name) => [name, 0]),
);
const unsetByDesign = ({ name, message }) => {
  const allowed =
    Object.hasOwn(UNSET_BY_DESIGN, name) &&
    message.endsWith(`(${UNSET_BY_DESIGN[name].from})`);
  if (allowed) unsetSeen.set(name, unsetSeen.get(name) + 1);
  return allowed;
};
const { base, covered } = await storiesFor(SUITE);
const browser = await launch();
const failures = [];
const rawAllowed = RAW_COLOURS.map(() => 0);
try {
  const { context, page, errors } = await newStoryPage(browser, base);
  try {
    for (const id of covered)
      for (const theme of ["light", "dark"]) {
        const at = `${id} ${theme}`;
        try {
          await openStory(page, base, id, { theme });
          const { references, colours } = await page.evaluate(
            (allowances) => ({
              references: window.__kozmosVue.unresolvedReferences(),
              colours: window.__kozmosVue.hardCodedColours(allowances),
            }),
            RAW_COLOURS,
          );
          colours.allowed.forEach((count, index) => {
            rawAllowed[index] += count;
          });
          const unset = references.problems.filter(
            (problem) => !unsetByDesign(problem),
          );
          for (const { message } of unset) failures.push(`${at}: ${message}`);
          for (const problem of colours.problems)
            failures.push(`${at}: ${problem}`);
          if (!references.reads || !colours.colours)
            failures.push(
              `${at}: read ${references.reads} var() and ${colours.colours} colours: the story drew nothing to check`,
            );
          else if (!unset.length && !colours.problems.length)
            console.log(
              `PASS ${at}: ${references.reads} var() reads over ${references.elements} elements resolve; ${colours.colours} colours move with the theme's ${colours.tokens} colour tokens`,
            );
        } catch (error) {
          failures.push(`${at}: ${error.message}`);
        }
        for (const message of errors.splice(0))
          failures.push(`${at}: the page threw ${message}`);
      }
  } finally {
    await context.close();
  }
} finally {
  await browser.close();
}
RAW_COLOURS.forEach((allowance, index) => {
  if (rawAllowed[index])
    console.log(
      `${rawAllowed[index]} reading(s) of ${describeRawColour(allowance)} allowed without a token: ${allowance.reason}`,
    );
  else
    failures.push(
      `no story drew ${describeRawColour(allowance)}: remove its allowance from scripts/vue/raw-colours.mjs`,
    );
});
for (const [name, count] of unsetSeen)
  if (count)
    console.log(
      `${count} reading(s) of ${name} unset by ${UNSET_BY_DESIGN[name].from}, allowed: ${UNSET_BY_DESIGN[name].reason}`,
    );
  else
    failures.push(
      `no story read ${name} unset by ${UNSET_BY_DESIGN[name].from}: remove it from UNSET_BY_DESIGN`,
    );
finish(SUITE, covered, failures);
