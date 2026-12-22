/**
 * Controls for the native ink check's verdicts (scripts/lib/native-ink.mjs,
 * run by scripts/check-native-ink.mjs): decision 284, text and glyph ink in
 * foreground/0 from one default ink per native, KozmosInk.
 *
 * Each test hands `evaluate` a few sources and an allowlist, so none needs a
 * checkout. The last runs the check on this checkout's own sources and
 * allowlist, as CI does.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluate, INK_FILES, inkUses, THEME_FILE } from "./native-ink.mjs";
import { readSources } from "../check-native-ink.mjs";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const IOS_INK = `import SwiftUI

public enum KozmosInk {
    public static var \`default\`: Color { KozmosColors.primitivesColorsForeground0 }
}
`;
const ANDROID_INK = `package com.kozmos.components.surface

object KozmosInk {
    val Default: Color
        @Composable @ReadOnlyComposable get() = KozmosThemeTokens.primitivesColorsForeground0
}
`;
const THEME = `internal fun kozmosColorScheme(): ColorScheme =
    lightColorScheme(
        onBackground = KozmosInk.Default,
        onSurface = KozmosInk.Default,
        inverseSurface = KozmosThemeTokens.primitivesColorsForeground100,
    )
`;
const INVERSE = {
  platform: "android",
  file: THEME_FILE,
  use: "inverseSurface = KozmosThemeTokens.primitivesColorsForeground100",
  token: "foreground100",
  why: "a fill",
};

const IOS_PART = "packages/ios/Sources/Components/Part/Part.swift";
const ANDROID_PART =
  "packages/android/src/main/java/com/kozmos/components/Part/Part.kt";

/** A checkout whose inks are right, with `more` sources added or replaced. */
function tree(more = {}) {
  return {
    [INK_FILES.ios]: IOS_INK,
    [INK_FILES.android]: ANDROID_INK,
    [THEME_FILE]: THEME,
    ...more,
  };
}

test("a tree whose parts draw KozmosInk passes", () => {
  const result = evaluate(
    tree({
      [IOS_PART]: "Text(title).foregroundColor(KozmosInk.default)\n",
      [ANDROID_PART]: "Text(title, color = KozmosInk.Default)\n",
    }),
    [INVERSE],
  );
  assert.deepEqual(result.failures, []);
  assert.equal(result.allowed, 1);
});

test("foreground/100 as a part's ink fails, on each native, naming the line", () => {
  const { failures } = evaluate(
    tree({
      [IOS_PART]:
        "let a = 1\n        .foregroundColor(KozmosColors.primitivesColorsForeground100)\n",
      [ANDROID_PART]:
        "Text(title, color = KozmosThemeTokens.primitivesColorsForeground100)\n",
    }),
    [INVERSE],
  );
  assert.equal(failures.length, 2);
  assert.match(
    failures[0],
    /^packages\/ios\/Sources\/Components\/Part\/Part\.swift:2: foreground\/100, not React's foreground\/0: draw KozmosInk\.default/,
  );
  assert.match(
    failures[1],
    /Part\.kt:1: foreground\/100, not React's foreground\/0: draw KozmosInk\.Default/,
  );
});

test("foreground/0 read past KozmosInk fails", () => {
  const { failures } = evaluate(
    tree({
      [IOS_PART]:
        "Text(title).foregroundColor(KozmosColors.primitivesColorsForeground0)\n",
    }),
    [INVERSE],
  );
  assert.equal(failures.length, 1);
  assert.match(
    failures[0],
    /Part\.swift:1: foreground\/0 read directly: draw KozmosInk\.default/,
  );
});

test("a part reading Material's onSurface or onBackground fails; the theme may map them", () => {
  const { failures } = evaluate(
    tree({
      [ANDROID_PART]:
        "val words = MaterialTheme.colorScheme.onSurface\nval page = MaterialTheme.colorScheme.onBackground\nval muted = MaterialTheme.colorScheme.onSurfaceVariant\n",
    }),
    [INVERSE],
  );
  assert.equal(failures.length, 2);
  assert.match(
    failures[0],
    /Part\.kt:1: Material's onSurface or onBackground read as ink/,
  );
  assert.match(failures[1], /Part\.kt:2: /);
});

test("comments, strings and longer token names are not uses", () => {
  const swift = `// It drew KozmosColors.primitivesColorsForeground100.
/// foreground/100 was primitivesColorsForeground0's neighbour.
let name = "primitivesColorsForeground100"
let white = KozmosColors.primitivesColorsForeground1000
let wash = KozmosColors.primitivesColorsForeground100Alpha
`;
  assert.deepEqual(inkUses(swift, "swift"), []);
  const kotlin = `/* MaterialTheme.colorScheme.onSurface */\nval s = "colorScheme.onBackground"\n`;
  assert.deepEqual(inkUses(kotlin, "kotlin"), []);
});

test("an allowlisted use passes; the same use unlisted elsewhere fails", () => {
  const allow = [
    INVERSE,
    {
      platform: "ios",
      file: IOS_PART,
      use: ".foregroundColor(KozmosColors.primitivesColorsForeground100)",
      token: "foreground100",
      why: "React draws foreground/100 here too",
    },
  ];
  const line = ".foregroundColor(KozmosColors.primitivesColorsForeground100)\n";
  const other = "packages/ios/Sources/Components/Other/Other.swift";
  const { failures, allowed } = evaluate(
    tree({ [IOS_PART]: line, [other]: line }),
    allow,
  );
  assert.equal(allowed, 2);
  assert.equal(failures.length, 1);
  assert.match(
    failures[0],
    /^packages\/ios\/Sources\/Components\/Other\/Other\.swift:1: foreground\/100/,
  );
});

test("an entry for one token does not excuse another on its line", () => {
  const allow = [
    INVERSE,
    {
      platform: "ios",
      file: IOS_PART,
      use: ".fill(",
      token: "foreground0",
      why: "a wash",
    },
  ];
  const { failures } = evaluate(
    tree({ [IOS_PART]: ".fill(KozmosColors.primitivesColorsForeground100)\n" }),
    allow,
  );
  assert.ok(failures.some((f) => /Part\.swift:1: foreground\/100/.test(f)));
  assert.ok(
    failures.some((f) =>
      /"\.fill\(" \(foreground0\) matches no line: stale/.test(f),
    ),
  );
});

test("a stale entry, one matching more lines than its count, and one for a missing file fail", () => {
  const entry = (use, more = {}) => ({
    platform: "ios",
    file: IOS_PART,
    use,
    token: "foreground100",
    why: "kept",
    ...more,
  });
  const source =
    "a(KozmosColors.primitivesColorsForeground100)\na(KozmosColors.primitivesColorsForeground100)\n";
  const { failures } = evaluate(tree({ [IOS_PART]: source }), [
    INVERSE,
    entry("a(KozmosColors"),
    entry("b(KozmosColors"),
    entry("a(", { file: "packages/ios/Sources/Gone.swift" }),
  ]);
  assert.ok(
    failures.some((f) =>
      /"a\(KozmosColors" \(foreground100\) matches 2 lines, not 1/.test(f),
    ),
  );
  assert.ok(
    failures.some((f) =>
      /"b\(KozmosColors" \(foreground100\) matches no line: stale/.test(f),
    ),
  );
  assert.ok(failures.some((f) => /Gone\.swift does not exist/.test(f)));
  const counted = evaluate(tree({ [IOS_PART]: source }), [
    INVERSE,
    entry("a(KozmosColors", { count: 2 }),
  ]);
  assert.deepEqual(counted.failures, []);
});

test("an entry must say why, and name a known token on its own platform", () => {
  const { failures } = evaluate(tree(), [
    INVERSE,
    { platform: "ios", file: IOS_PART, use: "x", token: "foreground100" },
    {
      platform: "android",
      file: IOS_PART,
      use: "x",
      token: "foreground100",
      why: "w",
    },
    {
      platform: "ios",
      file: IOS_PART,
      use: "x",
      token: "foreground200",
      why: "w",
    },
  ]);
  assert.ok(failures.some((f) => /an entry has no why/.test(f)));
  assert.ok(
    failures.some((f) => /Part\.swift is not a android source/.test(f)),
  );
  assert.ok(failures.some((f) => /unknown token foreground200/.test(f)));
});

test("KozmosInk missing, or not foreground/0, fails on each native", () => {
  const missing = tree();
  delete missing[INK_FILES.ios];
  assert.ok(
    evaluate(missing, [INVERSE]).failures.some((f) =>
      /KozmosInk\.swift: missing/.test(f),
    ),
  );
  const wrong = tree({
    [INK_FILES.android]: ANDROID_INK.replace("Foreground0", "Foreground100"),
  });
  const { failures } = evaluate(wrong, [INVERSE]);
  assert.ok(
    failures.some((f) =>
      /Ink\.kt: KozmosInk's default is not foreground\/0/.test(f),
    ),
  );
  // Its foreground/100 is a use like any other.
  assert.ok(failures.some((f) => /Ink\.kt:5: foreground\/100/.test(f)));
});

test("Material's onSurface or onBackground not mapped to KozmosInk.Default fails", () => {
  const theme = THEME.replace(
    "onSurface = KozmosInk.Default",
    "onSurface = KozmosThemeTokens.primitivesColorsForeground100",
  );
  const { failures } = evaluate(tree({ [THEME_FILE]: theme }), [INVERSE]);
  assert.ok(
    failures.some((f) =>
      /Material's onSurface is not KozmosInk\.Default/.test(f),
    ),
  );
  assert.ok(!failures.some((f) => /Material's onBackground is not/.test(f)));
});

test("the generated token copies are never read as uses", () => {
  const { failures } = evaluate(
    tree({
      "packages/ios/Sources/KozmosColors.swift":
        "static var primitivesColorsForeground100: Color { x }\n",
      "packages/android/src/main/java/com/kozmos/tokens/KozmosThemeTokens.kt":
        "val primitivesColorsForeground0: Color get() = x\n",
    }),
    [INVERSE],
  );
  assert.deepEqual(failures, []);
});

test("this checkout passes, with every allowlist entry saying why", () => {
  const root = path.resolve(
    path.dirname(fileURLToPath(import.meta.url)),
    "../..",
  );
  const { allow } = JSON.parse(
    fs.readFileSync(path.join(root, "scripts/native-ink.json"), "utf8"),
  );
  const result = evaluate(readSources(root), allow);
  assert.deepEqual(result.failures, []);
  assert.ok(allow.every((entry) => entry.why.length > 20));
});
