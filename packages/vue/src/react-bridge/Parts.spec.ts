// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import ts from "typescript";
import * as KozmosReact from "@kozmos-ds/react";
import {
  REPOSITORY,
  TABLE,
  computeTakes,
  importedParts,
  renderTakes,
} from "../../scripts/bridge-takes.mjs";
import { OWN_TAKES } from "../../test/bridged-parts";
import { bridgeIndexParts } from "../../test/react-bridge-harness";
import type { Booleans, Takes } from "./react-adapter";

// The bridge with no part left: what its generator reads and writes then,
// and that both still work for a part that comes back. The other specs hold
// what the bridge does with a part, through the specs' own
// (test/bridged-parts.ts); test/coverage.spec.ts holds that none is here.

/** The bridge's index as it was with two parts left, in short. */
const TWO_LEFT = `import { createVueWrapper } from "./react-adapter";
import { DirectionStep, RouteSummary, type RouteSummaryProps } from "@kozmos-ds/react";
import type { ManoeuvreCard } from "@kozmos-ds/react";
export const KozmosDirectionStep = createVueWrapper(DirectionStep);
export const KozmosRouteSummary = createVueWrapper(
  RouteSummary,
);
`;

/** What a part-takes.ts exports, run as the module it is. */
function run(source: string) {
  const { outputText } = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  });
  const exports = {} as {
    PART_TAKES: Map<unknown, Takes>;
    ADAPTER_TAKES: Record<string, Takes>;
    PART_BOOLEANS: Map<unknown, Booleans>;
    ADAPTER_BOOLEANS: Record<string, Booleans>;
  };
  new Function("exports", "require", outputText)(exports, () => KozmosReact);
  return exports;
}

/**
 * The constants and imported values a part-takes.ts names once: tsc refuses
 * one nothing reads (noUnusedLocals), and an import of nothing.
 */
function unused(source: string) {
  const file = ts.createSourceFile(
    "part-takes.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
  );
  const declared: string[] = [];
  for (const node of file.statements) {
    if (ts.isImportDeclaration(node)) {
      const names = node.importClause?.namedBindings;
      const elements = names && ts.isNamedImports(names) ? names.elements : [];
      if (!elements.length) declared.push(node.getText());
      declared.push(...elements.map(({ name }) => name.text));
    }
    if (
      ts.isVariableStatement(node) &&
      !node.modifiers?.some(({ kind }) => kind === ts.SyntaxKind.ExportKeyword)
    )
      for (const { name } of node.declarationList.declarations)
        declared.push(name.getText());
  }
  const uses = new Map<string, number>();
  const visit = (node: ts.Node) => {
    if (ts.isIdentifier(node))
      uses.set(node.text, (uses.get(node.text) ?? 0) + 1);
    ts.forEachChild(node, visit);
  };
  visit(file);
  return declared.filter((name) => (uses.get(name) ?? 0) < 2);
}

describe("the bridge's index", () => {
  it("is read for the parts it wraps: both readings find two in an index that has two, and none in the bridge's", () => {
    const two = ["DirectionStep", "RouteSummary"];
    expect(importedParts(REPOSITORY, TWO_LEFT)).toEqual(two);
    expect(bridgeIndexParts(TWO_LEFT)).toEqual({
      vue: two.map((name) => `Kozmos${name}`),
      react: two,
    });
    expect(importedParts()).toEqual([]);
    expect(bridgeIndexParts()).toEqual({ vue: [], react: [] });
  });
});

describe("part-takes.ts", () => {
  it("is what bridge:takes writes: with no part, no table entry, no React part and no constant nothing reads", async () => {
    const written = await renderTakes();
    expect(readFileSync(TABLE, "utf8")).toBe(written);
    expect(written).not.toMatch(/from "@kozmos-ds\/react"/);
    expect(unused(written)).toEqual([]);
    const { PART_TAKES, PART_BOOLEANS, ADAPTER_TAKES, ADAPTER_BOOLEANS } =
      run(written);
    expect([...PART_TAKES, ...PART_BOOLEANS]).toEqual([]);
    expect({ ...ADAPTER_TAKES, ...ADAPTER_BOOLEANS }).toEqual({});
  }, 60_000);

  // Every part the specs wrap, and each alone: an entry the file writes once
  // for several parts, and the constants only some need.
  it.each([
    ["the specs' own parts", Object.keys(OWN_TAKES)],
    ...Object.keys(OWN_TAKES).map((name) => [name, [name]] as const),
  ] as [string, string[]][])(
    "for %s, is a module that gives each part what React's types say, with nothing unused",
    async (_, parts) => {
      const table = computeTakes(REPOSITORY, { parts });
      const written = await renderTakes(table);
      expect(unused(written)).toEqual([]);
      const { PART_TAKES, PART_BOOLEANS } = run(written);
      const react = (name: string) =>
        (KozmosReact as Record<string, unknown>)[name];
      expect([...PART_TAKES]).toEqual(
        parts.map((name) => [react(name), OWN_TAKES[name].takes]),
      );
      const sorted = (booleans: Booleans) => ({
        flags: [...booleans.flags].sort(),
        unions: [...booleans.unions].sort(),
        texts: [...booleans.texts].sort(),
      });
      expect(
        [...PART_BOOLEANS].map(([part, booleans]) => [part, sorted(booleans)]),
      ).toEqual(
        parts.map((name) => [react(name), sorted(OWN_TAKES[name].booleans)]),
      );
    },
    60_000,
  );
});
