import assert from "node:assert/strict";
import test from "node:test";
import { validateRequest, validateEvidence, validatePlan } from "./policy.mjs";
import { preparePublication, publishPrepared } from "./publisher.mjs";

const sha = "a".repeat(40);
// npm-release's one required reviewer, as GitHub returns it: Olcay's account
// (`gh api users/vodoco --jq .id`).
const OWNER = { type: "User", reviewer: { login: "vodoco", id: 10688082 } };
const request = {
  event: "workflow_dispatch",
  ref: "refs/heads/main",
  sha,
  runId: "123",
  confirmation: `publish ${sha}`,
};
const evidence = {
  request,
  repository: "vodoco/kozmos-design-system",
  mainSha: sha,
  enabled: "true",
  run: {
    id: 123,
    path: ".github/workflows/ci.yml",
    event: "push",
    head_branch: "main",
    head_sha: sha,
    repository: { full_name: "vodoco/kozmos-design-system" },
    head_repository: { full_name: "vodoco/kozmos-design-system" },
    status: "completed",
    conclusion: "success",
  },
  jobs: ["Web Build & Test", "iOS Build", "Android Build"].map((name) => ({
    name,
    status: "completed",
    conclusion: "success",
  })),
  environment: {
    name: "npm-release",
    protection_rules: [
      { type: "branch_policy" },
      {
        type: "required_reviewers",
        reviewers: [OWNER],
      },
    ],
    deployment_branch_policy: { custom_branch_policies: true },
    can_admins_bypass: false,
  },
  branches: [{ name: "main", type: "branch" }],
};

test("only exact SHA-confirmed main dispatch passes", () => {
  validateRequest(request);
  for (const patch of [
    { event: "workflow_run" },
    { ref: "refs/heads/feature" },
    { sha: "main" },
    { sha: "abc123" },
    { runId: "1; echo nope" },
    { confirmation: "yes" },
    { confirmation: `publish ${"b".repeat(40)}` },
  ]) {
    assert.throws(() => validateRequest({ ...request, ...patch }));
  }
});

test("complete same-repository main CI and protected environment pass", () =>
  validateEvidence(evidence));
for (const [label, mutate] of [
  [
    "disabled release",
    (e) => {
      e.enabled = "false";
    },
  ],
  [
    "main advanced",
    (e) => {
      e.mainSha = "b".repeat(40);
    },
  ],
  [
    "PR CI",
    (e) => {
      e.run.event = "pull_request";
    },
  ],
  [
    "wrong SHA",
    (e) => {
      e.run.head_sha = "b".repeat(40);
    },
  ],
  [
    "wrong workflow",
    (e) => {
      e.run.path = ".github/workflows/other.yml";
    },
  ],
  [
    "wrong run ID",
    (e) => {
      e.run.id = 124;
    },
  ],
  [
    "fork",
    (e) => {
      e.run.head_repository.full_name = "other/fork";
    },
  ],
  [
    "failed CI",
    (e) => {
      e.run.conclusion = "failure";
    },
  ],
  [
    "incomplete CI",
    (e) => {
      e.run.status = "in_progress";
    },
  ],
  [
    "missing native job",
    (e) => {
      e.jobs.pop();
    },
  ],
  [
    "skipped job",
    (e) => {
      e.jobs[0].conclusion = "skipped";
    },
  ],
  [
    "duplicate job",
    (e) => {
      e.jobs.push(e.jobs[0]);
    },
  ],
  [
    "an environment with no branch rule",
    (e) => {
      e.environment.protection_rules = e.environment.protection_rules.filter(
        (rule) => rule.type !== "branch_policy",
      );
    },
  ],
  [
    "an environment no one has to approve",
    (e) => {
      e.environment.protection_rules = e.environment.protection_rules.filter(
        (rule) => rule.type !== "required_reviewers",
      );
    },
  ],
  [
    "a required-reviewer rule that names no one",
    (e) => {
      e.environment.protection_rules.find(
        (rule) => rule.type === "required_reviewers",
      ).reviewers = [];
    },
  ],
  [
    "an environment administrators can bypass",
    (e) => {
      e.environment.can_admins_bypass = true;
    },
  ],
  [
    "an environment that does not say whether administrators can bypass",
    (e) => {
      delete e.environment.can_admins_bypass;
    },
  ],
  [
    "unrestricted environment",
    (e) => {
      e.environment.deployment_branch_policy = null;
    },
  ],
  [
    "wildcard environment",
    (e) => {
      e.branches[0].name = "*";
    },
  ],
  [
    "main tag",
    (e) => {
      e.branches[0].type = "tag";
    },
  ],
])
  test(`release refuses ${label}`, () => {
    const changed = structuredClone(evidence);
    mutate(changed);
    assert.throws(() => validateEvidence(changed));
  });

test("npm-release's approval is Olcay's account, by its id, and no one else's", () => {
  // Olcay's decision (2026-09-28): the approval is his account's alone. The
  // id is what is compared: a login can be renamed and later registered by
  // someone else, an account id cannot.
  const withReviewers = (reviewers) => {
    const changed = structuredClone(evidence);
    changed.environment.protection_rules.find(
      (rule) => rule.type === "required_reviewers",
    ).reviewers = reviewers;
    return changed;
  };
  validateEvidence(withReviewers([OWNER]));
  const other = { type: "User", reviewer: { login: "someone-else", id: 1 } };
  const owner = /exactly one required reviewer, Olcay's account/;
  for (const [label, reviewers] of [
    ["another account", [other]],
    [
      "Olcay's login on another account",
      [{ type: "User", reviewer: { login: "vodoco", id: 2 } }],
    ],
    [
      "a team, even one numbered like Olcay's account",
      [{ type: "Team", reviewer: { slug: "vodoco", id: 10688082 } }],
    ],
    ["Olcay and another account", [OWNER, other]],
    [
      "Olcay and a team",
      [OWNER, { type: "Team", reviewer: { slug: "release", id: 5 } }],
    ],
    ["Olcay twice", [OWNER, OWNER]],
    [
      "a reviewer without an id",
      [{ type: "User", reviewer: { login: "vodoco" } }],
    ],
    [
      "an id as text",
      [{ type: "User", reviewer: { login: "vodoco", id: "10688082" } }],
    ],
    [
      "a reviewer without a type",
      [{ reviewer: { login: "vodoco", id: 10688082 } }],
    ],
    ["a reviewer without an account", [{ type: "User" }]],
    ["an empty entry", [{}]],
    ["a null entry", [null]],
  ])
    assert.throws(
      () => validateEvidence(withReviewers(reviewers)),
      owner,
      label,
    );
  // A second required-reviewer rule adds its reviewers to the first's.
  const twoRules = structuredClone(evidence);
  twoRules.environment.protection_rules.push({
    type: "required_reviewers",
    reviewers: [other],
  });
  assert.throws(() => validateEvidence(twoRules), owner);
  // No reviewer at all is still refused as no approval.
  for (const reviewers of [[], undefined, "vodoco", { id: 10688082 }])
    assert.throws(
      () => validateEvidence(withReviewers(reviewers)),
      /Require a reviewer's approval/,
      JSON.stringify(reviewers),
    );
});

const manifests = [
  { name: "@kozmos-ds/a", version: "0.1.0-next.0" },
  { name: "@kozmos-ds/private", version: "0.1.0", private: true },
];
const plan = {
  schemaVersion: 1,
  tag: "next",
  packages: [{ name: "@kozmos-ds/a", version: "0.1.0-next.0" }],
};
test("reviewed exact versions pass; empty, stale, duplicate, private or pending plans fail", () => {
  validatePlan(plan, manifests);
  for (const patch of [
    { packages: [] },
    { tag: "latest" },
    { tag: "arbitrary" },
    { packages: [...plan.packages, ...plan.packages] },
    { packages: [{ name: "@kozmos-ds/a", version: "0.1.0" }] },
    { packages: [{ name: "@kozmos-ds/private", version: "0.1.0" }] },
  ]) {
    assert.throws(() => validatePlan({ ...plan, ...patch }, manifests));
  }
  assert.throws(() => validatePlan(plan, manifests, ["unversioned.md"]));
});

const entry = (name, dependencies = {}) => ({
  name,
  version: "1.0.0",
  integrity: `sha512-${name}`,
  manifest: { dependencies },
});
test("dependency order, selected subsets and identical-version retry", async () => {
  const a = entry("@kozmos-ds/a", { "@kozmos-ds/b": "^1.0.0" });
  const b = entry("@kozmos-ds/b");
  const registry = {
    "@kozmos-ds/b": {
      versions: { "1.0.0": { dist: { integrity: b.integrity } } },
      "dist-tags": { next: "1.0.0" },
    },
  };
  const names = new Set([a.name, b.name]);
  const ordered = await preparePublication(
    [a, b],
    names,
    async (name) => registry[name] ?? null,
  );
  assert.deepEqual(
    ordered.map((p) => p.name),
    [b.name, a.name],
  );
  const writes = [];
  await publishPrepared(
    ordered,
    "next",
    async (p, tag) => {
      writes.push(p.name);
      registry[p.name] = {
        versions: { [p.version]: { dist: { integrity: p.integrity } } },
        "dist-tags": { [tag]: p.version },
      };
    },
    async (name) => registry[name],
  );
  assert.deepEqual(writes, [a.name]);
  assert.equal(
    (await preparePublication([a], names, async (name) => registry[name]))
      .length,
    1,
  );
});

test("a package may ask for any version of one that is on npm as prereleases only", async () => {
  const editor = entry("@kozmos-ds/code-editor", { "@kozmos-ds/vue": "*" });
  const names = new Set([editor.name, "@kozmos-ds/vue"]);
  const vue = (version) => async (name) =>
    name === "@kozmos-ds/vue" ? { versions: { [version]: {} } } : null;
  assert.deepEqual(
    await preparePublication([editor], names, vue("0.21.0-next.0")),
    [editor],
  );
  // `*` is what asks for it. A range still asks for a release.
  const ranged = entry("@kozmos-ds/code-editor", { "@kozmos-ds/vue": "^0.21.0" });
  await assert.rejects(
    preparePublication([ranged], names, vue("0.21.1-next.0")),
    /Unpublished internal dependency/,
  );
  await assert.rejects(
    preparePublication([editor], names, async () => null),
    /Unpublished internal dependency/,
  );
});

test("preflight refuses registry failures, collisions, missing dependencies and cycles", async () => {
  const a = entry("@kozmos-ds/a", { "@kozmos-ds/b": "^1.0.0" });
  const b = entry("@kozmos-ds/b");
  const names = new Set([a.name, b.name]);
  await assert.rejects(
    preparePublication([a], names, async () => null),
    /Unpublished internal dependency/,
  );
  await assert.rejects(
    preparePublication([a], names, async () => {
      throw new Error("registry unavailable");
    }),
    /registry unavailable/,
  );
  await assert.rejects(
    preparePublication([a, b], names, async () => ({
      versions: { "1.0.0": { dist: { integrity: "wrong" } } },
    })),
    /different bytes/,
  );
  await assert.rejects(
    preparePublication(
      [a, { ...b, version: "2.0.0" }],
      names,
      async () => null,
    ),
    /does not satisfy/,
  );
  await assert.rejects(
    preparePublication(
      [a, entry(b.name, { [a.name]: "^1.0.0" })],
      names,
      async () => null,
    ),
    /Cyclic/,
  );
});

test("partial publish failure stops immediately; no automatic retag or overwrite", async () => {
  const entries = [entry("@kozmos-ds/a"), entry("@kozmos-ds/b")];
  let writes = 0;
  await assert.rejects(
    publishPrepared(
      entries,
      "next",
      async () => {
        writes++;
        throw new Error("npm failed");
      },
      async () => null,
    ),
    /npm failed/,
  );
  assert.equal(writes, 1);
  await assert.rejects(
    publishPrepared(
      [{ ...entries[0], alreadyPublished: true }],
      "next",
      async () => assert.fail("must not write"),
      async () => ({
        versions: { "1.0.0": { dist: { integrity: entries[0].integrity } } },
        "dist-tags": { next: "2.0.0" },
      }),
      { wait: async () => {}, timeoutMs: 0 },
    ),
    /next points at 2.0.0/,
  );
});

test("a registry that has not caught up with its own write is waited for", async () => {
  const one = entry("@kozmos-ds/a");
  // npm printed success; the read path 404s for a while. That is the shape of
  // the 2026-09-23 release, where the readback lost the race by 0.04s.
  let reads = 0;
  const slept = [];
  await publishPrepared(
    [one],
    "next",
    async () => {},
    async () => {
      reads += 1;
      if (reads < 4) return null;
      return {
        versions: { "1.0.0": { dist: { integrity: one.integrity } } },
        "dist-tags": { next: "1.0.0" },
      };
    },
    { wait: async (ms) => slept.push(ms), timeoutMs: 300000 },
  );
  assert.equal(reads, 4);
  assert.deepEqual(slept, [1000, 2000, 4000], "delay must back off");
});

test("a version that never appears fails, bounded, naming what was seen", async () => {
  const one = entry("@kozmos-ds/a");
  let reads = 0;
  let waited = 0;
  await assert.rejects(
    publishPrepared(
      [one],
      "next",
      async () => {},
      async () => {
        reads += 1;
        return null;
      },
      {
        wait: async (ms) => {
          waited += ms;
        },
        timeoutMs: 50,
      },
    ),
    /no document for this package/,
  );
  assert.ok(reads > 1, "it must retry at least once");
  assert.ok(waited > 0, "it must have waited");
});

test("different bytes under the same version fail at once, never retried", async () => {
  const one = entry("@kozmos-ds/a");
  let reads = 0;
  await assert.rejects(
    publishPrepared(
      [one],
      "next",
      async () => {},
      async () => {
        reads += 1;
        return {
          versions: {
            "1.0.0": { dist: { integrity: "sha512-something-else" } },
          },
          "dist-tags": { next: "1.0.0" },
        };
      },
      { wait: async () => assert.fail("must not wait"), timeoutMs: 300000 },
    ),
    /Published bytes could not be confirmed/,
  );
  assert.equal(reads, 1, "a disagreement is not a race; do not wait it out");
});

test("stale tag on an existing version fails before any package can publish", async () => {
  const a = entry("@kozmos-ds/a");
  await assert.rejects(
    preparePublication([a], new Set([a.name]), async () => ({
      versions: { [a.version]: { dist: { integrity: a.integrity } } },
      "dist-tags": { next: "2.0.0" },
    })),
    /tag differs/,
  );
});

// A changesets `fixed` group versions its packages together (react and styles,
// since @kozmos-ds/styles): a plan that publishes one without the others
// passes every check until the publish job refuses react's exact pin, after
// the release was approved.
const grouped = [
  { name: "@kozmos-ds/react", version: "0.16.0" },
  { name: "@kozmos-ds/styles", version: "0.16.0" },
  { name: "@kozmos-ds/icons", version: "0.9.0" },
];
const fixed = [["@kozmos-ds/react", "@kozmos-ds/styles"]];
const planOf = (...names) => ({
  schemaVersion: 1,
  tag: "latest",
  packages: grouped.filter((p) => names.includes(p.name)),
});
test("a fixed group's packages are planned all together or not at all", () => {
  validatePlan(
    planOf("@kozmos-ds/react", "@kozmos-ds/styles"),
    grouped,
    [],
    fixed,
  );
  validatePlan(planOf("@kozmos-ds/icons"), grouped, [], fixed);
  validatePlan(
    planOf("@kozmos-ds/react", "@kozmos-ds/styles", "@kozmos-ds/icons"),
    grouped,
    [],
    fixed,
  );
  assert.throws(
    () => validatePlan(planOf("@kozmos-ds/react"), grouped, [], fixed),
    /@kozmos-ds\/react, @kozmos-ds\/styles release together: the plan lists @kozmos-ds\/react but not @kozmos-ds\/styles/,
  );
  assert.throws(
    () =>
      validatePlan(
        planOf("@kozmos-ds/styles", "@kozmos-ds/icons"),
        grouped,
        [],
        fixed,
      ),
    /the plan lists @kozmos-ds\/styles but not @kozmos-ds\/react/,
  );
});

test("a fixed group's packages are planned at one version", () => {
  const drifted = grouped.map((p) =>
    p.name === "@kozmos-ds/styles" ? { ...p, version: "0.15.1" } : p,
  );
  assert.throws(
    () =>
      validatePlan(
        {
          schemaVersion: 1,
          tag: "latest",
          packages: drifted.filter((p) => p.name !== "@kozmos-ds/icons"),
        },
        drifted,
        [],
        fixed,
      ),
    /release together at one version/,
  );
});

test("the fixed groups are read from the changesets config", async () => {
  const { fixedGroupsFrom } = await import("./policy.mjs");
  assert.deepEqual(fixedGroupsFrom(JSON.stringify({ fixed: fixed })), fixed);
  assert.deepEqual(fixedGroupsFrom(JSON.stringify({ fixed: [] })), []);
  assert.deepEqual(fixedGroupsFrom(JSON.stringify({})), []);
  assert.deepEqual(fixedGroupsFrom(null), []);
});

// @kozmos-ds/vue's channel (the owner's plan of 19-20 Nov 2026): a prerelease
// on `next` after each Vue wave, never `latest`, versioned by hand as
// `<styles version>-next.<n>`, the stylesheet it pins exactly.
const channel = [
  { name: "@kozmos-ds/react", version: "0.17.0" },
  { name: "@kozmos-ds/styles", version: "0.17.0" },
  { name: "@kozmos-ds/vue", version: "0.17.0-next.3" },
];
const vuePlan = (version, tag = "next") => ({
  schemaVersion: 1,
  tag,
  packages: [{ name: "@kozmos-ds/vue", version }],
});
const withVue = (version) =>
  channel.map((p) => (p.name === "@kozmos-ds/vue" ? { ...p, version } : p));

test("@kozmos-ds/vue is never planned on latest, at any version", () => {
  validatePlan(vuePlan("0.17.0-next.3"), channel);
  assert.throws(
    () => validatePlan(vuePlan("0.17.0-next.3", "latest"), channel),
    /@kozmos-ds\/vue publishes on next only, never latest/,
  );
  assert.throws(
    () => validatePlan(vuePlan("0.17.0", "latest"), withVue("0.17.0")),
    /@kozmos-ds\/vue publishes on next only, never latest/,
  );
});

test("@kozmos-ds/vue on next is a -next.<n> prerelease of the styles version it pins", () => {
  for (const version of ["0.17.0-next.0", "0.17.0-next.12"])
    validatePlan(vuePlan(version), withVue(version));
  for (const version of ["0.17.0", "0.17.0-beta.0", "0.17.0-next", "0.17.0-next.1.2"])
    assert.throws(
      () => validatePlan(vuePlan(version), withVue(version)),
      /@kozmos-ds\/vue@\S+ is not a next prerelease/,
    );
  assert.throws(
    () => validatePlan(vuePlan("0.16.0-next.4"), withVue("0.16.0-next.4")),
    /@kozmos-ds\/vue@0\.16\.0-next\.4 is built on @kozmos-ds\/styles 0\.17\.0: set it to 0\.17\.0-next\.0/,
  );
});

test("the workspace's @kozmos-ds/vue is public, on its channel, and outside Changesets", async () => {
  const fs = await import("node:fs");
  const { NEXT_ONLY } = await import("./policy.mjs");
  const read = (file) => JSON.parse(fs.readFileSync(file, "utf8"));
  const config = read(".changeset/config.json");
  assert.deepEqual(Object.keys(NEXT_ONLY), ["@kozmos-ds/vue"]);
  for (const [name, base] of Object.entries(NEXT_ONLY)) {
    const manifest = read(`packages/${name.split("/")[1]}/package.json`);
    const pinned = read(`packages/${base.split("/")[1]}/package.json`);
    assert.notEqual(manifest.private, true, `${name} is private`);
    assert.equal(manifest.publishConfig?.tag, "next", `${name} must default to npm's next tag`);
    // Changesets bumps a prerelease to its release (0.17.0-next.0 + patch is
    // 0.17.0), so the package is in `ignore`, and versioned by hand.
    assert.ok(config.ignore?.includes(name), `.changeset/config.json must ignore ${name}`);
    // The version is what any plan naming it would carry.
    validatePlan(vuePlan(manifest.version), [manifest, pinned]);
  }
});
