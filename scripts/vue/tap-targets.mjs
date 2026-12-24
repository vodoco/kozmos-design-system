/**
 * The phone lanes' tap targets (scripts/check-vue-interactions.mjs,
 * ADAPTIVE_DEVICE=phone): the least side they hold, and what they allow under
 * it.
 */

/** The least side of a tap target on a phone, in CSS px (WCAG 2.5.5, Apple's 44 pt). */
export const TAP_TARGET_PX = 44;

/**
 * Controls drawn smaller than TAP_TARGET_PX on a phone that are not held to
 * it, each matched by a selector, with the reason and one story that draws
 * it (`drawnBy`). Any other control under it fails, and so does an exception
 * its story no longer draws, so none outlives its part. The run that draws
 * the story is the one that tells, whichever part of the stories it draws
 * (scripts/vue/part.mjs); scripts/ci/vue-shards.test.mjs holds every
 * `drawnBy` to the register. Only a control whose real target is 44 belongs here (the field that
 * takes its input's tap), or one the owner ruled smaller, with the ruling:
 * Kozmos holds a 44 target on touch for every control, its look unchanged,
 * and what does not yet is GAP-313's list, failing here until it is fixed.
 */
export const TAP_TARGET_EXCEPTIONS = [
  {
    selector: ".kozmos-tag-remove",
    drawnBy: "vue-core-data-display-tag--removable",
    reason:
      "Tag's remove is 44 wide and the Tag's own 22 tall on touch, by the owner's ruling of 1 Dec: a 44 square would reach 11 above and below the Tag, and a flush row of removable Tags in a scroller would scroll by it (#277's defect, check-direction-rules.mjs); React's TapTargets.spec.tsx holds the 44 × 22",
  },
  {
    selector: ".kozmos-map-attribution-scroll li > a",
    drawnBy: "vue-sdk-map-controls-mapattribution--default",
    reason:
      "MapAttribution's credit links keep their own box on touch, as React's do (owned-components.css, the rule that gives `.kozmos-map-attribution-scroll li > .kozmos-tap-target` no target): the credits are one line of small text whose links stand a few pixels apart, and a 44 target would lie over its neighbours and stretch the line's scroller past its line, so it scrolled up and down where no key reaches",
  },
  {
    selector: ".kozmos-color-picker-target > select",
    drawnBy: "vue-core-inputs-colorpicker--open",
    reason:
      "ColorPicker's format and palette <select>s open from their own 36 on touch, as React's do, kept by decision 288 (21 Dec; GAP-523, and GAP-525 rebuilds them on Kozmos's Select): they stand over their label's 44 target, a press on whose rest focuses them, and a <select> cannot take more and draw as it did, since it draws the box it is; React's TapTargets.spec.tsx pins the 36",
  },
  {
    selector: ".kozmos-color-picker-target > .kozmos-color-picker-range",
    drawnBy: "vue-core-inputs-colorpicker--open",
    reason:
      "ColorPicker's hue and opacity sliders move from their own 20 on touch, as React's do, kept by decision 288 (21 Dec; GAP-523, and GAP-525 rebuilds them on Kozmos's Slider): they stand over their label's 44 target, a press on whose rest focuses them, and padding round a range changes how Firefox draws its thumb, by 1 level over 26 to 51 px (round 7, 21 Dec); React's TapTargets.spec.tsx pins the 20",
  },
  {
    selector: ".kozmos-multiselect-input",
    drawnBy: "vue-core-inputs-multiselect--default",
    reason:
      "MultiSelect's and ChipInput's input is the field less its padding (32 of touch's 44, the theme suite's allowance), and the field is its target: a press anywhere on the 44-tall field focuses the input (MultiSelect.ts and ChipInput.ts, the field's onClick)",
  },
];

/**
 * What is wrong with the exceptions after a run over `ids`: `drawn` has, for
 * each selector, the ids of the stories that drew it. Only an exception whose
 * own story the run drew is judged.
 */
export const unusedExceptions = (
  ids,
  drawn,
  exceptions = TAP_TARGET_EXCEPTIONS,
) =>
  exceptions
    .filter(
      ({ selector, drawnBy }) =>
        ids.includes(drawnBy) && !drawn.get(selector)?.has(drawnBy),
    )
    .map(
      ({ selector, drawnBy }) =>
        `${drawnBy} does not draw ${selector}: name a story that does in scripts/vue/tap-targets.mjs, or remove the exception when none does`,
    );
