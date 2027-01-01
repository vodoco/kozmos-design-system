import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import test from "node:test";
import { readStories } from "../../apps/site/scripts/generate-reference.mjs";

const root = new URL("../../", import.meta.url);
const { entries, notInTheSdkYet } = JSON.parse(
  fs.readFileSync(new URL("catalogue.json", import.meta.url), "utf8"),
);
test("every public CSF file is registered, with stable IDs and retained scenario exports", () => {
  const files = [
    "packages/react/src",
    "apps/docs/src",
    "apps/docs/stories",
  ].flatMap((directory) =>
    fs
      .readdirSync(new URL(directory, root), { recursive: true })
      .filter((file) => file.endsWith(".stories.tsx"))
      .map((file) => path.posix.join(directory, file)),
  );
  assert.deepEqual(entries.map((entry) => entry.file).sort(), files.sort());
  assert.equal(new Set(entries.map((entry) => entry.id)).size, entries.length);
  for (const entry of entries) {
    const source = fs.readFileSync(new URL(entry.file, root), "utf8");
    const meta = readStories(source, entry.file);
    assert.equal(meta.title, entry.title, entry.file);
    assert.equal(meta.id, entry.id, `${entry.file}: stable URL ID`);
    assert.match(
      meta.title,
      /^(Foundations|Core|SDK|Dashboard|Charts|Examples|Guides)\//,
    );
    const exports = [...source.matchAll(/^export const (\w+)/gm)].map(
      (match) => match[1],
    );
    assert.deepEqual(
      exports.sort(),
      [...entry.exports].sort(),
      `${entry.file}: scenario coverage`,
    );
  }
});

test("navigation and place-detail references do not masquerade as duplicate SDK components", () => {
  const title = (suffix) =>
    entries.find((entry) => entry.file.endsWith(suffix))?.title;
  assert.equal(
    title("POIDetailPanel.stories.tsx"),
    "SDK/Place details/POIDetailPanel",
  );
  assert.equal(
    title("POIDetailExamples.stories.tsx"),
    "Examples/Place details/Venue scenarios",
  );
  assert.equal(
    title("POIDetailCard.stories.tsx"),
    "Guides/Design gap references/POI details",
  );
  assert.match(
    title("NavigationExamples.stories.tsx"),
    /^Examples\/Navigation\//,
  );
  assert.match(
    title("NavigationJourney.stories.tsx"),
    /^Examples\/Navigation\//,
  );
});

test("a part the SDK does not have yet says so first, on its page and in its source on every platform", () => {
  const read = (file) => fs.readFileSync(new URL(file, root), "utf8");
  // A declaration's own doc comment, its lines joined: the block that ends
  // right before it, or Swift's run of `///` lines.
  const docComment = (file, declaration) => {
    const source = read(file);
    const at = source.search(declaration);
    assert.notEqual(at, -1, `${file}: no ${declaration}`);
    const [comment = ""] =
      source
        .slice(0, at)
        .match(/(?:\/\*\*(?:(?!\*\/)[^])*\*\/|(?:^\/\/\/.*\n)+)\s*(?![^])/m) ??
      [];
    return comment
      .replace(/^\s*(?:\/\*\*|\*\/|\*|\/\/\/)/gm, "")
      .replace(/\s+/g, " ")
      .trim();
  };
  const unmarked = notInTheSdkYet.flatMap((name) => {
    const page = `packages/react/src/components/${name}/${name}.mdx`;
    const react = `packages/react/src/components/${name}/${name}.tsx`;
    const vue = `packages/vue/src/components/${name}/${name}.ts`;
    const ios = `packages/ios/Sources/Components/${name}/${name}.swift`;
    const android = `packages/android/src/main/java/com/kozmos/components/${name}/${name}.kt`;
    return [
      [page, read(page).split(`\n# ${name}\n`)[1].trim()],
      [react, docComment(react, new RegExp(`^const ${name} =`, "m"))],
      [vue, docComment(vue, new RegExp(`^export const Kozmos${name} =`, "m"))],
      [
        ios,
        docComment(ios, new RegExp(`^public struct Kozmos${name}\\b`, "m")),
      ],
      [
        android,
        docComment(
          android,
          new RegExp(`^@Composable\\nfun Kozmos${name}\\(`, "m"),
        ),
      ],
    ]
      .filter(([, words]) => !words.startsWith("Not in the SDK yet"))
      .map(([file, words]) => `${file}: ${words.slice(0, 40)}`);
  });
  assert.ok(notInTheSdkYet.length > 0);
  assert.deepEqual(unmarked, []);
});

test("no example screen uses a part the SDK does not have yet", () => {
  const uses = [
    "apps/docs/stories/examples",
    "apps/site/src",
    "apps/Playground.swiftpm/Sources",
  ].flatMap((directory) => {
    const files = fs
      .readdirSync(new URL(directory, root), { recursive: true })
      .filter((file) => /\.(tsx?|mdx|swift)$/.test(file));
    assert.ok(files.length > 0, directory);
    return files.flatMap((file) => {
      const source = fs.readFileSync(
        new URL(path.posix.join(directory, file), root),
        "utf8",
      );
      return notInTheSdkYet
        .filter((name) => new RegExp(`\\b(?:Kozmos)?${name}\\b`).test(source))
        .map((name) => `${directory}/${file}: ${name}`);
    });
  });
  assert.deepEqual(uses, []);
});
