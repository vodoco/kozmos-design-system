import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import YAML from "yaml";

// A release is dispatched only against a main-push CI run of the exact commit
// (policy.mjs), so a version commit must always start CI on main, while a
// documentation-only push still must not (the macOS runner bills at 10x).
const ci = YAML.parse(fs.readFileSync(".github/workflows/ci.yml", "utf8"));
const push = ci.on.push;

// GitHub's filter glob: `**` crosses directories, `*` stays inside one.
function glob(pattern) {
  let out = "";
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === "*" && pattern[i + 1] === "*") {
      out += ".*";
      i++;
    } else if (c === "*") out += "[^/]*";
    else out += c.replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

// `paths`: the last pattern a file matches decides it, a `!` pattern
// excluding; the push runs when any changed file ends included.
function runs(files) {
  return files.some((file) => {
    let included = false;
    for (const pattern of push.paths) {
      const negated = pattern.startsWith("!");
      if (glob(negated ? pattern.slice(1) : pattern).test(file))
        included = !negated;
    }
    return included;
  });
}

test("main's push filter is a paths list, never paths-ignore", () => {
  assert.deepEqual(push.branches, ["main"]);
  assert.equal(push["paths-ignore"], undefined);
  assert.ok(Array.isArray(push.paths));
  assert.equal(ci.on.pull_request.paths, undefined, "a PR always runs CI");
});

test("a version commit runs CI on main even when every file is Markdown", () => {
  // #651's files: the fold of #647 into the unpublished 0.17.4.
  assert.equal(
    runs([
      ".ai-skills/api-changelog.md",
      ".changeset/layers-close-on-a-tap-outside.md",
      ".changeset/select-list-fits-a-phone.md",
      ".changeset/tap-targets-44-on-touch.md",
      "packages/react/CHANGELOG.md",
      "packages/styles/CHANGELOG.md",
    ]),
    true,
  );
  assert.equal(runs(["packages/vue/CHANGELOG.md"]), true);
});

test("a documentation-only push does not run CI on main", () => {
  for (const files of [
    ["README.md"],
    ["docs/release-process.md", "docs/figma/notes.txt"],
    [".ai-skills/README.md", "packages/react/README.md"],
    [".changeset/some-change.md"],
    [".vscode/settings.json", "LICENSE"],
  ])
    assert.equal(runs(files), false, files.join(", "));
});

test("a code push runs CI on main", () => {
  assert.equal(runs(["packages/react/src/index.ts"]), true);
  assert.equal(runs(["docs/README.md", "package.json"]), true);
  assert.equal(runs([".github/workflows/ci.yml"]), true);
});
