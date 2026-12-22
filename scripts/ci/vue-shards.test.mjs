// Each browser's Vue shards run all four Vue browser suites, and each suite
// draws every Vue story once.
//
// CI splits every browser's suites across shards (.github/workflows/ci.yml,
// vue-browsers), and the interaction suite by story as well
// (VUE_PART, scripts/vue/part.mjs), so no shard reaches its 45-minute limit
// as the stories grow. A suite left off every shard, a part left out, or one
// counted out of the wrong total would leave stories undrawn with every
// shard green: this holds each browser's shards to the whole.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { VUE_STORIES, VUE_SUITES } from "../vue/coverage.mjs";
import { inPart, partOf, SPLIT_SUITES } from "../vue/part.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const ci = YAML.parse(
  fs.readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8"),
);
const job = ci.jobs["vue-browsers"];
const shards = job.strategy.matrix.shard;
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

for (const browser of ["chromium", "firefox", "webkit"])
  for (const suite of VUE_SUITES)
    test(`${browser}'s shards run ${suite} over every Vue story exactly once`, () => {
      const drawn = shards
        .filter(
          (shard) =>
            shard.browser === browser && suitesOf(shard).includes(suite),
        )
        .flatMap((shard) => inPart(stories, partOf(shard.part)));
      assert.deepEqual([...drawn].sort(), [...stories].sort());
    });

test("a shard names only suites, and gives a part only to those split by story", () => {
  for (const shard of shards)
    for (const suite of suitesOf(shard)) {
      assert.ok(VUE_SUITES.includes(suite), `${shard.name}: ${suite}`);
      if (shard.part) assert.ok(SPLIT_SUITES.includes(suite), shard.name);
    }
});

test("each shard's name says its browser, and its part when it has one", () => {
  for (const { name, browser, part } of shards) {
    assert.match(name, new RegExp(`^Vue Browser Suites \\(${browser}, `));
    assert.equal(
      / part (.+)\)$/.exec(name)?.[1],
      part?.replace("/", " of "),
      name,
    );
  }
  assert.equal(new Set(shards.map(({ name }) => name)).size, shards.length);
});

test("the shards' step gives the suites the shard's own", () => {
  const step = job.steps.find(({ name }) => name === "Vue Browser Suites");
  assert.match(
    step.run,
    /VUE_SUITES=\$\{\{ matrix\.shard\.suites \}\} VUE_PART=\$\{\{ matrix\.shard\.part \}\} pnpm test:vue-stories$/,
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
  assert.match(stderr, /VUE_PART is for interactions on the desktop/);
};

test("a suite that fails an unused allowance refuses a part", () => {
  for (const suite of VUE_SUITES.filter((name) => !SPLIT_SUITES.includes(name)))
    refuse(suite, { ADAPTIVE_BROWSER: "chromium", VUE_PART: "1/2" });
});

test("a phone refuses a part, for the same reason", () => {
  for (const suite of SPLIT_SUITES)
    refuse(suite, {
      ADAPTIVE_BROWSER: "webkit",
      ADAPTIVE_DEVICE: "phone",
      VUE_PART: "1/2",
    });
});
