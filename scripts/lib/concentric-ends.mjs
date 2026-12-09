/**
 * Decision 238's measure: every icon, counter and remove at a pill's end sits
 * concentric with the pill's round end, as far from that end as from the
 * pill's top and bottom. Measured from the pill's outer edge, its border
 * included, in the reading direction: an icon at the start, a counter or a
 * remove at the end. Run in the page by `page.evaluate`, so it is
 * self-contained; React's and Vue's interaction checks both call it on their
 * ConcentricEnds stories (check-storybook-interactions.mjs,
 * check-vue-interactions.mjs).
 *
 * @returns {{ measured: number, problems: string[] }}
 */
export function measureConcentricEnds() {
  const parts = document.querySelectorAll(
    [
      "[data-slot=chip-icon]",
      "[data-slot=badge-icon]",
      "[data-slot=badge-counter]",
      ".kozmos-chip-remove",
      ".kozmos-tag-remove",
      // GAP-341: a POI detail chip's leading icon, and the compact island's
      // leading glyph.
      ".kozmos-poi-chips li > :first-child:is(svg, .kozmos-poi-property-icon, .kozmos-poi-property-mask)",
      ".kozmos-dynamic-island-compact > :first-child > svg:first-child",
    ]
      .map((part) => `#storybook-root ${part}`)
      .join(", "),
  );
  const problems = [];
  let measured = 0;
  for (const part of parts) {
    const box = part.getBoundingClientRect();
    // The part's pill: its nearest ancestor drawn with a fill or an edge,
    // as tall as the part at least (a compact small Badge is its counter's
    // 20).
    let pill = null;
    for (let node = part.parentElement; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      const drawn =
        style.backgroundColor !== "rgba(0, 0, 0, 0)" ||
        parseFloat(style.borderTopWidth) > 0;
      if (drawn && node.getBoundingClientRect().height >= box.height - 0.01) {
        pill = node;
        break;
      }
    }
    if (!pill) {
      problems.push(`${part.outerHTML.slice(0, 60)} has no pill`);
      continue;
    }
    const outer = pill.getBoundingClientRect();
    const rtl = getComputedStyle(pill).direction === "rtl";
    const atStart = part.matches(
      "[data-slot$=-icon], .kozmos-poi-chips li > :first-child, .kozmos-dynamic-island-compact > :first-child > *",
    );
    const end =
      atStart === rtl ? outer.right - box.right : box.left - outer.left;
    const top = box.top - outer.top;
    const bottom = outer.bottom - box.bottom;
    // A part as tall as its pill (a compact small Badge's counter is its
    // 20) cannot sit inside the pill's edge and clear it: padding is never
    // negative, so it rests against the inside of the edge at the end.
    const style = getComputedStyle(pill);
    const edge = parseFloat(
      atStart === rtl ? style.borderRightWidth : style.borderLeftWidth,
    );
    const expected = Math.max(top, edge);
    measured += 1;
    // Decision 239: a Tag is 24 tall on every platform; it was 22 here.
    if (part.matches(".kozmos-tag-remove") && Math.abs(outer.height - 24) > 0.5)
      problems.push(
        `${pill.textContent.trim()}: a Tag ${outer.height}px tall, not 24 (decision 239)`,
      );
    if (Math.abs(end - expected) > 0.5 || Math.abs(top - bottom) > 0.5)
      problems.push(
        `${pill.textContent.trim()} (${outer.height}px${rtl ? ", rtl" : ""}): ` +
          `its ${part.getAttribute("data-slot") ?? part.classList[0]} is ${end.toFixed(1)} from the end, ` +
          `${top.toFixed(1)} from the top and ${bottom.toFixed(1)} from the bottom`,
      );
  }
  return { measured, problems };
}
