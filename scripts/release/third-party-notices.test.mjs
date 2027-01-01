// A build drops comments, so a licence written in one does not reach who
// installs the package. Whatever a source file says is another's copyright
// must be in the THIRD-PARTY-NOTICES its package ships. Vue builds React's
// recipes into its own files, so it ships theirs too.
//
// Run: pnpm test:release
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

/** Each package, and the sources its build reads. */
const BUILT_FROM = {
  react: ["packages/react/src"],
  vue: ["packages/vue/src", "packages/react/src/recipes"],
  icons: ["packages/icons/src"],
};

/** The copyright lines in a package's sources, each with its file. */
function copyrights(folders) {
  const files = execFileSync("git", ["ls-files", "-z", "--", ...folders], {
    cwd: root,
    encoding: "utf8",
  })
    .split("\0")
    .filter((file) => /\.(?:tsx?|mjs|css)$/.test(file));
  return files.flatMap((file) =>
    [
      ...fs
        .readFileSync(path.join(root, file), "utf8")
        .matchAll(/Copyright \(c\) ([^\n*]+)/g),
    ].map((match) => ({ file, line: match[0].trim() })),
  );
}

for (const [name, folders] of Object.entries(BUILT_FROM)) {
  test(`${name} ships the licence of what its sources took from others`, () => {
    const found = copyrights(folders);
    if (found.length === 0) return;
    const { files } = JSON.parse(
      fs.readFileSync(path.join(root, `packages/${name}/package.json`), "utf8"),
    );
    assert(
      files.includes("THIRD-PARTY-NOTICES"),
      `packages/${name}/package.json lists THIRD-PARTY-NOTICES in files`,
    );
    const notices = fs.readFileSync(
      path.join(root, `packages/${name}/THIRD-PARTY-NOTICES`),
      "utf8",
    );
    for (const { file, line } of found)
      assert(
        notices.includes(line),
        `packages/${name}/THIRD-PARTY-NOTICES has "${line}", which ${file} names`,
      );
  });
}

test("the encoder's copyright is found where it is", () => {
  assert(
    copyrights(BUILT_FROM.vue).some(({ file }) => file.endsWith("qr-code.ts")),
  );
});
