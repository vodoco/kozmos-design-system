import fs from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import * as main from "../../index";
import * as recipes from "./index";

/**
 * `dashboard/recipes/` is shared with `@kozmos-ds/vue/dashboard`, which
 * builds it in: one import of React here, or of a Core part, and Vue's
 * Dashboard entry carries React. It needs no package today, so a module here
 * imports only the others; `src/recipes` has the same check for the main
 * entry's recipes.
 */
const RECIPES = path.resolve(__dirname);

/** What a recipe imports from outside the folder, as `file: specifier` lines. */
function forbiddenImports(modules: { file: string; source: string }[]) {
  const problems: string[] = [];
  for (const { file, source } of modules) {
    // Static and type imports, re-exports, import() and require().
    const named = ts.preProcessFile(source, true, true).importedFiles;
    for (const { fileName } of named) {
      const target = path.resolve(path.dirname(file), fileName);
      if (fileName.startsWith(".") && target.startsWith(RECIPES + path.sep))
        continue;
      problems.push(`${path.relative(RECIPES, file)}: ${fileName}`);
    }
  }
  return problems;
}

const recipeFiles = () =>
  (fs.readdirSync(RECIPES, { recursive: true }) as string[])
    .filter((file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file))
    .sort();

describe("the Dashboard's recipes are framework-free", () => {
  it("reads every one of them, each exported from the index", () => {
    const files = recipeFiles();
    expect(files).toContain("opening-hours-editor.ts");
    const index = fs.readFileSync(path.join(RECIPES, "index.ts"), "utf8");
    expect(
      [...index.matchAll(/^export \* from "\.\/(.+)";$/gm)]
        .map(([, name]) => `${name}.ts`)
        .concat("index.ts")
        .sort(),
    ).toEqual(files);
  });

  it("import only each other", () => {
    const read = recipeFiles().map((name) => {
      const file = path.join(RECIPES, name);
      return { file, source: fs.readFileSync(file, "utf8") };
    });
    expect(forbiddenImports(read)).toEqual([]);
  });

  it("names React, a Core part, a main-entry recipe and a type import as forbidden", () => {
    const planted = {
      file: path.join(RECIPES, "planted.ts"),
      source: [
        'import React from "react";',
        'import { Text } from "../../components/Text/Text";',
        'import { cn } from "../../recipes";',
        'type T = import("react-dom").Root;',
        'export * from "./brand-loader";',
      ].join("\n"),
    };
    expect(forbiddenImports([planted])).toEqual([
      "planted.ts: react",
      "planted.ts: ../../components/Text/Text",
      "planted.ts: ../../recipes",
      "planted.ts: react-dom",
    ]);
  });

  it("are no part of the main entry", () => {
    for (const name of Object.keys(recipes))
      expect(main).not.toHaveProperty(name);
  });
});
