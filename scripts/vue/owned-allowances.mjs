/**
 * What Vue's owned-CSS suite (scripts/check-vue-owned-css.mjs) leaves out of
 * its comparison without @scope, each with why and one story that draws it
 * (`drawnBy`). An allowance its story does not draw fails, so none outlives
 * its part. The run that draws the story is the one that tells, whichever
 * part of the stories it draws (scripts/vue/part.mjs);
 * scripts/ci/vue-shards.test.mjs holds every `drawnBy` to the register.
 */

/**
 * Owned declarations a flex row sizes over: the owned value is the element's
 * size outside the row, and inside it the row (a utility of its parent, which
 * goes with @scope) gives it the room. Compared without @scope, the row goes
 * and the owned value comes back, by design.
 */
export const FLEX_SIZED = [
  {
    selector: ".kozmos-multiselect-input",
    properties: ["width"],
    drawnBy: "vue-core-inputs-multiselect--default",
    reason:
      "MultiSelect's and ChipInput's input is flex-1 in its ChipGroup's flex row (`flex flex-wrap`, a utility), which gives it the room after the chips; its owned 6rem is its width outside a row, and drawn so once @scope and the row go",
  },
];

/** Every list above, by its name. */
export const OWNED_ALLOWANCES = { FLEX_SIZED };

/** The allowance of `list` a declaration falls under, if any. */
export const allowanceOf = (list, selector, property) =>
  list.find(
    (allowance) =>
      allowance.selector === selector &&
      allowance.properties.includes(property),
  );

/**
 * What is wrong with the allowances after a run over `ids`: `used` has, for
 * each allowance, the ids of the stories that needed it. Only an allowance
 * whose own story the run drew is judged.
 */
export const unusedAllowances = (ids, used, lists = OWNED_ALLOWANCES) =>
  Object.entries(lists).flatMap(([name, list]) =>
    list
      .filter(
        (allowance) =>
          ids.includes(allowance.drawnBy) &&
          !used.get(allowance)?.has(allowance.drawnBy),
      )
      .map(
        ({ selector, properties, drawnBy }) =>
          `${drawnBy} does not need ${selector}'s ${properties.join(", ")} allowed: name a story that does in ${name} (scripts/vue/owned-allowances.mjs), or remove the allowance when none does`,
      ),
  );
