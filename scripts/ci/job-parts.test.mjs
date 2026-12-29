// CI runs its two longest checks in parts, at once (.github/workflows/ci.yml):
// "Web Build & Test" is the web job and web-browsers' parts, "iOS Build" the
// ios job's. The names are required checks, and a release reads them, so each
// is a job that passes only when every part passed. A check with no part, or a
// touch test in none, would never run with every job green: this fails it.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";
import YAML from "yaml";
import { evaluateCondition } from "../ci-local.mjs";
import { interactionsIn, iosTestRun } from "../check-ios-interactions.mjs";

const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const { jobs } = YAML.parse(read(".github/workflows/ci.yml"));
const shardsOf = (job) => job.strategy.matrix.shard;
const PART = /\bmatrix\.shard\.part == '([\w-]+)'/;
const declared = [
  ...read("packages/ios/UITestHost/UITests/InteractionTests.swift").matchAll(
    /\bfunc (test\w+)\(/g,
  ),
].map((match) => match[1]);

test("each required name is one job, which waits for all of its parts", () => {
  for (const [key, name, needs] of [
    ["web-required", "Web Build & Test", ["web", "web-browsers"]],
    ["ios-required", "iOS Build", ["changes", "ios"]],
  ]) {
    assert.equal(jobs[key].name, name);
    assert.deepEqual(jobs[key].needs, needs);
    const named = Object.values(jobs).flatMap((job) => [
      job.name,
      ...(job.strategy?.matrix?.shard ?? []).map((shard) => shard.name),
    ]);
    assert.equal(named.filter((other) => other === name).length, 1, name);
  }
});

test("a required check passes only when every job it waits for passed", () => {
  const passes = (key, env) =>
    spawnSync("bash", ["-e", "-c", jobs[key].steps[0].run], {
      env: { PATH: process.env.PATH, ...env },
    }).status === 0;
  const results = ["success", "failure", "cancelled", "skipped", ""];
  for (const WEB of results)
    for (const BROWSERS of results)
      assert.equal(
        passes("web-required", { WEB, BROWSERS }),
        WEB === "success" && BROWSERS === "success",
        `${WEB}, ${BROWSERS}`,
      );
  for (const IOS of results)
    assert.equal(passes("ios-required", { IOS }), IOS === "success", IOS);
  // What the steps read is what the jobs came to.
  assert.deepEqual(jobs["web-required"].steps[0].env, {
    WEB: "${{ needs.web.result }}",
    BROWSERS: "${{ needs.web-browsers.result }}",
  });
  assert.deepEqual(jobs["ios-required"].steps[0].env, {
    IOS: "${{ needs.ios.result }}",
  });
});

test("iOS Build is skipped exactly when its parts are", () => {
  assert.equal(jobs["ios-required"].if, jobs.ios.if);
  assert.equal(jobs["web-required"].if, "${{ !cancelled() }}");
});

test("one red part does not stop the others", () => {
  for (const key of ["web-browsers", "ios"])
    assert.equal(jobs[key].strategy["fail-fast"], false, key);
});

/** The steps of `job` that `shard` runs, as ci-local and a runner read them. */
const stepsIn = (job, shard) =>
  job.steps.filter(
    (step) =>
      step.if === undefined ||
      evaluateCondition(step.if, { shard, steps: {}, failed: false }) !== false,
  );

for (const key of ["web-browsers", "ios"]) {
  const parts = new Set(shardsOf(jobs[key]).map((shard) => shard.part));

  test(`${key}: a step that names a part names one of the job's`, () => {
    for (const step of jobs[key].steps) {
      if (!/\bmatrix\./.test(step.if ?? "")) continue;
      const [, part] = PART.exec(step.if) ?? [];
      assert.ok(parts.has(part), `${step.name}: ${step.if}`);
    }
  });

  test(`${key}: every part has a check of its own`, () => {
    for (const shard of shardsOf(jobs[key]))
      assert.ok(
        stepsIn(jobs[key], shard).some((step) => PART.test(step.if ?? "")),
        shard.name,
      );
  });
}

test("every browser check is in one part, and none is left in the web job", () => {
  const checks = jobs["web-browsers"].steps.filter((step) =>
    /pnpm test:/.test(step.run ?? ""),
  );
  assert.ok(checks.length >= 27, `${checks.length} browser checks found`);
  for (const step of checks) {
    const running = shardsOf(jobs["web-browsers"]).filter((shard) =>
      stepsIn(jobs["web-browsers"], shard).includes(step),
    );
    assert.equal(running.length, 1, step.name);
  }
  for (const step of jobs.web.steps)
    assert.doesNotMatch(step.run ?? "", /ADAPTIVE_BROWSER/, step.name);
});

test("the iOS parts run the package's tests once and every touch test once", () => {
  const runs = shardsOf(jobs.ios)
    .filter((shard) => shard.part === "simulator")
    .map((shard) => iosTestRun(shard.run.split(" ")));
  assert.equal(runs.filter((run) => run.components).length, 1);
  assert.ok(declared.length > 100, `${declared.length} touch tests found`);
  assert.deepEqual(
    runs
      .filter((run) => run.interactions)
      .flatMap((run) => interactionsIn(declared, run.part))
      .sort(),
    [...declared].sort(),
  );
  const step = jobs.ios.steps.find(({ name }) => /on the Simulator/.test(name));
  assert.equal(
    step.run,
    "node scripts/check-ios-poi.mjs ${{ matrix.shard.run }}",
  );
});

test("no option is everything, and one it does not know is refused", () => {
  assert.deepEqual(iosTestRun([]), {
    components: true,
    interactions: true,
    part: null,
  });
  assert.deepEqual(interactionsIn(declared, null), declared);
  for (const argv of [
    ["--only"],
    ["--only", "touch"],
    ["--part", "1/2"],
    ["--only", "components", "--part", "1/2"],
    ["--only", "interactions", "--part", "3/2"],
    ["--only", "interactions", "--part", "0/2"],
    ["--only", "interactions", "--part"],
    ["interactions"],
  ])
    assert.throws(() => iosTestRun(argv), argv.join(" "));
});
