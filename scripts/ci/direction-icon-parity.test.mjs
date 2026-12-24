import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

// Four hand-kept tables say which mark each direction kind draws: React's
// DIRECTION_ICONS, SwiftUI's mark, Compose's icon() and the Figma plugin's
// DIRECTION_STEP_ICONS. Each platform's own tests restate its own table, so
// a change to one alone passed every check. This reads all four and holds
// them to each other.
const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const kebab = (name) =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const { glyphs } = JSON.parse(
  read("packages/icons/src/owned/navigation-glyphs.json"),
);
const glyphByName = new Map(glyphs.map((g) => [g.name, g]));
const glyphByKind = new Map(glyphs.map((g) => [g.kind, g]));
const glyphByKebab = new Map(glyphs.map((g) => [kebab(g.name), g]));

/** The text between `start` and the first `end` after it. */
function block(source, start, end, file) {
  const from = source.indexOf(start);
  assert.notEqual(from, -1, `${file}: ${start} not found`);
  return source.slice(from, source.indexOf(end, from));
}

/** Each table as a direction kind (kebab case) -> a wayfinding glyph's name, or a Pointr icon's as `arrow:arrow-up`. */
function tables() {
  const reactFile =
    "packages/react/src/components/DirectionStep/DirectionStep.tsx";
  const react = new Map(
    [
      ...block(read(reactFile), "DIRECTION_ICONS", "};", reactFile).matchAll(
        /^\s*"?([a-z-]+)"?:\s*(\w+),/gm,
      ),
    ].map(([, type, mark]) => [
      type,
      glyphByName.has(mark) ? mark : `arrow:${kebab(mark)}`,
    ]),
  );

  const swiftFile =
    "packages/ios/Sources/Components/DirectionStep/DirectionStep.swift";
  const swift = new Map(
    [
      ...read(swiftFile).matchAll(
        /case \.(\w+): return \.(named|wayfinding)\("([^"]+)"\)/g,
      ),
    ].map(([, type, kind, value]) => [
      kebab(type),
      kind === "wayfinding"
        ? (glyphByKind.get(value)?.name ?? `unknown wayfinding kind ${value}`)
        : `arrow:${value}`,
    ]),
  );

  const kotlinFile =
    "packages/android/src/main/java/com/kozmos/components/DirectionStep/DirectionStep.kt";
  const kotlin = new Map(
    [
      ...read(kotlinFile).matchAll(
        /KozmosDirectionKind\.(\w+) -> (?:KozmosNavigationGlyphs\.(\w+)|KozmosPointrIcons\.(\w+))/g,
      ),
    ].map(([, type, glyph, icon]) => [
      kebab(type),
      glyph ?? `arrow:${kebab(icon)}`,
    ]),
  );

  const pluginFile = "figma/foundations-importer/code.js";
  const plugin = new Map(
    [
      ...block(
        read(pluginFile),
        "const DIRECTION_STEP_ICONS = {",
        "};",
        pluginFile,
      ).matchAll(/^\s*(\w+): "([^"]+)",/gm),
    ].map(([, type, icon]) => [
      kebab(type),
      glyphByKebab.get(icon)?.name ?? `arrow:${icon}`,
    ]),
  );
  return { react, swift, kotlin, plugin };
}

test("every platform's direction table names the same nineteen types", () => {
  const { react, swift, kotlin, plugin } = tables();
  const types = [...react.keys()].sort();
  assert.equal(types.length, 19, `React names ${types.length} types`);
  for (const [name, table] of Object.entries({ swift, kotlin, plugin }))
    assert.deepEqual([...table.keys()].sort(), types, `${name}'s types`);
});

test("every direction draws the same mark on every platform", () => {
  const { react, swift, kotlin, plugin } = tables();
  let express = 0;
  for (const [type, mark] of react) {
    if (glyphByName.has(mark)) express += 1;
    // Straight on, the level changes and the transition are Pointr's arrows,
    // and every platform draws those too (decision 299).
    for (const [name, table] of Object.entries({ swift, kotlin, plugin }))
      assert.equal(
        table.get(type),
        mark,
        `${type}: React draws ${mark}, ${name} ${table.get(type)}`,
      );
  }
  assert.equal(express, 15, `${express} types draw Express glyphs`);
});
