/**
 * A part of the Vue browser suites' stories, for CI's shards
 * (.github/workflows/ci.yml, vue-browsers and vue-phones): VUE_PART=2/3 has a suite draw
 * the second of three parts. The parts of one count share the stories out in
 * turn, so together they draw every story once, and a component's stories,
 * which sit together in the index and cost much the same, are spread over
 * them. More stories mean more parts, not another balance of suites.
 *
 * Only a suite in SPLIT_SUITES takes a part. The others end by failing an
 * allowance no story needs any more (themes' SIZED_OVER_DENSITY and
 * FIXED_THEME_ROOTS, themes' and token references' RAW_COLOURS), which only
 * a run over every story can tell. The two that take one have each allowance
 * name a story that draws it (the interaction suite's tap-targets.mjs, owned
 * CSS's owned-allowances.mjs), so the part with that story tells.
 */

/** The suites CI may split by story. */
export const SPLIT_SUITES = ["interactions", "owned-css"];

/** VUE_PART's part, or null for every story. Throws on one that is none. */
export function partOf(value) {
  if (value === undefined || value === "") return null;
  const [, number, count] = /^([1-9]\d*)\/([1-9]\d*)$/.exec(value) ?? [];
  const part = { number: Number(number), count: Number(count) };
  if (!(part.number <= part.count))
    throw new Error(
      `VUE_PART is "${value}": give it a part and how many there are, as 1/3`,
    );
  return part;
}

/** The ids `part` draws: every id when it is null. */
export const inPart = (ids, part) =>
  part ? ids.filter((_, index) => index % part.count === part.number - 1) : ids;
