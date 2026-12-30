import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import ts from "typescript";
import * as KozmosBridge from "../src/react-bridge/index";
import { ENTRIES, REACT_EXPORTS, VUE_EXPORTS } from "./entries";
import {
  COMPOSABLES,
  CONSTANTS,
  entryOf,
  FUNCTIONS,
  LEAVING_BRIDGE,
  NOT_IN_VUE,
  PORTS,
  REACT_SOURCE,
  type Entry,
  type Port,
} from "./ports";
import { readStoryArgs } from "./parity/story-args";

/**
 * Vue 3 Phase 0, P0.4: nothing an entry exports, the package's own or
 * `./dashboard`, escapes the API contract (`contract/`) or the DOM parity
 * check (`parity/`). Each export
 * answers to a React export; each React story of a ported part is drawn in
 * both, or names the spec that draws what it shows; a part with no args
 * stories names where it is drawn; and each event names the spec that makes
 * it fire.
 */
const TEST = __dirname;
const exported = (module: object) => Object.keys(module).sort();

const entries = Object.keys(ENTRIES) as Entry[];

/** What ports.ts names in an entry, on one side. */
const named = (entry: Entry, side: "react" | "vue") => [
  ...[...PORTS, ...FUNCTIONS]
    .filter((item) => entryOf(item) === entry)
    .map((item) => item[side]),
  // Composables are the main entry's.
  ...(entry === "main" ? COMPOSABLES.map((pair) => pair[side]) : []),
  ...CONSTANTS.filter((item) => entryOf(item) === entry).map(
    (item) => item.name,
  ),
];

describe("every Vue export answers to React", () => {
  it.each(entries)(
    "is a port, a composable, a function or a constant of its entry, each named once: %s",
    (entry) => {
      const known = named(entry, "vue");
      expect(known.length).toBeGreaterThan(0);
      expect(new Set(known).size).toBe(known.length);
      expect(exported(ENTRIES[entry].vue)).toEqual([...known].sort());
    },
  );

  it("exports no name from two entries", () => {
    for (const side of ["react", "vue"] as const) {
      const names = entries.flatMap((entry) => exported(ENTRIES[entry][side]));
      expect(
        names.filter((name, at) => names.indexOf(name) !== at),
        side,
      ).toEqual([]);
    }
  });

  it("calls each function in both, in the spec it names", () => {
    for (const pair of FUNCTIONS) {
      const source = fs.readFileSync(path.join(TEST, pair.drawnIn), "utf8");
      expect(source, `${pair.drawnIn} calls no ${pair.vue}`).toMatch(
        new RegExp(`\\b${pair.vue}\\(`),
      );
      expect(source, `${pair.drawnIn} calls no React ${pair.react}`).toMatch(
        new RegExp(
          `${entryOf(pair) === "main" ? "KozmosReact" : "KozmosReactDashboard"}\\.${pair.react}\\b`,
        ),
      );
    }
  });

  it("gives each constant React's value", () => {
    for (const item of CONSTANTS) {
      const { react, reactName, vue } = ENTRIES[entryOf(item)];
      const { name } = item;
      expect(react[name], `${reactName} exports no ${name}`).toBeDefined();
      expect(vue[name], name).toEqual(react[name]);
    }
  });

  it.each(entries)("names a React export that exists: %s", (entry) => {
    const { react, reactName } = ENTRIES[entry];
    for (const name of named(entry, "react"))
      expect(name in react, `${reactName} exports no ${name}`).toBe(true);
  });
});

/**
 * The reverse: every React part a Vue app can use, natively or through the
 * bridge, by the name React gives it with `Kozmos` before it, whichever
 * entry React ships it from. A React
 * export is a part when it is a function component or a forwardRef, memo or
 * lazy one; a constant or a context provider (`EmptyStateDensity`) is not.
 * A part that is another export under a second name (`FormField` is
 * `FieldWrapper`) is reachable when that export is. A part Vue cannot reach
 * is named in `NOT_IN_VUE` with why and its wave, and a name there that Vue
 * reaches fails, so the list only shrinks.
 */
const COMPONENT_TYPES = new Set(
  ["react.forward_ref", "react.memo", "react.lazy"].map((name) =>
    Symbol.for(name),
  ),
);
const isPart = (value: unknown) =>
  typeof value === "function" ||
  (typeof value === "object" &&
    value !== null &&
    COMPONENT_TYPES.has((value as { $$typeof?: symbol }).$$typeof!));
const reactParts = () =>
  Object.entries(REACT_EXPORTS)
    .filter(([name, value]) => /^[A-Z]/.test(name) && isPart(value))
    .map(([name]) => name)
    .sort();
const reachable = (name: string): boolean => {
  if (
    PORTS.some((port) => port.react === name) ||
    `Kozmos${name}` in VUE_EXPORTS ||
    `Kozmos${name}` in KozmosBridge
  )
    return true;
  const value = REACT_EXPORTS[name];
  return Object.entries(REACT_EXPORTS).some(
    ([other, same]) =>
      other !== name &&
      same === value &&
      (PORTS.some((port) => port.react === other) ||
        `Kozmos${other}` in VUE_EXPORTS ||
        `Kozmos${other}` in KozmosBridge),
  );
};

describe("every React part is reachable from Vue", () => {
  // The Vue SDK's routes and guidance were the last bridged. A React part
  // that has no Vue port yet may be wrapped in the bridge until it has: it is
  // then named here, a decision a reader sees, and the bridge's specs hold
  // it to React's types.
  const BRIDGED: string[] = [];
  it("needs no bridge: the bridge exports no part but those named here", () => {
    expect(
      exported(KozmosBridge).filter((name) => name !== "createVueWrapper"),
    ).toEqual(BRIDGED);
  });

  it("is native, bridged, or named in NOT_IN_VUE", () => {
    expect(
      reactParts().filter((name) => !reachable(name) && !(name in NOT_IN_VUE)),
    ).toEqual([]);
  });

  it("names in NOT_IN_VUE only React parts Vue cannot reach, each with why", () => {
    const parts = new Set(reactParts());
    expect(
      Object.keys(NOT_IN_VUE).filter(
        (name) => !parts.has(name) || reachable(name),
      ),
    ).toEqual([]);
    for (const { why } of Object.values(NOT_IN_VUE))
      expect(why.trim().length).toBeGreaterThan(20);
  });
});

/**
 * One name is one component (`src/react-bridge/index.ts`): a part leaves
 * the bridge when its Vue port lands in an entry of its own, so an app that
 * imports `KozmosBadge` from either gets the same part. A port whose bridge
 * entry is still to be taken out is named in `LEAVING_BRIDGE`, with why;
 * a name there that is not both native and bridged fails, so the list
 * never outlives what it excuses.
 */
describe("the bridge exports no part another entry exports", () => {
  const both = () =>
    exported(VUE_EXPORTS).filter((name) => name in KozmosBridge);

  it("exports each native part from its own entry only", () => {
    expect(both().filter((name) => !(name in LEAVING_BRIDGE))).toEqual([]);
  });

  it("names in LEAVING_BRIDGE only native parts still in the bridge", () => {
    expect(Object.keys(LEAVING_BRIDGE).sort()).toEqual(
      Object.keys(LEAVING_BRIDGE)
        .filter((name) => both().includes(name))
        .sort(),
    );
    for (const reason of Object.values(LEAVING_BRIDGE))
      expect(reason.trim().length).toBeGreaterThan(20);
  });
});

/**
 * A spec, relative to test/, that exists and draws the part in both: it
 * imports the Vue part from its entry's source and uses it, and it uses
 * React's part from React's entry of the same name. A comment or a string
 * naming either is not a drawing of it.
 */
const VUE_SOURCE: Record<Entry, RegExp> = {
  main: /(^|\/)src\/index$|^\.\.\/\.\.\/index$/,
  dashboard: /(^|\/)src\/dashboard\/index$/,
};
function drawsIn(spec: string, port: Port) {
  const file = path.join(TEST, spec);
  expect(fs.existsSync(file), `${spec} does not exist`).toBe(true);
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(file, "utf8"),
    ts.ScriptTarget.Latest,
    true,
  );
  let vueImported = false;
  let vueUsed = false;
  let reactNamespace: string | null = null;
  let reactNamed = false;
  let reactUsed = false;
  for (const statement of source.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      !ts.isStringLiteral(statement.moduleSpecifier)
    )
      continue;
    const from = statement.moduleSpecifier.text;
    const bindings = statement.importClause?.namedBindings;
    if (!bindings) continue;
    if (VUE_SOURCE[entryOf(port)].test(from) && ts.isNamedImports(bindings))
      vueImported ||= bindings.elements.some((e) => e.name.text === port.vue);
    if (from === ENTRIES[entryOf(port)].reactName) {
      if (ts.isNamespaceImport(bindings)) reactNamespace = bindings.name.text;
      else
        reactNamed ||= bindings.elements.some(
          (e) => e.name.text === port.react,
        );
    }
  }
  const visit = (node: ts.Node) => {
    if (ts.isImportDeclaration(node)) return;
    if (ts.isIdentifier(node) && node.text === port.vue) vueUsed = true;
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === reactNamespace &&
      node.name.text === port.react
    )
      reactUsed = true;
    if (reactNamed && ts.isIdentifier(node) && node.text === port.react)
      reactUsed = true;
    ts.forEachChild(node, visit);
  };
  visit(source);
  expect(
    vueImported,
    `${spec} does not import ${port.vue} from the source`,
  ).toBe(true);
  expect(vueUsed, `${spec} imports ${port.vue} but never uses it`).toBe(true);
  expect(reactUsed, `${spec} never draws React's ${port.react}`).toBe(true);
  return source;
}

/**
 * Whether a spec listens for an event on the part itself: a handler prop of
 * that name in the props of `h(<the Vue part>, { … })`.
 */
function listensOn(source: ts.SourceFile, vue: string, handler: string) {
  let found = false;
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "h" &&
      node.arguments.length > 1 &&
      ts.isIdentifier(node.arguments[0]) &&
      node.arguments[0].text === vue &&
      ts.isObjectLiteralExpression(node.arguments[1])
    )
      found ||= node.arguments[1].properties.some(
        (p) =>
          ts.isPropertyAssignment(p) &&
          (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) &&
          p.name.text === handler,
      );
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe("every React story of a ported part is drawn in both", () => {
  for (const port of PORTS)
    it(port.vue, () => {
      if (!port.stories) {
        expect(
          port.drawnIn,
          `${port.vue} has no stories: name drawnIn`,
        ).toBeTruthy();
        drawsIn(port.drawnIn!, port);
        return;
      }
      const file = path.join(REACT_SOURCE, port.stories);
      expect(fs.existsSync(file), `${port.stories} does not exist`).toBe(true);
      const { stories, rendered } = readStoryArgs(file);
      // What stories.parity.spec.ts cannot draw from args, and only that, is
      // named with the spec that draws it: a story with its own render, or
      // with args the reader cannot read.
      const elsewhere = [
        ...rendered,
        ...stories
          .filter((story) => story.unread.length)
          .map((story) => story.name),
      ];
      expect(Object.keys(port.elsewhere ?? {}).sort()).toEqual(
        elsewhere.sort(),
      );
      for (const spec of Object.values(port.elsewhere ?? {}))
        drawsIn(spec, port);
      // With no args story drawn, stories.parity.spec.ts draws only its
      // attributes.
      if (!stories.some((story) => !story.unread.length)) {
        expect(
          port.drawnIn,
          `${port.stories} has no args story drawn: name drawnIn`,
        ).toBeTruthy();
        drawsIn(port.drawnIn!, port);
      }
    });
});

describe("every event a port declares is seen to fire", () => {
  for (const port of PORTS)
    it(port.vue, () => {
      const component = VUE_EXPORTS[port.vue] as {
        emits?: string[] | Record<string, unknown>;
      };
      const declared = Array.isArray(component.emits)
        ? component.emits
        : Object.keys(component.emits ?? {});
      expect(Object.keys(port.events ?? {}).sort()).toEqual(
        [...declared].sort(),
      );
      for (const [event, spec] of Object.entries(port.events ?? {})) {
        const source = drawsIn(spec, port);
        // The spec listens for it on the part, by the handler prop Vue's
        // types give it.
        const handler = `on${event[0].toUpperCase()}${event.slice(1)}`;
        const listens = listensOn(source, port.vue, handler);
        expect(listens, `${spec} never listens for ${event} (${handler})`).toBe(
          true,
        );
      }
    });
});

/**
 * A compound's part names the port it draws inside, and a part that draws
 * no element in a test's document names, with why, the spec that draws it
 * where it does (`Port.within`, `Port.unmarked`).
 */
describe("every part drawn inside another, or nowhere, says where it is drawn", () => {
  for (const port of PORTS.filter((p) => p.within || p.unmarked))
    it(port.vue, () => {
      // Each part named is a port, and the chain ends at one drawn on its
      // own, never back at a part already in it.
      const seen = new Set([port.react]);
      for (let at = port; at.within; ) {
        const outer = PORTS.find((p) => p.react === at.within);
        expect(outer, `${at.within} is not a port`).toBeTruthy();
        expect(seen.has(outer!.react), `${outer!.react} is inside itself`).toBe(
          false,
        );
        seen.add(outer!.react);
        at = outer!;
      }
      if (port.unmarked) {
        expect(port.unmarked.why.trim().length).toBeGreaterThan(20);
        drawsIn(port.unmarked.drawnIn, port);
      }
    });
});
