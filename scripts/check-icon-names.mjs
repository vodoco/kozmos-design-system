// The by-name registry, held to itself and to its three platforms.
//
// Every alias resolves: a typo in the list is a name that silently draws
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
// So does every native close, remove and clear (decision 253, extended the same
// day): SwiftUI's drew SF Symbols' `xmark` and Compose's Material's `Close`,
// each its platform's cross, where Figma and the web draw x-close. No SwiftUI
// source names an `xmark` symbol and no Compose source draws Material's
// `Close`, `Clear` or `Cancel`, but for the two crosses NATIVE_CROSSES_ALLOWED
// names, neither of which is a close drawn; and both natives' `KozmosIcon`
// draws `x-close` from Pointr's artwork.
//
// And every other native icon is Kozmos's own (decision 299): the glyph the web
// draws in the same place, from the same paths, not an SF Symbol or a Material
// icon. So no SwiftUI or Compose source draws a system icon but those
// SYSTEM_ICONS_ALLOWED names, each with its reason; the `iconName:` a part
// passes is a name Kozmos draws; and a mark a part asks for by name exists, so
// none is left out in silence.
//
// An alias spelled like a Pointr icon draws that icon (the owner, 13 Dec 2026):
// `delete` stood for `trash-01` where Pointr's `delete` is a backspace key, so
// code and Figma drew different artwork under one name. An alias whose name the
// Pointr Icon Library also has must draw that icon's own paths.
//
// scripts/ci/icon-names.test.mjs breaks each rule and reads the refusal.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export const FILES = {
  registry: "packages/icons/src/registry.ts",
  pointrIcons: "packages/icons/src/pointr/icons.generated.ts",
  swiftIcon: "packages/ios/Sources/Components/Icon/Icon.swift",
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

/** Where SwiftUI's and Compose's parts are. */
export const NATIVE_ROOTS = [
  "packages/ios/Sources",
  "packages/android/src/main/java",
];

/**
 * The SF Symbols crosses a SwiftUI source may still name, and why: it is not
 * a close that draws its cross. `spokenOnly` is a cross never drawn, only the
 * name VoiceOver says, on a line that hands it to `accessibilityRepresentation`.
 */
export const NATIVE_CROSSES_ALLOWED = [
  {
    file: "packages/ios/Sources/Components/POICard/POICard.swift",
    symbol: "xmark.circle.fill",
    why: "the name the system says for the close in the reader's language when a product passes none (GAP-182); the close draws x-close",
    spokenOnly: true,
  },
];

const IOS_PARTS = "packages/ios/Sources/Components";
const ANDROID_PARTS = "packages/android/src/main/java/com/kozmos/components";

/**
 * The system icons a native source may still draw, and why (decision 299).
 * `draws` is the call as the source spells it. `spokenOnly` is one never drawn,
 * only the word VoiceOver says for it in the reader's language, on a line that
 * hands it to `accessibilityRepresentation`.
 */
export const SYSTEM_ICONS_ALLOWED = [
  {
    file: `${IOS_PARTS}/Icon/Icon.swift`,
    draws: 'Image(systemName: "questionmark.circle")',
    why: "the stand-in for a name nobody knows, so a mistake is seen",
  },
  {
    file: `${ANDROID_PARTS}/Icon/Icon.kt`,
    draws: "Icons.Default.Info",
    why: "the stand-in for a name nobody knows, so a mistake is seen",
  },
  {
    file: `${IOS_PARTS}/Icon/PartMark.swift`,
    draws: "Image(systemName: name)",
    why: "the app's own symbol, by the name it gives a part's iconName",
  },
  {
    file: `${IOS_PARTS}/Icon/PartMark.swift`,
    draws: "UIImage(systemName: name)",
    why: "asks whether the system has a word for the app's icon; draws nothing",
  },
  {
    file: `${IOS_PARTS}/Icon/PartMark.swift`,
    draws: "NSImage(systemSymbolName: name)",
    why: "asks whether the system has a word for the app's icon; draws nothing",
  },
  {
    file: `${IOS_PARTS}/MapControlButton/MapControlButton.swift`,
    draws: "Image(systemName: systemImage)",
    why: "the app's own symbol",
  },
  {
    file: `${IOS_PARTS}/MetaStrip/MetaStrip.swift`,
    draws: "Image(systemName: systemImage)",
    why: "the app's own symbol",
  },
  {
    file: `${IOS_PARTS}/POIDetailPanel/POIDetailContent.swift`,
    draws: "Image(systemName: systemImage)",
    why: "the app's own symbol, on a tag or a summary fact",
  },
  {
    file: `${ANDROID_PARTS}/Dialog/Dialog.figma.kt`,
    draws: "android.R.drawable.ic_menu_gallery",
    why: "a stand-in for the app's own picture, not an icon",
  },
  {
    file: `${ANDROID_PARTS}/ImageCropper/ImageCropper.figma.kt`,
    draws: "android.R.drawable.ic_menu_gallery",
    why: "a stand-in for the app's own picture, not an icon",
  },
  {
    file: `${IOS_PARTS}/Select/Select.swift`,
    draws: 'Image(systemName: "checkmark")',
    why: "the tick beside a row of the system's own menu",
  },
  {
    file: `${IOS_PARTS}/POICard/POICard.swift`,
    draws: 'Image(systemName: "xmark.circle.fill")',
    why: "the system's word for the close when a product passes none (GAP-182)",
    spokenOnly: true,
  },
  {
    file: `${IOS_PARTS}/Pagination/Pagination.swift`,
    draws: 'Image(systemName: "ellipsis")',
    why: "the system's word for the pages left out",
    spokenOnly: true,
  },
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

/** The names a platform's generated file draws, and its aliases. */
function readSwift(files) {
  const where = "SwiftUI";
  const block = (name, end) =>
    between(files.swiftGenerated, `static func ${name}`, end, where);
  const data = block("data(_ name: String)", "default: return nil");
  const symbol = block("symbol(_ name: String)", "default: return nil");
  const wayfinding = block("wayfinding(_ name: String)", "default: return nil");
  const aliasBlock = between(
    files.swiftGenerated,
    "enum KozmosIconAliases {",
    "default: return name",
    where,
  );
  const cases = (source) =>
    [...source.matchAll(/case "([a-z0-9-]+)":/g)].map((match) => match[1]);
  return {
    names: [...cases(data), ...cases(symbol), ...cases(wayfinding)],
    aliases: [
      ...aliasBlock.matchAll(/case "([a-z0-9-]+)": return "([a-z0-9-]+)"/g),
    ].map((match) => [match[1], match[2]]),
  };
}

function readCompose(files) {
  const where = "Compose";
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
    names: arms(named),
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

/** The source with its comments blanked, line for line. */
const withoutComments = (source) =>
  source
    .replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, " "))
    .split("\n")
    .map((line) => line.replace(/(^|\s)\/\/.*$/, ""))
    .join("\n");

/**
 * The native sources that draw their platform's cross where Figma draws
 * x-close: an SF Symbols `xmark` in SwiftUI, Material's `Close`, `Clear` or
 * `Cancel` in Compose, each by its file and what it draws.
 */
export function nativeClosesDrawingAPlatformCross(natives) {
  const found = [];
  for (const [file, source] of Object.entries(natives)) {
    for (const line of withoutComments(source).split("\n")) {
      if (file.endsWith(".swift"))
        for (const [, symbol] of line.matchAll(/"(xmark[a-z0-9.]*)"/g)) {
          const allowed = NATIVE_CROSSES_ALLOWED.find(
            (entry) => entry.file === file && entry.symbol === symbol,
          );
          if (
            !allowed ||
            (allowed.spokenOnly &&
              !line.includes(".accessibilityRepresentation"))
          )
            found.push(`${file} draws SF Symbols' ${symbol}`);
        }
      if (file.endsWith(".kt"))
        for (const [cross] of line.matchAll(
          /\bIcons\.(?:Default|Filled|Outlined|Rounded|Sharp|TwoTone)\.(?:Close|Clear|Cancel)\b|\bmaterial\.icons\.\w+\.(?:Close|Clear|Cancel)\b/g,
        ))
          found.push(`${file} draws Material's ${cross}`);
    }
  }
  return found;
}

/** A call's argument as the source spells it, to the comma or bracket after it. */
function argument(line, from) {
  let depth = 0;
  for (let index = from; index < line.length; index++) {
    const character = line[index];
    if (character === "(") depth++;
    else if (character === ")" && depth-- === 0)
      return line.slice(from, index).trim();
    else if (character === "," && depth === 0)
      return line.slice(from, index).trim();
  }
  return line.slice(from).trim();
}

/**
 * The system icons the native sources draw, each by its file and the call: an
 * SF Symbol in SwiftUI, by name or through a `systemImage:`, and a Material or
 * platform icon in Compose. A `systemName:` a part hands on under its own
 * parameter counts where the part is told which symbol to draw, as
 * `iconAction(systemName: "plus")` does.
 */
export function nativeSystemIcons(natives) {
  const found = [];
  const add = (file, draws, line) => found.push({ file, draws, line });
  for (const [file, source] of Object.entries(natives))
    for (const line of withoutComments(source).split("\n")) {
      if (file.endsWith(".swift")) {
        for (const match of line.matchAll(
          /\b(?:(?:UI|NS)?Image\(\s*(systemName|systemSymbolName)|(?<!func )(\w+)\([^()]*\b(systemName|systemImage)|(systemName|systemImage))\s*:\s*/g,
        )) {
          const given = argument(line, match.index + match[0].length);
          const image = match[0].match(/^(?:UI|NS)?Image\(/)?.[0];
          if (image) add(file, `${image}${match[1]}: ${given})`, line);
          // A part's own parameter: refused where it is a symbol by name.
          else if (/"/.test(given))
            add(file, `${match[3] ?? match[4]}: ${given}`, line);
        }
      } else if (file.endsWith(".kt")) {
        for (const [icon] of line.matchAll(
          /(?<!\.)\bIcons\.(?:AutoMirrored\.)?(?:Default|Filled|Outlined|Rounded|Sharp|TwoTone)\.\w+/g,
        ))
          add(file, icon, line);
        for (const [icon] of line.matchAll(/\bandroid\.R\.drawable\.\w+/g))
          add(file, icon, line);
        const imported = line.match(
          /^import (androidx\.compose\.material\.icons\.[\w.]+\.\w+)$/,
        );
        if (imported) add(file, imported[1], line);
      }
    }
  return found;
}

/** The system icons no entry of SYSTEM_ICONS_ALLOWED names, and the entries that name none. */
export function systemIconProblems(natives) {
  const problems = [];
  const used = new Set();
  const imports = [];
  for (const icon of nativeSystemIcons(natives)) {
    if (icon.draws.startsWith("androidx.")) {
      imports.push(icon);
      continue;
    }
    const allowed = SYSTEM_ICONS_ALLOWED.find(
      (entry) => entry.file === icon.file && entry.draws === icon.draws,
    );
    if (
      allowed &&
      (!allowed.spokenOnly || icon.line.includes("accessibilityRepresentation"))
    )
      used.add(allowed);
    else problems.push(`${icon.file} draws the system's ${icon.draws}`);
  }
  // An import is an icon drawn under a name of its own, but for the ones an
  // allowed icon needs.
  for (const { file, draws } of imports) {
    const needed = SYSTEM_ICONS_ALLOWED.some(
      (entry) =>
        entry.file === file &&
        entry.draws.split(".").at(-1) === draws.split(".").at(-1),
    );
    if (!needed) problems.push(`${file} imports the system's ${draws}`);
  }
  for (const entry of SYSTEM_ICONS_ALLOWED)
    if (entry.file in natives && !used.has(entry))
      problems.push(
        `${entry.file} no longer draws ${entry.draws}: take it out of SYSTEM_ICONS_ALLOWED in scripts/check-icon-names.mjs`,
      );
  return problems;
}

/**
 * The marks a native source asks for by a name Kozmos draws nothing for: an
 * `iconName:`, a `KozmosIcon` or a `KozmosPartMark` by a literal name, which
 * would draw the app's symbol, the stand-in or nothing.
 */
export function unknownNativeMarks(natives, names, exports) {
  const found = [];
  for (const [file, source] of Object.entries(natives))
    for (const line of withoutComments(source).split("\n")) {
      for (const [, name] of line.matchAll(
        /\b(?:iconName|leadingIconName|iconNames?|KozmosIcon(?:\.image)?\(|KozmosPartMark\(|KozmosGivenMark\(|kozmosIconVector\(|resolveIconVector\()\s*[:=]?\s*"([^"]*)"/g,
      ))
        if (name && !names.includes(name))
          found.push(`${file} asks for ${name}`);
      for (const [, component] of line.matchAll(
        /\bKozmosPart(?:Mark\(|Glyph\.)part:?\(?\s*"([^"]+)"/g,
      ))
        if (!exports.includes(component))
          found.push(`${file} asks for the part glyph ${component}`);
    }
  return found;
}

/** Pointr's icons by their library name: the export, and its path data. */
export function readPointrIcons(source) {
  const icons = new Map();
  for (const block of source.split("\n/** ").slice(1)) {
    const name = block.match(/Pointr `([^`]+)`, node `/)?.[1];
    const component = block.match(/\nexport const (\w+) =/)?.[1];
    if (!name || !component) continue;
    const paths = [...block.matchAll(/\bd: "([^"]+)"/g)].map(
      (match) => match[1],
    );
    icons.set(name, { component, paths });
  }
  return icons;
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

  // An alias spelled like a Pointr icon draws that icon's artwork: one name,
  // one drawing, in code as in Figma.
  const pointr = readPointrIcons(files.pointrIcons);
  const pathsOf = new Map(
    [...pointr.values()].map(({ component, paths }) => [component, paths]),
  );
  const drawnBy = new Map([...web.lookup, ...web.beyondMap]);
  for (const [alias, target] of web.aliases) {
    const library = pointr.get(alias);
    if (!library) continue;
    const component = drawnBy.get(target);
    const drawn = pathsOf.get(component);
    if (!drawn || drawn.join(" ") !== library.paths.join(" "))
      problems.push(
        `the alias ${alias} draws ${target} (${component ?? "nothing"}), and Pointr's ${alias} is other artwork (${library.component}): code and Figma draw different icons under one name`,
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
  if (!/\bKozmosCloseMark\(size: Self\.glyphSize\)/.test(files.swiftModalClose))
    problems.push(
      "SwiftUI's KozmosModalCloseButton does not draw KozmosCloseMark, Figma's x-close (decision 253)",
    );
  if (!/imageVector = KozmosPointrIcons\.XClose\b/.test(files.kotlinModalClose))
    problems.push(
      "Compose's KozmosModalCloseButton does not draw XClose, Figma's x-close (decision 253)",
    );

  for (const close of nativeClosesDrawingAPlatformCross(files.natives ?? {}))
    problems.push(
      `${close}: a native close, remove or clear draws Pointr's x-close, as Figma and the web do (decision 253)`,
    );
  if (
    !/^\s*case "x-close": return \["M18 6L6 18M6 6L18 18"\]$/m.test(
      files.swiftGenerated,
    )
  )
    problems.push(
      "SwiftUI's KozmosIcon does not draw x-close from Pointr's artwork (decision 253): run pnpm icons:native:generate",
    );
  if (!/^\s*"x-close" -> XClose$/m.test(files.kotlinGenerated))
    problems.push(
      "Compose's KozmosIcon does not draw x-close from Pointr's artwork (decision 253): run pnpm icons:native:generate",
    );

  // Every other native icon is Kozmos's own (decision 299).
  for (const problem of systemIconProblems(files.natives ?? {}))
    problems.push(
      `${problem}: a native part draws the glyph the web draws there, KozmosPartMark in SwiftUI and KozmosPointrIcons in Compose (decision 299)`,
    );
  const partExports = [
    ...between(
      files.swiftGenerated,
      "static func part(_ component: String)",
      "default: return nil",
      "SwiftUI",
    ).matchAll(/case "(\w+)":/g),
  ].map((match) => match[1]);
  for (const mark of unknownNativeMarks(
    files.natives ?? {},
    [...known, ...web.aliases.map(([alias]) => alias)],
    partExports,
  ))
    problems.push(`${mark}, which Kozmos does not draw (decision 299)`);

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

/** Every SwiftUI and Compose source of the natives' parts. */
function readNatives() {
  const natives = {};
  const walk = (relative) => {
    for (const entry of fs.readdirSync(path.join(root, relative), {
      withFileTypes: true,
    })) {
      const child = `${relative}/${entry.name}`;
      if (entry.isDirectory()) walk(child);
      else if (/\.(?:swift|kt)$/.test(entry.name))
        natives[child] = fs.readFileSync(path.join(root, child), "utf8");
    }
  };
  for (const relative of NATIVE_ROOTS) walk(relative);
  return natives;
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
    natives: readNatives(),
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
    `Icon names: ${web.names.length} in the registry, ${web.beyond.length} beyond it and ${web.aliases.length} aliases, on all three platforms; every close draws x-close, in ${Object.keys(files.parts).length} sources that import icons and ${Object.keys(files.natives).length} native sources (decision 253); no native source draws a system icon but the ${SYSTEM_ICONS_ALLOWED.length} allowed (decision 299); no alias names another Pointr icon`,
  );
}
