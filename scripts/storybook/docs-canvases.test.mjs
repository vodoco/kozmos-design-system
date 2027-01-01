// A docs page's example is the one the page names. Storybook's Canvas draws
// the page's first story when it is given none, whatever stands inside it, so
// `<Canvas><Story of={Large} /></Canvas>` was the default again on 97 pages
// (GAP-673). Each canvas says its story itself, and the story exists.
//
// Run: pnpm test:storybook-catalogue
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
const pages = execFileSync("git", ["ls-files", "-z", "--", "*.mdx"], {
  cwd: root,
  encoding: "utf8",
})
  .split("\0")
  .filter(Boolean);

/** The stories file a page imports under each name. */
function storiesOf(page, source) {
  return Object.fromEntries(
    [...source.matchAll(/import \* as (\w+) from ["'](\.[^"']+)["']/g)].flatMap(
      ([, name, from]) => {
        const at = path.resolve(root, path.dirname(page), from);
        const file = ["", ".ts", ".tsx"]
          .map((end) => at + end)
          .find((each) => fs.existsSync(each));
        return file ? [[name, fs.readFileSync(file, "utf8")]] : [];
      },
    ),
  );
}

test("every example on a docs page names its own story", () => {
  const wrong = [];
  let named = 0;
  for (const page of pages) {
    const source = fs.readFileSync(path.join(root, page), "utf8");
    const stories = storiesOf(page, source);
    for (const [canvas] of source.matchAll(/<Canvas\b[^>]*>/g)) {
      const [, file, story] = canvas.match(/\sof=\{(\w+)\.(\w+)\}/) ?? [];
      if (!story) {
        wrong.push(`${page}: ${canvas} names no story, so it draws the first`);
        continue;
      }
      named++;
      if (!new RegExp(`export const ${story}\\b`).test(stories[file] ?? ""))
        wrong.push(`${page}: ${canvas} names a story its file does not have`);
    }
  }
  assert.deepEqual(wrong, []);
  assert(named > 500, `${named} examples were read`);
});
