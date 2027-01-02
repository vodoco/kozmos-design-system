import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import YAML from "yaml";

const workflow = YAML.parse(
  fs.readFileSync(".github/workflows/release.yml", "utf8"),
);
const source = JSON.stringify(workflow);

test("publication has only a manual trigger and read-only default permissions", () => {
  assert.deepEqual(Object.keys(workflow.on), ["workflow_dispatch"]);
  assert.deepEqual(workflow.permissions, { contents: "read", actions: "read" });
  for (const input of ["sha", "ci_run_id", "confirmation"]) {
    assert.equal(workflow.on.workflow_dispatch.inputs[input].required, true);
  }
  assert.equal(workflow.concurrency["cancel-in-progress"], false);
});

test("build and publish are separate, SHA-pinned, environment-fenced jobs", () => {
  assert.ok(workflow.jobs.prepare);
  assert.equal(workflow.jobs.publish.needs, "prepare");
  assert.equal(workflow.jobs.publish.environment, "npm-release");
  for (const [name, job] of Object.entries(workflow.jobs)) {
    const checkout = job.steps.find((step) =>
      step.uses?.startsWith("actions/checkout@"),
    );
    if (!checkout) {
      // A job that checks nothing out cannot be doing release work. It is held
      // to the opposite rule instead: no third-party code and no credential.
      // The guard job is one — it only compares two strings GitHub gave it.
      assert.ok(
        job.steps.every((step) => !step.uses),
        `${name} runs an action without checking out a reviewed tree`,
      );
      assert.doesNotMatch(
        JSON.stringify(job),
        /secrets\./,
        `${name} reads a secret without checking out a reviewed tree`,
      );
      continue;
    }
    assert.equal(checkout.with.ref, "${{ inputs.sha }}");
    assert.equal(checkout.with["persist-credentials"], false);
    assert.ok(
      job.steps.some(
        (step) => step.run === "node scripts/release/verify-request.mjs",
      ),
    );
    for (const step of job.steps.filter((s) => s.uses)) {
      assert.match(step.uses, /@[a-f0-9]{40}$/);
    }
  }
});

test("pnpm version is declared once, in the manifest", () => {
  // pnpm/action-setup v4 refuses to run when the action and package.json both
  // name a version: "Multiple versions of pnpm specified". On 2026-09-23 that
  // killed a release dispatch at step 3, before any validation ran, because CI
  // pinned v3 then — which has no such check — and this workflow pinned v4.
  const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.match(manifest.packageManager ?? "", /^pnpm@\d+\.\d+\.\d+$/);
  for (const [name, job] of Object.entries(workflow.jobs)) {
    for (const step of (job.steps ?? []).filter((s) =>
      s.uses?.startsWith("pnpm/action-setup@"),
    )) {
      assert.equal(
        step.with?.version,
        undefined,
        `${name} names a pnpm version the manifest already declares`,
      );
    }
  }
});

test("a release installs from the lockfile, never from a cache", () => {
  // actions/setup-node 5 restores a dependency cache by itself whenever
  // package.json names a package manager (ours names pnpm), unless
  // `package-manager-cache` is false. Other runs write that cache; what a
  // release installs comes from the lockfile alone.
  let checked = 0;
  for (const [name, job] of Object.entries(workflow.jobs)) {
    for (const step of (job.steps ?? []).filter((s) =>
      s.uses?.startsWith("actions/setup-node@"),
    )) {
      checked += 1;
      assert.equal(
        step.with?.["package-manager-cache"],
        false,
        `${name} lets setup-node restore a cache`,
      );
      assert.equal(step.with?.cache, undefined, `${name} asks for a cache`);
    }
  }
  assert.equal(checked, 2, "prepare and publish each set up Node once");
  assert.doesNotMatch(source, /actions\/cache@/);
});

test("a dispatch that is not main HEAD cannot conclude as success", () => {
  const guard = workflow.jobs.guard;
  assert.ok(guard, "no job runs when prepare and publish are skipped");
  assert.equal(guard.if, undefined, "the guard must not be skippable");
  const [step] = guard.steps;
  assert.deepEqual(Object.keys(step.env).sort(), [
    "CANDIDATE",
    "HEAD_SHA",
    "REF",
  ]);
  // The candidate is attacker-controlled input. It must reach the shell
  // through the environment, never interpolated into the script body.
  assert.doesNotMatch(step.run, /\$\{\{/);
  assert.match(step.run, /"\$CANDIDATE" != "\$HEAD_SHA"/);
  assert.match(step.run, /"\$REF" != "refs\/heads\/main"/);
});

test("only final publish step receives npm credential; no implicit publisher or rebuild", () => {
  assert.doesNotMatch(
    JSON.stringify(workflow.jobs.prepare),
    /secrets\.NPM_TOKEN/,
  );
  assert.doesNotMatch(JSON.stringify(workflow.env ?? {}), /NPM_TOKEN/);
  const publish = workflow.jobs.publish;
  assert.doesNotMatch(JSON.stringify(publish.env ?? {}), /secrets\.NPM_TOKEN/);
  const credentialSteps = publish.steps.filter((s) =>
    JSON.stringify(s).includes("secrets.NPM_TOKEN"),
  );
  assert.equal(credentialSteps.length, 1);
  assert.equal(credentialSteps[0].run, "node scripts/release/publish.mjs");
  assert.doesNotMatch(
    source,
    /changesets\/action|changeset publish|pnpm release/,
  );
  assert.doesNotMatch(JSON.stringify(publish), /turbo run build/);
  assert.equal(publish.steps.at(-1), credentialSteps[0]);
});

test("local release alias cannot publish and CI exercises the safety tests", () => {
  const pkg = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.equal(pkg.scripts.release, "node scripts/release/local-release.mjs");
  const ci = YAML.parse(fs.readFileSync(".github/workflows/ci.yml", "utf8"));
  assert.ok(ci.jobs.web.steps.some((s) => s.run === "pnpm test:release"));
});

test("only the publish job may mint an OIDC token, for npm provenance", () => {
  // Provenance (Olcay's decision 32, 2026-09-28): npm attests that each
  // package was built from this repository's commit by this workflow, which
  // needs an OIDC token. Only the job that publishes may mint one, and no job
  // gains write access to anything else. It was off while the repository was
  // private; npm issues provenance only for public repositories.
  assert.deepEqual(workflow.jobs.publish.permissions, {
    contents: "read",
    actions: "read",
    "id-token": "write",
  });
  for (const [name, job] of Object.entries(workflow.jobs)) {
    if (name === "publish") continue;
    assert.equal(job.permissions, undefined, `${name} widens its permissions`);
  }
  const publisher = fs.readFileSync("scripts/release/publish.mjs", "utf8");
  assert.match(publisher, /"--provenance"/);
  assert.doesNotMatch(publisher, /--provenance=false/);
});

test("the publish job's Node brings an npm that takes the workflow's identity", () => {
  // npm publishes with an identity from 11.5.1. Node 20 and 22 bring npm 10,
  // which says nothing of it and asks for a token.
  const node = workflow.jobs.publish.steps.find((step) =>
    step.uses?.startsWith("actions/setup-node@"),
  ).with["node-version"];
  assert.ok(parseInt(node, 10) >= 24, `Node ${node} brings npm 10`);
  const publisher = fs.readFileSync("scripts/release/publish.mjs", "utf8");
  assert.ok(
    publisher.indexOf("await credentialsFor(") <
      publisher.indexOf("await publishPrepared("),
    "npm is asked before the first write",
  );
});

test("every published package names this repository, as provenance requires", () => {
  // npm refuses a provenance statement whose source repository differs from
  // the package's `repository`. The manifests named the repository's old
  // name, `kozmos-design-system-`, which only a redirect made work. Every
  // public package under packages/, read rather than listed: a list of four
  // left @kozmos-ds/styles, the fifth, unchecked.
  const dirs = fs
    .readdirSync("packages", { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        fs.existsSync(`packages/${entry.name}/package.json`),
    )
    .map((entry) => entry.name)
    .filter(
      (dir) =>
        JSON.parse(fs.readFileSync(`packages/${dir}/package.json`, "utf8"))
          .private !== true,
    );
  for (const dir of ["react", "styles", "icons", "product-contracts", "tokens"])
    assert.ok(dirs.includes(dir), `packages/${dir} is public`);
  for (const dir of dirs) {
    const manifest = JSON.parse(
      fs.readFileSync(`packages/${dir}/package.json`, "utf8"),
    );
    assert.deepEqual(manifest.repository, {
      type: "git",
      url: "git+https://github.com/vodoco/kozmos-design-system.git",
      directory: `packages/${dir}`,
    });
    assert.equal(
      manifest.homepage,
      `https://github.com/vodoco/kozmos-design-system/tree/main/packages/${dir}#readme`,
    );
    assert.equal(
      manifest.bugs?.url,
      "https://github.com/vodoco/kozmos-design-system/issues",
    );
  }
});
