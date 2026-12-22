/**
 * The verdicts of the native ink check (scripts/check-native-ink.mjs), on
 * sources and an allowlist handed in, so its tests need no checkout.
 *
 * Decision 284 (the owner's ruling of 20 Dec 2026): text ink is foreground/0
 * on every platform, as React draws it (`text-foreground`,
 * `.kozmos-text-default`, or inherited from the root). SwiftUI and Compose
 * drew their text and glyphs in foreground/100 (#17191c light, #e8e6e3 dark)
 * part by part; each now reads one default ink, `KozmosInk.default` on
 * SwiftUI and `KozmosInk.Default` on Compose. What this holds, in code
 * only (comments and strings are masked first):
 *
 *   foreground/100   no native source names it, but where an allowlist entry
 *                    says why: React draws foreground/100 there too, or a
 *                    register row records a difference that is not decision
 *                    284's to change, or it is not ink (a fill).
 *   foreground/0     only KozmosInk reads it, so a part cannot pick its own
 *                    value again; an allowlist entry names each use that is
 *                    not text or glyph ink (a wash, a ring, a rim).
 *   Material         Compose's parts read KozmosInk, not
 *                    `MaterialTheme.colorScheme.onSurface` or `onBackground`,
 *                    and the theme maps both to KozmosInk.Default, so
 *                    Material's own defaults inside Kozmos draw Kozmos's ink.
 *   KozmosInk        each native defines its default ink as foreground/0.
 *
 * Every allowlist entry names its platform, its file, `use` (text found in
 * the line, in code), what it is for (`token`: foreground100, foreground0 or
 * material) and `why`; `count` when one use sits on several lines. An entry
 * that matches no line, or more lines than its count, fails, so the list
 * cannot outlive the code it excuses.
 */
import { maskSource } from "./native-prop-parity.mjs";

/** What each token is called in the native sources. */
export const TOKENS = {
  foreground100: /\bprimitivesColorsForeground100\b/,
  foreground0: /\bprimitivesColorsForeground0\b/,
  material: /\bcolorScheme\s*\.\s*(?:onSurface|onBackground)\b/,
};

/** Where each native's default ink is defined, and how. */
export const INK_FILES = {
  ios: "packages/ios/Sources/KozmosInk.swift",
  android:
    "packages/android/src/main/java/com/kozmos/components/Surface/Ink.kt",
};
const INK_DEFINITIONS = {
  ios: /public\s+static\s+var\s+`default`\s*:\s*Color\s*\{\s*KozmosColors\.primitivesColorsForeground0\s*\}/,
  android:
    /val\s+Default\s*:\s*Color\s*@Composable\s*@ReadOnlyComposable\s*get\s*\(\s*\)\s*=\s*KozmosThemeTokens\.primitivesColorsForeground0\b/,
};

/** Compose's Material bridge, and the two roles it must give Kozmos's ink. */
export const THEME_FILE =
  "packages/android/src/main/java/com/kozmos/components/ThemeProvider/ThemeProvider.kt";
const BRIDGED_ROLES = ["onBackground", "onSurface"];

/**
 * The files that define the tokens rather than use them: the generated token
 * copies (`pnpm tokens:native:copy`), never edited by hand.
 */
export function isTokenSource(file) {
  return (
    file === "packages/ios/Sources/KozmosColors.swift" ||
    file.startsWith("packages/android/src/main/java/com/kozmos/tokens/")
  );
}

export function platformOf(file) {
  if (file.startsWith("packages/ios/")) return "ios";
  if (file.startsWith("packages/android/")) return "android";
  return null;
}

/**
 * Every line of `source` that names a token, in code: its number (from 1),
 * the token, and the line as written (trimmed), for the allowlist's `use`.
 */
export function inkUses(source, language) {
  const masked = maskSource(source, language).split("\n");
  const raw = source.split("\n");
  const uses = [];
  masked.forEach((code, i) => {
    for (const [token, pattern] of Object.entries(TOKENS)) {
      if (token === "material" && language !== "kotlin") continue;
      if (pattern.test(code))
        uses.push({ line: i + 1, token, code, text: raw[i].trim() });
    }
  });
  return uses;
}

/**
 * The verdict. `files` maps a repository path to its source; `allow` is the
 * allowlist's entries. Returns `{ failures, uses, allowed }`.
 */
export function evaluate(files, allow) {
  const failures = [];
  const uses = [];
  const matched = new Map(allow.map((entry) => [entry, 0]));

  for (const entry of allow) {
    for (const key of ["platform", "file", "use", "token", "why"]) {
      if (!entry[key])
        failures.push(
          `allowlist: an entry has no ${key}: ${JSON.stringify(entry)}`,
        );
    }
    if (entry.token && !TOKENS[entry.token])
      failures.push(`allowlist: ${entry.file}: unknown token ${entry.token}`);
    if (
      entry.file &&
      entry.platform &&
      platformOf(entry.file) !== entry.platform
    )
      failures.push(
        `allowlist: ${entry.file} is not a ${entry.platform} source`,
      );
  }

  for (const [file, source] of Object.entries(files)) {
    const platform = platformOf(file);
    if (!platform || isTokenSource(file)) continue;
    const language = platform === "ios" ? "swift" : "kotlin";
    for (const use of inkUses(source, language)) {
      if (use.token === "foreground0" && file === INK_FILES[platform]) continue;
      if (use.token === "material" && file === THEME_FILE) continue;
      uses.push({ file, platform, ...use });
      const entry = allow.find(
        (e) =>
          e.file === file && e.token === use.token && use.code.includes(e.use),
      );
      if (entry) {
        matched.set(entry, matched.get(entry) + 1);
        continue;
      }
      failures.push(
        `${file}:${use.line}: ${describe(use.token, platform)}: ${use.text}`,
      );
    }
  }

  for (const [entry, count] of matched) {
    const expected = entry.count ?? 1;
    if (!(entry.file in files))
      failures.push(`allowlist: ${entry.file} does not exist`);
    else if (count === 0)
      failures.push(
        `allowlist: ${entry.file}: "${entry.use}" (${entry.token}) matches no line: stale`,
      );
    else if (count !== expected)
      failures.push(
        `allowlist: ${entry.file}: "${entry.use}" (${entry.token}) matches ${count} lines, not ${expected}`,
      );
  }

  for (const [platform, file] of Object.entries(INK_FILES)) {
    const source = files[file];
    if (source === undefined) {
      failures.push(
        `${file}: missing: ${platform}'s default ink, KozmosInk, is defined here`,
      );
      continue;
    }
    const code = maskSource(source, platform === "ios" ? "swift" : "kotlin");
    if (!INK_DEFINITIONS[platform].test(code))
      failures.push(
        `${file}: KozmosInk's default is not foreground/0 (primitivesColorsForeground0)`,
      );
  }

  const theme = files[THEME_FILE];
  if (theme === undefined)
    failures.push(
      `${THEME_FILE}: missing: Compose's Material colour scheme is mapped here`,
    );
  else {
    const code = maskSource(theme, "kotlin");
    for (const role of BRIDGED_ROLES) {
      if (!new RegExp(`\\b${role}\\s*=\\s*KozmosInk\\.Default\\b`).test(code))
        failures.push(
          `${THEME_FILE}: Material's ${role} is not KozmosInk.Default`,
        );
    }
  }

  const allowed = [...matched.values()].reduce((a, b) => a + b, 0);
  return { failures, uses, allowed };
}

function describe(token, platform) {
  const ink = platform === "ios" ? "KozmosInk.default" : "KozmosInk.Default";
  if (token === "foreground100")
    return `foreground/100, not React's foreground/0: draw ${ink}, or allowlist it with why`;
  if (token === "foreground0")
    return `foreground/0 read directly: draw ${ink}, or allowlist a use that is not ink`;
  return `Material's onSurface or onBackground read as ink: draw ${ink}`;
}
