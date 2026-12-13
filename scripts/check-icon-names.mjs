// The by-name registry, held to itself and to its three platforms.
//
// Every alias resolves: a typo in a list of 57 is a name that silently draws
// nothing on the web and a stand-in on the natives, and an alias spelled like a
// name would take that name's place.
//
// The three platforms hold the same names: what SwiftUI's and Compose's
// `KozmosIcon` draw by name is the web's list, no more and no less, and their
// aliases are the web's. KozmosIconNamesTests and IconNamesTest prove the
// drawing, on a simulator and under Gradle; this says the same of the lists in
// a second, on any machine, before either has run.
//
// A close draws x-close (decision 253): the one cross in Figma's icon library,
// `Icon / x-close`, which every close Figma draws is. Until 13 Dec 2026 every
// close in code drew Pointr's other cross, `x` (`X`, 7 to 17 on the grid, so 8
// across at 16 where x-close is about 9.3), and the alias `x` → `x-close` hid
// the difference by name. So no part on the web, in Vue or in a story imports
// `X`, no alias is spelled `x`, the natives generate no `X` part glyph, and
// their overlay close draws `XClose`. Every X a part drew was a close, dismiss,
// remove or clear; one that means something else would take another glyph.
//
// scripts/ci/icon-names.test.mjs breaks each rule and reads the refusal.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const FILES = {
  registry: "packages/icons/src/registry.ts",
  swiftIcon: "packages/ios/Sources/Components/Icon/Icon.swift",
  swiftGlyph: "packages/ios/Sources/Components/Icon/PointrGlyph.swift",
  swiftGenerated:
    "packages/ios/Sources/Components/Icon/PointrIcons.generated.swift",
  kotlinIcon:
    "packages/android/src/main/java/com/kozmos/components/Icon/Icon.kt",
  kotlinGenerated:
    "packages/android/src/main/java/com/kozmos/components/Icon/PointrIcons.generated.kt",
  // KozmosModalCloseButton, Drawer's and Dialog's close (decisions 251, 253).
  swiftModalClose: "packages/ios/Sources/Components/Drawer/Drawer.swift",
  kotlinModalClose:
    "packages/android/src/main/java/com/kozmos/components/Drawer/Drawer.kt",
};

/** Where the web's and Vue's parts and the stories import their icons from. */
export const PART_ROOTS = [
  "packages/react/src",
  "packages/vue/src",
  "apps/docs/stories",
];

/** The source between two markers, or nothing to read if either has moved. */
function between(source, start, end, where) {
  const from = source.indexOf(start);
  const to = from < 0 ? -1 : source.indexOf(end, from + start.length);
  if (to < 0) throw new Error(`${where}: no "${start}" … "${end}" to read`);
  return source.slice(from + start.length, to);
}

const stripComments = (source) =>
  source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const quoted = (source) =>
  [...source.matchAll(/"([a-z0-9-]+)"/g)].map((match) => match[1]);

/** `key: value` lines of a TypeScript object, a quoted key or a bare one. */
const entries = (source, value) =>
  [
    ...source.matchAll(
      new RegExp(`^\\s*(?:"([a-z0-9-]+)"|([a-z0-9]+)):\\s*${value},?$`, "gm"),
    ),
  ].map((match) => [match[1] ?? match[2], match[3]]);

function readRegistry(source) {
  const code = stripComments(source);
  const where = FILES.registry;
  const names = quoted(
    between(code, "export const kozmosIconNames = [", "] as const", where),
  );
  const beyond = quoted(
    between(
      code,
      "export const kozmosIconNamesBeyondTheLibrary = [",
      "] as const",
      where,
    ),
  );
  const beyondMap = entries(
    between(code, "const kozmosIconsBeyondTheLibrary", "\n};", where),
    "([A-Za-z0-9]+)",
  );
  const lookup = entries(
    between(code, "export const kozmosIconRegistry", "\n};", where),
    "([A-Za-z0-9]+)",
  );
  const definitions = [
    ...between(
      code,
      "export const kozmosIconDefinitions",
      "\n];",
      where,
    ).matchAll(/\n {4}name: "([a-z0-9-]+)",[\s\S]*?\n {4}component: (\w+),/g),
  ].map((match) => [match[1], match[2]]);
  const aliases = entries(
    between(code, "export const kozmosIconAliases = {", "} as const", where),
    '"([a-z0-9-]+)"',
  );
  return { names, beyond, beyondMap, lookup, definitions, aliases };
}

const duplicates = (list) => [
  ...new Set(list.filter((item, index) => list.indexOf(item) !== index)),
];
const missing = (from, other) => from.filter((item) => !other.includes(item));

/** The names a platform's lists draw, and its aliases. */
function readSwift(files) {
  const where = "SwiftUI";
  const symbols = between(
    files.swiftIcon,
    "private static func knownSymbolName",
    "default: return nil",
    where,
  );
  const named = between(
    files.swiftGlyph,
    "static func named(_ name: String)",
    "default:",
    where,
  );
  const kinds = between(
    files.swiftGlyph,
    "static let wayfindingKinds: [String: String] = [",
    "]\n",
    where,
  );
  const data = between(
    files.swiftGenerated,
    "static func data(_ name: String)",
    "default: return nil",
    where,
  );
  const symbol = between(
    files.swiftGenerated,
    "static func symbol(_ name: String)",
    "default: return nil",
    where,
  );
  const aliasBlock = between(
    files.swiftGenerated,
    "enum KozmosIconAliases {",
    "default: return name",
    where,
  );
  const cases = (source) =>
    [...source.matchAll(/case "([a-z0-9-]+)":/g)].map((match) => match[1]);
  return {
    names: [
      ...cases(symbols),
      ...cases(named),
      ...cases(data),
      ...cases(symbol),
      ...[...kinds.matchAll(/"([a-z0-9-]+)":/g)].map((match) => match[1]),
    ],
    aliases: [
      ...aliasBlock.matchAll(/case "([a-z0-9-]+)": return "([a-z0-9-]+)"/g),
    ].map((match) => [match[1], match[2]]),
  };
}

function readCompose(files) {
  const where = "Compose";
  const known = between(
    files.kotlinIcon,
    "internal fun knownIconVector(rawName: String)",
    "else -> KozmosPointrIcons.named(name)",
    where,
  );
  const named = between(
    files.kotlinGenerated,
    "fun named(name: String): ImageVector? = when (name) {",
    "else -> null",
    where,
  );
  const aliasBlock = between(
    files.kotlinGenerated,
    "internal object KozmosIconAliases {",
    "else -> name",
    where,
  );
  const arms = (source) =>
    [...source.matchAll(/^\s*"([a-z0-9-]+)" ->/gm)].map((match) => match[1]);
  return {
    names: [...arms(known), ...arms(named)],
    aliases: [
      ...aliasBlock.matchAll(/^\s*"([a-z0-9-]+)" -> "([a-z0-9-]+)"/gm),
    ].map((match) => [match[1], match[2]]),
  };
}

/**
 * The parts that import Pointr's `X`, by the file and the name it takes
 * there: an import from `@kozmos-ds/icons` or its Vue entry that names `X`,
 * alone or `as` another name.
 */
export function partsDrawingX(parts) {
  const found = [];
  for (const [file, source] of Object.entries(parts)) {
    const imports = source.matchAll(
      /import\s*(?:type\s+)?\{([^}]*)\}\s*from\s*["']@kozmos-ds\/icons(?:\/vue)?["']/g,
    );
    for (const [, specifiers] of imports)
      for (const specifier of specifiers.split(",")) {
        const match = specifier.trim().match(/^X(?:\s+as\s+(\w+))?$/);
        if (match) found.push(`${file} (${match[1] ?? "X"})`);
      }
  }
  return found;
}

/** Every rule the registry breaks, each as a sentence naming what to fix. */
export function findProblems(files) {
  const problems = [];
  const web = readRegistry(files.registry);
  const known = [...web.names, ...web.beyond];

  // One list of names, however many places spell it.
  for (const item of duplicates(known))
    problems.push(`${item} is listed twice`);
  const definitionNames = web.definitions.map(([name]) => name);
  for (const name of missing(web.names, definitionNames))
    problems.push(`${name} is in kozmosIconNames with no definition`);
  for (const name of missing(definitionNames, web.names))
    problems.push(`${name} has a definition and is not in kozmosIconNames`);
  const lookup = new Map(web.lookup);
  const definitionsByName = new Map(web.definitions);
  for (const [name, component] of definitionsByName)
    if (lookup.get(name) !== component)
      problems.push(
        `the lookup draws ${name} with ${lookup.get(name) ?? "nothing"}, and its definition with ${component}`,
      );
  for (const name of missing([...lookup.keys()], definitionNames))
    problems.push(`the lookup draws ${name}, which has no definition`);
  const beyondMap = web.beyondMap.map(([name]) => name);
  for (const name of missing(web.beyond, beyondMap))
    problems.push(`${name} is beyond the library with nothing to draw it`);
  for (const name of missing(beyondMap, web.beyond))
    problems.push(`${name} draws beyond the library and is not listed there`);

  // Every alias resolves, in one step, and takes no name's place.
  for (const item of duplicates(web.aliases.map(([alias]) => alias)))
    problems.push(`the alias ${item} is listed twice`);
  for (const [alias, target] of web.aliases) {
    if (known.includes(alias))
      problems.push(`the alias ${alias} takes the place of the name ${alias}`);
    if (!known.includes(target))
      problems.push(
        `the alias ${alias} stands for ${target}, which draws nothing`,
      );
  }

  // A close draws x-close (decision 253), by name and by glyph.
  for (const [alias, target] of web.aliases)
    if (alias === "x")
      problems.push(
        `the alias x stands for ${target}: Pointr's x is another cross, so a close named x in code is not Figma's x-close (decision 253)`,
      );
  for (const part of partsDrawingX(files.parts ?? {}))
    problems.push(
      `${part} draws Pointr's x: a close draws XClose, Figma's x-close (decision 253)`,
    );
  if (/^\s*case "X":/m.test(files.swiftGenerated))
    problems.push(
      "SwiftUI generates Pointr's x as a part glyph: a close draws XClose, Figma's x-close (decision 253): run pnpm icons:native:generate",
    );
  if (/^\s*val X: ImageVector/m.test(files.kotlinGenerated))
    problems.push(
      "Compose generates Pointr's x as a part glyph: a close draws XClose, Figma's x-close (decision 253): run pnpm icons:native:generate",
    );
  if (!/KozmosPointrIconPaths\.part\("XClose"\)/.test(files.swiftModalClose))
    problems.push(
      "SwiftUI's KozmosModalCloseButton does not draw XClose, Figma's x-close (decision 253)",
    );
  if (!/imageVector = KozmosPointrIcons\.XClose\b/.test(files.kotlinModalClose))
    problems.push(
      "Compose's KozmosModalCloseButton does not draw XClose, Figma's x-close (decision 253)",
    );

  // The three platforms.
  for (const [platform, read] of [
    ["SwiftUI", readSwift],
    ["Compose", readCompose],
  ]) {
    const native = read(files);
    for (const name of missing(known, native.names))
      problems.push(`${platform} does not draw ${name}`);
    for (const name of missing(native.names, known))
      problems.push(`${platform} draws ${name}, which the web does not know`);
    const webAliases = new Map(web.aliases);
    const nativeAliases = new Map(native.aliases);
    for (const [alias, target] of webAliases)
      if (nativeAliases.get(alias) !== target)
        problems.push(
          `${platform} reads the alias ${alias} as ${nativeAliases.get(alias) ?? "nothing"}, the web as ${target}: run pnpm icons:native:generate`,
        );
    for (const alias of nativeAliases.keys())
      if (!webAliases.has(alias))
        problems.push(
          `${platform} has the alias ${alias}, which the web does not: run pnpm icons:native:generate`,
        );
  }
  return { problems, web };
}

/** Every source under the part roots that imports from `@kozmos-ds/icons`. */
function readParts() {
  const parts = {};
  const walk = (relative) => {
    for (const entry of fs.readdirSync(path.join(root, relative), {
      withFileTypes: true,
    })) {
      const child = `${relative}/${entry.name}`;
      if (entry.isDirectory()) {
        if (entry.name !== "node_modules") walk(child);
      } else if (/\.(?:tsx?|vue|mdx)$/.test(entry.name)) {
        const source = fs.readFileSync(path.join(root, child), "utf8");
        if (source.includes("@kozmos-ds/icons")) parts[child] = source;
      }
    }
  };
  for (const relative of PART_ROOTS) walk(relative);
  return parts;
}

export function readFiles() {
  return {
    ...Object.fromEntries(
      Object.entries(FILES).map(([key, relative]) => [
        key,
        fs.readFileSync(path.join(root, relative), "utf8"),
      ]),
    ),
    parts: readParts(),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = readFiles();
  const { problems, web } = findProblems(files);
  if (problems.length) {
    console.error(`${problems.length} icon name problem(s):`);
    for (const problem of problems) console.error(`  ${problem}`);
    process.exit(1);
  }
  console.log(
    `Icon names: ${web.names.length} in the registry, ${web.beyond.length} beyond it and ${web.aliases.length} aliases, on all three platforms; every close draws x-close, in ${Object.keys(files.parts).length} sources that import icons and both natives (decision 253)`,
  );
}
