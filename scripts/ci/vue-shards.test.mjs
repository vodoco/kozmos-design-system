// Each browser's Vue shards run the four Vue browser suites once each.
//
// CI splits every browser's suites across shards (.github/workflows/ci.yml,
// vue-browsers) so no shard reaches its 45-minute limit as the stories grow:
// two to a browser from 27 Nov, and Firefox, the slowest engine, on three
// from 7 Dec, when #666's SDK stories took its themes-and-owned-CSS shard
// past the limit. Moving a suite between shards is how that is done, and a
// suite left off every shard, or run on two, would pass unseen: this holds
// each browser's shards to the suites (scripts/vue/coverage.mjs).
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { VUE_SUITES } from "../vue/coverage.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const ci = YAML.parse(
  fs.readFileSync(path.join(root, ".github/workflows/ci.yml"), "utf8"),
);
const shards = ci.jobs["vue-browsers"].strategy.matrix.shard;

test("the Vue browser shards cover Chromium, Firefox and WebKit", () => {
  assert.deepEqual(
    [...new Set(shards.map((shard) => shard.browser))].sort(),
    ["chromium", "firefox", "webkit"],
  );
});

for (const browser of ["chromium", "firefox", "webkit"]) {
  test(`${browser}'s shards run each Vue suite exactly once`, () => {
    const run = shards
      .filter((shard) => shard.browser === browser)
      .flatMap((shard) => String(shard.suites).split(","))
      .map((name) => name.trim());
    assert.deepEqual([...run].sort(), [...VUE_SUITES].sort());
  });
}

test("each shard's name names its browser", () => {
  for (const shard of shards)
    assert.match(shard.name, new RegExp(`^Vue Browser Suites \\(${shard.browser},`));
});
