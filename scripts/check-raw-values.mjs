/**
 * Find values that bypass a role the system already has.
 *
 * Every other parity check verifies the tokens, then verifies a *named list* of
 * consumers. That structure can only ever confirm what someone already looked
 * at. Elevation passed for a day while 44 raw Tailwind shadow classes sat in
 * 29 components the check did not name; the same blind spot covers radius and
 * colour today.
 *
 * So this one names nothing. It scans every component, every class recipe,
 * every Vue source and every stylesheet, and counts what bypasses a role,
 * against a recorded baseline.
 *
 * The baseline is a ratchet, not a pass mark. It is deliberately the count that
 * existed on 2026-09-09, and the check fails when a number goes UP. That freezes
 * a real backlog in place rather than pretending it is clean, and stops it
 * growing while it is worked off. Lower a number here when you fix something;
 * never raise one.
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { rawValuePatterns as PATTERNS } from "./lib/raw-value-patterns.mjs";

const ROOT = process.cwd();
const postcss = createRequire(path.join(ROOT, "packages/react/package.json"))(
  "postcss",
);
const DIR = "packages/react/src/components";
const problems = [];
const ok = (m) => console.log(`  ok    ${m}`);
const fail = (m) => {
  problems.push(m);
  console.log(`  FAIL  ${m}`);
};

// Counts as they stood on 2026-09-09. Lower these as they are fixed.
const BASELINE = {
  // 19 across 6 until 2026-09-25, when FeedbackCard's success mark stopped
  // being bg-green-100 / dark:bg-green-900-30 — a fixed rgb(220 252 231) that
  // a re-themed product got here and nowhere else — and took the success role.
  // 18 across 6 until 2026-10-16, when a destructive Toast's close stopped
  // being Tailwind's red-300 / red-50 / red-400 and took the destructive roles.
  // 15 across 6 since wave V4: the same 15, FeedbackCard's five now read in
  // two files, one in FeedbackCard.tsx (a comment naming its old success
  // mark) and its comment box's wash in recipes/feedback-card.ts (GAP-311).
  // 11 across 5 since 2026-11-30, when the comment box's wash (its four
  // black and white utilities) took the field wash, --kozmos-field-wash, as
  // the owned .kozmos-washed-field rule draws it (GAP-311).
  // 10 across 4 since wave V5, when ColorPicker's colour-area thumb stopped
  // being a raw white ring with a raw black 45% outline and took the page's
  // surface and the input border role (recipes/color-picker.ts, GAP-317).
  // 6 across 3 since decision 295, when SaveLocationCard's disc stopped being
  // white and black with a black and white ring and took the background and
  // the subtle border (recipes/save-location-card.ts, GAP-537).
  // 2 across 2 since 2026-12-30, when RoutingInputGroup's fields took the
  // field wash from the owned rule alone, as the comment box does (GAP-311).
  colour: { total: 2, components: 2 },
  // 6 across 5 until 2026-09-22, when the four map cards took the panel role.
  // 2 across 1 since: SegmentedControl's rounded-[16px] track and
  // rounded-[12px] segment. #628 moved them into recipes/segmented-control.ts,
  // which this check did not read, and lowered this to 0 in the same commit;
  // the debt was never fixed, so it is counted again where it now lives.
  radius: { total: 2, components: 1 },
};

console.log("Raw values that bypass a role\n");

const entries = fs.existsSync(path.join(ROOT, DIR))
  ? fs.readdirSync(path.join(ROOT, DIR), { withFileTypes: true })
  : [];

// CSS recipes are product source too. Count @apply tokens, not comments, so
// moving a literal out of JSX cannot make the debt disappear from this gate.
function cssSources(dir, result = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) cssSources(full, result);
    else if (entry.name.endsWith(".css")) result.push(full);
  }
  return result;
}
// The owned stylesheets are @kozmos-ds/styles's since 5 Nov 2026 (Vue 3
// Phase 0); React's src is read too, so a stylesheet added there still counts.
const recipes = [
  ...cssSources(path.join(ROOT, "packages/react/src")),
  ...cssSources(path.join(ROOT, "packages/styles/src")),
].map((file) => {
  const classes = [];
  postcss
    .parse(fs.readFileSync(file, "utf8"), { from: file })
    .walkAtRules("apply", (rule) => classes.push(rule.params));
  return [path.relative(ROOT, file), classes.join(" ")];
});

// The class recipes (packages/react/src/recipes) are where a part's classes
// live once React and Vue share them: a literal moved out of a component into
// a recipe is still the system speaking, so it still counts. So is a class a
// Vue part writes itself, so every source under packages/vue/src is read too.
// Tests (Vue's are `.spec.ts`) and stories are fixtures, as a component's
// are, and the bridge's part-takes.ts is generated data, never classes.
const FIXTURE =
  /\.(?:test|spec|stories)\.[jt]sx?$|react-bridge\/part-takes\.ts$/;
const RECIPES = "packages/react/src/recipes";
const VUE_SRC = "packages/vue/src";
function tsSources(dir, deep, result = []) {
  if (!fs.existsSync(path.join(ROOT, dir))) return result;
  for (const entry of fs.readdirSync(path.join(ROOT, dir), {
    withFileTypes: true,
  })) {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) {
      if (deep) tsSources(file, deep, result);
    } else if (/\.tsx?$/.test(entry.name) && !FIXTURE.test(file)) {
      result.push(file);
    }
  }
  return result;
}
const classRecipes = [...tsSources(RECIPES, false), ...tsSources(VUE_SRC, true)]
  .sort()
  .map((file) => [file, fs.readFileSync(path.join(ROOT, file), "utf8")]);

for (const [kind, pattern] of Object.entries(PATTERNS)) {
  const byComponent = new Map();
  let total = 0;
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    // Stories and tests are demo fixtures, not the system speaking.
    const file = `${DIR}/${entry.name}/${entry.name}.tsx`;
    const full = path.join(ROOT, file);
    if (!fs.existsSync(full)) continue;
    const hits = (fs.readFileSync(full, "utf8").match(pattern) || []).length;
    if (hits === 0) continue;
    byComponent.set(entry.name, hits);
    total += hits;
  }
  for (const [file, text] of [...classRecipes, ...recipes]) {
    const hits = (text.match(pattern) || []).length;
    if (hits) {
      byComponent.set(file, hits);
      total += hits;
    }
  }

  const base = BASELINE[kind];
  const components = byComponent.size;
  const worse = total > base.total || components > base.components;
  const better = total < base.total || components < base.components;

  const detail = [...byComponent.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([n, c]) => `${n} (${c})`)
    .join(", ");

  if (worse) {
    fail(
      `${kind}: ${total} across ${components} component(s), up from a baseline of ${base.total} across ${base.components}. New drift: ${detail}`,
    );
  } else if (better) {
    fail(
      `${kind}: down to ${total} across ${components} — better than the baseline of ${base.total}/${base.components}. Lower BASELINE in this file to lock the gain in.`,
    );
  } else {
    ok(
      `${kind}: ${total} across ${components} component(s), unchanged — ${detail}`,
    );
  }
}

console.log(
  `
  These are a frozen backlog, not a clean result. The largest piece is
  SegmentedControl's two radii, its track's and its segment's.`,
);

console.log(
  `\n${problems.length === 0 ? "ok    no new value bypassed a role" : `${problems.length} change(s) to the backlog`}`,
);
process.exit(problems.length === 0 ? 0 : 1);
