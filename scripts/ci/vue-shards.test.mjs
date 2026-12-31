// Each browser's Vue shards run all four Vue browser suites, and each suite
// draws every Vue story once.
//
// CI splits every browser's suites across shards (.github/workflows/ci.yml,
// vue-browsers), and the interaction and owned-CSS suites by story as well
// (VUE_PART, scripts/vue/part.mjs), so no shard reaches its 45-minute limit
// as the stories grow. A suite left off every shard, a part left out, or one
// counted out of the wrong total would leave stories undrawn with every
// shard green: this holds each browser's shards to the whole, and each
// phone's (vue-phones) to the two suites it runs.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { VUE_STORIES, VUE_SUITES } from "../vue/coverage.mjs";
import {
  OWNED_ALLOWANCES,
  unusedAllowances,
} from "../vue/owned-allowances.mjs";
import { inPart, partOf, SPLIT_SUITES } from "../vue/part.mjs";
import {
  TAP_TARGET_EXCEPTIONS,
  unusedExceptions,
} from "../vue/tap-targets.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const ci = YAML.parse(
  fs.readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8"),
);
const job = ci.jobs["vue-browsers"];
const shards = job.strategy.matrix.shard;
const phoneJob = ci.jobs["vue-phones"];
const phoneShards = phoneJob.strategy.matrix.shard;
const stories = Object.keys(VUE_STORIES);

test("the Vue browser shards cover Chromium, Firefox and WebKit", () => {
  assert.deepEqual([...new Set(shards.map((shard) => shard.browser))].sort(), [
    "chromium",
    "firefox",
    "webkit",
  ]);
});

const suitesOf = (shard) =>
  String(shard.suites)
    .split(",")
    .map((name) => name.trim());

/** The stories `list`'s shards draw of a suite in a browser, one entry a draw. */
const drawnBy = (list, browser, suite) =>
  list
    .filter(
      (shard) => shard.browser === browser && suitesOf(shard).includes(suite),
    )
    .flatMap((shard) => inPart(stories, partOf(shard.part)))
    .sort();

for (const browser of ["chromium", "firefox", "webkit"])
  for (const suite of VUE_SUITES)
    test(`${browser}'s shards run ${suite} over every Vue story exactly once`, () => {
      assert.deepEqual(drawnBy(shards, browser, suite), [...stories].sort());
    });

test("the Vue phone shards are WebKit's iPhone and Chromium's Pixel", () => {
  assert.deepEqual(
    [...new Set(phoneShards.map((shard) => shard.browser))].sort(),
    ["chromium", "webkit"],
  );
});

for (const browser of ["chromium", "webkit"])
  for (const suite of ["themes", "interactions"])
    test(`${browser}'s phone shards run ${suite} over every Vue story exactly once`, () => {
      assert.deepEqual(
        drawnBy(phoneShards, browser, suite),
        [...stories].sort(),
      );
    });

test("a shard names only suites, and gives a part only to those split by story", () => {
  for (const shard of [...shards, ...phoneShards])
    for (const suite of suitesOf(shard)) {
      assert.ok(VUE_SUITES.includes(suite), `${shard.name}: ${suite}`);
      if (shard.part) assert.ok(SPLIT_SUITES.includes(suite), shard.name);
    }
});

test("each shard's name says its browser, and its part when it has one", () => {
  for (const [lane, list] of [
    ["Browser", shards],
    ["Phone", phoneShards],
  ]) {
    for (const { name, browser, part } of list) {
      assert.match(name, new RegExp(`^Vue ${lane} Suites \\(${browser}, `));
      assert.equal(
        / part (.+)\)$/.exec(name)?.[1],
        part?.replace("/", " of "),
        name,
      );
    }
    assert.equal(new Set(list.map(({ name }) => name)).size, list.length);
  }
});

test("the shards' step gives the suites the shard's own", () => {
  for (const [{ steps }, lane] of [
    [job, "Vue Browser Suites"],
    [phoneJob, "Vue Phone Suites"],
  ]) {
    const step = steps.find(({ name }) => name === lane);
    assert.match(
      step.run,
      /VUE_SUITES=\$\{\{ matrix\.shard\.suites \}\} VUE_PART=\$\{\{ matrix\.shard\.part \}\} pnpm test:vue-stories$/,
      lane,
    );
  }
});

test("Vue's Dashboard is read under its sheet once in each browser", () => {
  const step = job.steps.find(({ run }) =>
    run?.includes("test:vue-dashboard-css"),
  );
  assert.match(
    step.run,
    /^ADAPTIVE_BROWSER=\$\{\{ matrix\.shard\.browser \}\} /,
  );
  // With the owned CSS suite's first part, which each browser has once.
  assert.match(
    step.if,
    /matrix\.shard\.suites == 'owned-css' && matrix\.shard\.part == '1\/2'/,
  );
  assert.deepEqual(
    shards
      .filter((shard) => shard.suites === "owned-css" && shard.part === "1/2")
      .map(({ browser }) => browser)
      .sort(),
    ["chromium", "firefox", "webkit"],
  );
});

test("the parts of a count share the stories out, each once and evenly", () => {
  for (const count of [1, 2, 3, 4, 7]) {
    const parts = Array.from({ length: count }, (_, index) =>
      inPart(stories, partOf(`${index + 1}/${count}`)),
    );
    assert.deepEqual(parts.flat().sort(), [...stories].sort());
    const sizes = parts.map((part) => part.length);
    assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1, sizes.join(", "));
  }
});

test("no VUE_PART is every story, and one that is no part is refused", () => {
  assert.equal(partOf(undefined), null);
  assert.equal(partOf(""), null);
  assert.deepEqual(inPart(stories, null), stories);
  for (const value of ["0/3", "4/3", "1", "1/0", "a/b", "1/3,2/3", "-1/3"])
    assert.throws(() => partOf(value), /VUE_PART/, value);
});

/** A suite's run, which must refuse before it opens a Storybook. */
const refuse = (suite, env) => {
  const { status, stderr } = spawnSync(
    process.execPath,
    [`scripts/check-vue-${suite}.mjs`],
    { cwd: root, encoding: "utf8", env: { ...process.env, ...env } },
  );
  assert.equal(status, 1, suite);
  assert.match(stderr, /VUE_PART is for interactions and owned-css: /);
};

test("a suite that fails an unused allowance refuses a part", () => {
  for (const suite of VUE_SUITES.filter((name) => !SPLIT_SUITES.includes(name)))
    refuse(suite, { ADAPTIVE_BROWSER: "chromium", VUE_PART: "1/2" });
});

test("a suite that fails an unused allowance refuses a part on a phone too", () => {
  refuse("themes", {
    ADAPTIVE_BROWSER: "webkit",
    ADAPTIVE_DEVICE: "phone",
    VUE_PART: "1/2",
  });
});

test("each tap-target exception names a story, which one part of a phone draws", () => {
  for (const { selector, drawnBy: story, reason } of TAP_TARGET_EXCEPTIONS) {
    assert.ok(stories.includes(story), `${selector}: ${story}`);
    assert.ok(reason, selector);
  }
});

test("an exception its story no longer draws fails the part with that story, and no other", () => {
  const exceptions = [{ selector: ".mark", drawnBy: "a--one", reason: "…" }];
  const drawn = (...ids) => new Map([[".mark", new Set(ids)]]);
  const unused = (ids, map) => unusedExceptions(ids, map, exceptions);
  assert.deepEqual(unused(["a--one", "b--two"], drawn("a--one")), []);
  assert.deepEqual(unused(["b--two"], new Map()), []);
  assert.match(unused(["a--one"], new Map())[0], /a--one does not draw \.mark/);
  // Drawn elsewhere only: the story it names is the one that must draw it.
  assert.equal(unused(["a--one", "b--two"], drawn("b--two")).length, 1);
});

test("each owned-CSS allowance names a story the suite reads", () => {
  for (const [name, list] of Object.entries(OWNED_ALLOWANCES))
    for (const { selector, properties, drawnBy: story, reason } of list) {
      assert.ok(stories.includes(story), `${name} ${selector}: ${story}`);
      assert.ok(!VUE_STORIES[story].exempt?.["owned-css"], story);
      assert.ok(properties.length && reason, selector);
    }
});

test("an owned-CSS allowance its story no longer needs fails the part with that story, and no other", () => {
  const allowance = {
    selector: ".row",
    properties: ["width"],
    drawnBy: "a--one",
    reason: "…",
  };
  const needed = (...ids) => new Map([[allowance, new Set(ids)]]);
  const unused = (ids, used) =>
    unusedAllowances(ids, used, { LIST: [allowance] });
  assert.deepEqual(unused(["a--one", "b--two"], needed("a--one")), []);
  assert.deepEqual(unused(["b--two"], new Map()), []);
  assert.match(
    unused(["a--one"], new Map())[0],
    /^a--one does not need \.row's width allowed: .* LIST /,
  );
  assert.equal(unused(["a--one", "b--two"], needed("b--two")).length, 1);
});
