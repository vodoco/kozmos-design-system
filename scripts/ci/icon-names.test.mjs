// The registry's rules, each broken on the real sources and each refusal read
// back: a green `pnpm icons:names:check` says nothing unless the check can fail.
import assert from "node:assert/strict";
import { test } from "node:test";
import { findProblems, readFiles } from "../check-icon-names.mjs";

const files = readFiles();

/** The real sources with one replacement, which must have found its text. */
function broken(key, from, to) {
  assert.ok(files[key].includes(from), `no "${from}" in ${key}`);
  return { ...files, [key]: files[key].replace(from, to) };
}

const refused = (changed, pattern) => {
  const { problems } = findProblems(changed);
  assert.ok(
    problems.some((problem) => pattern.test(problem)),
    `nothing matched ${pattern}: ${problems.join(" | ") || "no problems"}`,
  );
};

test("the sources as they stand break no rule", () => {
  assert.deepEqual(findProblems(files).problems, []);
});

test("an alias that resolves to nothing is refused", () => {
  refused(
    broken("registry", '  add: "plus",', '  add: "pluss",'),
    /the alias add stands for pluss, which draws nothing/,
  );
});

test("an alias may stand for a name beyond the library", () => {
  const web = findProblems(files).web;
  assert.ok(web.beyond.includes("route-entrance-exit"));
  assert.ok(
    web.aliases.some(
      ([alias, target]) =>
        alias === "entrance-exit" && target === "route-entrance-exit",
    ),
  );
});

test("an alias spelled like a name is refused: it would take the name's place", () => {
  refused(
    broken("registry", '  add: "plus",', '  add: "plus",\n  plane: "bus",'),
    /the alias plane takes the place of the name plane/,
  );
});

test("a name with no definition, or a lookup that disagrees with its definition, is refused", () => {
  refused(
    broken(
      "registry",
      'export const kozmosIconNames = [\n  "activity",',
      'export const kozmosIconNames = [\n  "activity",\n  "train",',
    ),
    /train is in kozmosIconNames with no definition/,
  );
  refused(
    broken("registry", '  "beaker-01": Beaker01,', '  "beaker-01": Plane,'),
    /the lookup draws beaker-01 with Plane, and its definition with Beaker01/,
  );
});

test("a name SwiftUI does not draw is refused, wherever SwiftUI draws it from", () => {
  refused(
    broken("swiftGenerated", 'case "plane": return', 'case "plane-x": return'),
    /SwiftUI does not draw plane/,
  );
  refused(
    broken("swiftIcon", 'case "wifi": return "wifi"', ""),
    /SwiftUI does not draw wifi/,
  );
  refused(
    broken("swiftGlyph", '"elevator-up": "lift-up", ', ""),
    /SwiftUI does not draw elevator-up/,
  );
});

test("a name Compose does not draw is refused, wherever Compose draws it from", () => {
  refused(
    broken("kotlinGenerated", '"plane" -> Plane', '"plane-x" -> Plane'),
    /Compose does not draw plane/,
  );
  refused(
    broken("kotlinIcon", '"wifi" -> Icons.Default.Wifi', ""),
    /Compose does not draw wifi/,
  );
});

test("a name only a native draws is refused", () => {
  refused(
    broken(
      "kotlinGenerated",
      '"plane" -> Plane',
      '"plane" -> Plane\n        "train" -> Plane',
    ),
    /Compose draws train, which the web does not know/,
  );
  refused(
    broken(
      "swiftGenerated",
      'case "plane": return',
      'case "train": return ["M1 1"]\n        case "plane": return',
    ),
    /SwiftUI draws train, which the web does not know/,
  );
});

test("a platform's aliases are the web's, one for one", () => {
  refused(
    broken(
      "swiftGenerated",
      'case "atm": return "credit-card-01"',
      'case "atm": return "wifi"',
    ),
    /SwiftUI reads the alias atm as wifi, the web as credit-card-01/,
  );
  refused(
    broken("kotlinGenerated", '"atm" -> "credit-card-01"', ""),
    /Compose reads the alias atm as nothing, the web as credit-card-01/,
  );
  refused(
    broken(
      "kotlinGenerated",
      '"atm" -> "credit-card-01"',
      '"atm" -> "credit-card-01"\n        "bank" -> "credit-card-01"',
    ),
    /Compose has the alias bank, which the web does not/,
  );
});

/** The real sources with one more part, as a file under the part roots. */
const withPart = (file, source) => ({
  ...files,
  parts: { ...files.parts, [file]: source },
});

test("the parts are read: every close the web and Vue draw imports its icons", () => {
  for (const file of [
    "packages/react/src/components/Dialog/Dialog.tsx",
    "packages/vue/src/components/Dialog/Dialog.ts",
    "packages/react/src/components/Card/Card.mdx",
  ])
    assert.ok(file in files.parts, `${file} was not read`);
});

test("a part that draws Pointr's x for a close is refused, by any name (decision 253)", () => {
  refused(
    withPart(
      "packages/react/src/components/Odd/Odd.tsx",
      'import { Check, X } from "@kozmos-ds/icons";\n',
    ),
    /Odd\.tsx \(X\) draws Pointr's x: a close draws XClose/,
  );
  refused(
    withPart(
      "packages/vue/src/components/Odd/Odd.ts",
      'import {\n  X as Cross,\n  Check,\n} from "@kozmos-ds/icons/vue";\n',
    ),
    /Odd\.ts \(Cross\) draws Pointr's x/,
  );
  refused(
    broken(
      "swiftModalClose",
      'KozmosPointrIconPaths.part("XClose")',
      'KozmosPointrIconPaths.part("X")',
    ),
    /SwiftUI's KozmosModalCloseButton does not draw XClose/,
  );
  refused(
    broken(
      "kotlinModalClose",
      "imageVector = KozmosPointrIcons.XClose",
      "imageVector = KozmosPointrIcons.X",
    ),
    /Compose's KozmosModalCloseButton does not draw XClose/,
  );
});

test("XClose, and another icon whose name starts with X, are not Pointr's x", () => {
  const { problems } = findProblems(
    withPart(
      "packages/react/src/components/Odd/Odd.tsx",
      'import { XClose, XCircle as Clear } from "@kozmos-ds/icons";\n',
    ),
  );
  assert.deepEqual(problems, []);
});

test("the alias x is refused: a close by name is x-close, as Figma names it (decision 253)", () => {
  refused(
    broken(
      "registry",
      '  warning: "alert-triangle",',
      '  warning: "alert-triangle",\n  x: "x-close",',
    ),
    /the alias x stands for x-close: Pointr's x is another cross/,
  );
});

test("a native part glyph of Pointr's x is refused (decision 253)", () => {
  refused(
    broken(
      "swiftGenerated",
      '        case "LinkExternal01": return',
      '        case "X": return ["M17 7L7 17M7 7L17 17"]\n        case "LinkExternal01": return',
    ),
    /SwiftUI generates Pointr's x as a part glyph/,
  );
  refused(
    broken(
      "kotlinGenerated",
      "    val LinkExternal01: ImageVector",
      '    val X: ImageVector by lazy { outline("X", "M17 7L7 17M7 7L17 17") }\n\n    val LinkExternal01: ImageVector',
    ),
    /Compose generates Pointr's x as a part glyph/,
  );
});
