/**
 * Every text of Kozmos's own on iPhone is on one of KozmosTextStep's steps.
 *
 * A text has the size, the line and the weight it has on the web (decision
 * 300), and `kozmosFont(_:weight:)` gives it all three, growing with the
 * reader's text size. Apple's text styles are other sizes, 15 and 17 where the
 * web has 14 and 16; a size written in a part never grows; and SwiftUI sets no
 * line tighter than the font's own, ignoring a negative `lineSpacing` without
 * a word (decision 203, #575: a wrapped display headline's lines fall 57.3pt
 * apart at 48pt bold, where the web's are 54). So in packages/ios/Sources,
 * outside KozmosTypography.swift:
 *
 * - no part sets an Apple text style (`.font(.subheadline)`,
 *   `KozmosTypography.body`, `UIFont.preferredFont`), a size of its own
 *   (`.system(size:)`, `systemFont(ofSize:)`) or a font by name, apart from
 *   the marks and the art `EXCEPTIONS` names, each with its reason;
 * - no part passes `.lineSpacing` anything but a number that is not negative;
 *
 * and every step KozmosTextStep declares is in its `all`, which
 * `KozmosTextStepTests` and `KozmosLineSpacingTests` draw and measure.
 *
 * Usage: node scripts/check-ios-line-spacing.mjs [<root>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripSwift } from "./check-ios-shape-direction.mjs";

const SOURCES = "packages/ios/Sources";
const TYPOGRAPHY = "packages/ios/Sources/KozmosTypography.swift";
const TESTS = [
  "packages/ios/Tests/KozmosTests/KozmosTextStepTests.swift",
  "packages/ios/Tests/KozmosTests/KozmosLineSpacingTests.swift",
];

/**
 * A size or a text style that is no text's, or that must not grow: `code` is
 * what the file says, `times` how often. One no longer there is refused, so
 * the list cannot outlive its reasons.
 */
export const EXCEPTIONS = [
  {
    file: "Components/FloatingActionButton/FloatingActionButton.swift",
    code: "symbolFont: KozmosTypography.title2",
    times: 1,
    why: "a caller's SF Symbol, sized as a font is",
  },
  {
    file: "Components/IconButton/IconButton.swift",
    code: "symbolFont: .system(size: iconSize, weight: .medium)",
    times: 1,
    why: "a caller's SF Symbol, sized as a font is",
  },
  {
    file: "Components/Input/Input.swift",
    code: ".font(.system(size: 16, weight: .medium))",
    times: 1,
    why: "a caller's SF Symbol, sized as a font is",
  },
  {
    file: "Components/MetaStrip/MetaStrip.swift",
    code: ".font(.system(size: 16))",
    times: 1,
    why: "a caller's SF Symbol, sized as a font is",
  },
  {
    file: "Components/POIDetailPanel/POIDetailContent.swift",
    code: ".font(.system(size: size.pointSize))",
    times: 1,
    why: "a caller's SF Symbol, sized as a font is",
  },
  {
    file: "Components/LocationPin/LocationPin.swift",
    code: ".font(.system(size: Metrics.numberSize, weight: .semibold))",
    times: 2,
    why: "the number in the pin's own art, which does not grow",
  },
  {
    file: "Components/LocationPin/LocationPin.swift",
    code: ".font(.system(size: Metrics.numberSize))",
    times: 1,
    why: "a caller's SF Symbol, sized as a font is",
  },
];

const STYLES =
  "largeTitle|title|title2|title3|headline|subheadline|body|callout|footnote|caption|caption2";

/** What a part may not write, and what to write instead. */
const OWN_TEXT = [
  {
    pattern: new RegExp(
      `(?<!KozmosTypography)\\.font\\(\\s*\\.(?:${STYLES})\\b`,
      "g",
    ),
    why: "an Apple text style, which is another size than the web's",
  },
  {
    pattern: new RegExp(
      `\\bKozmosTypography\\s*\\.(?:${STYLES}|font|mono|display)\\b`,
      "g",
    ),
    why: "a font without its line, for an app beside Kozmos's parts",
  },
  {
    pattern: /\.system\(\s*(?:size\s*:|\.)/g,
    why: "a size or a text style of the part's own",
  },
  {
    pattern:
      /\b(?:[mM]onospaced(?:Digit)?S|[bB]oldS|[iI]talicS|s)ystemFont\(\s*ofSize\s*:/g,
    why: "a size of the part's own",
    // A UIKit field takes its size from a step at the reader's text size.
    unless: /^\s*(?:KozmosTextStep\.\w+|\w*[sS]tep)\.size\(at:/,
  },
  {
    pattern: /\bpreferredFont\(\s*forTextStyle\s*:/g,
    why: "an Apple text style, which is another size than the web's",
  },
  {
    pattern: /(?:\bFont|\.font\(\s*)\.custom\(/g,
    why: "a font by name, which KozmosTypography alone decides",
  },
];

const lineOf = (code, offset) => code.slice(0, offset).split("\n").length;

/** The argument of each `.lineSpacing(` call, with its line. */
export function lineSpacingCalls(source) {
  const code = stripSwift(source);
  const calls = [];
  for (const match of code.matchAll(/\.lineSpacing\s*\(/g)) {
    const open = match.index + match[0].length;
    let depth = 1;
    let i = open;
    while (i < code.length && depth > 0) {
      if (code[i] === "(") depth++;
      else if (code[i] === ")") depth--;
      i++;
    }
    calls.push({
      argument: code.slice(open, i - 1).trim(),
      line: lineOf(code, match.index),
    });
  }
  return calls;
}

/** Why a part's `.lineSpacing` argument is refused, or null when it is fine. */
export function refusal(argument) {
  const number = /^[-+]?\s*\d+(\.\d+)?$/.test(argument)
    ? Number(argument.replace(/\s+/g, ""))
    : null;
  if (number === null)
    return `\`${argument}\`: a text takes its line from its step, \`kozmosFont\``;
  return number < 0
    ? `a negative line spacing (${argument}): SwiftUI draws none past the font's own leading`
    : null;
}

/** The sizes, styles and fonts a part sets itself: what, where and why not. */
export function ownText(source, exceptions = []) {
  let code = stripSwift(source);
  // An exception's code is taken out, letter for letter, so every other line
  // of the file is still read, and the lines stay where they are.
  const unused = [];
  for (const { code: allowed, times } of exceptions) {
    const parts = code.split(allowed);
    if (parts.length - 1 !== times)
      unused.push({ code: allowed, times, found: parts.length - 1 });
    code = parts.join(" ".repeat(allowed.length));
  }
  const found = [];
  const seen = new Set();
  for (const { pattern, why, unless } of OWN_TEXT) {
    for (const match of code.matchAll(pattern)) {
      if (unless?.test(code.slice(match.index + match[0].length))) continue;
      const line = lineOf(code, match.index);
      const text = code.split("\n")[line - 1].trim();
      if (seen.has(`${line} ${text}`)) continue;
      seen.add(`${line} ${text}`);
      found.push({ line, text, why });
    }
  }
  return { found: found.sort((a, b) => a.line - b.line), unused };
}

/** The steps a KozmosTypography source declares, and those in its `all`. */
export function steps(source) {
  const code = stripSwift(source);
  const declared = [
    ...code.matchAll(/\bstatic\s+let\s+(\w+)\s*=\s*KozmosTextStep\(/g),
  ].map((match) => match[1]);
  const list =
    code.match(
      /\bstatic\s+let\s+all\s*:\s*\[KozmosTextStep\]\s*=\s*\[([^\]]*)\]/,
    )?.[1] ?? "";
  return {
    declared,
    listed: [...list.matchAll(/\.(\w+)/g)].map((match) => match[1]),
  };
}

function swiftFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return swiftFiles(full);
    // A Code Connect file is a sample for Figma, which no part draws.
    return entry.name.endsWith(".swift") && !entry.name.endsWith(".figma.swift")
      ? [full]
      : [];
  });
}

export function check(root, exceptions = EXCEPTIONS) {
  const problems = [];
  let files = 0;
  let texts = 0;
  const left = new Set(exceptions);
  for (const file of swiftFiles(path.join(root, SOURCES))) {
    const rel = path.relative(root, file);
    if (rel === TYPOGRAPHY) continue;
    files++;
    const source = fs.readFileSync(file, "utf8");
    texts += [...stripSwift(source).matchAll(/\.kozmosFont\(/g)].length;
    for (const call of lineSpacingCalls(source)) {
      const why = refusal(call.argument);
      if (why) problems.push(`${rel}:${call.line}: ${why}`);
    }
    const own = exceptions.filter((e) => `${SOURCES}/${e.file}` === rel);
    for (const exception of own) left.delete(exception);
    const { found, unused } = ownText(source, own);
    for (const { line, text, why } of found)
      problems.push(
        `${rel}:${line}: \`${text}\` is ${why}; use .kozmosFont(<step>, weight:)`,
      );
    for (const { code, times, found: count } of unused)
      problems.push(
        `${rel}: \`${code}\` is there ${count} times, not the ${times} EXCEPTIONS allows`,
      );
  }
  for (const { file } of left)
    problems.push(
      `EXCEPTIONS names ${SOURCES}/${file}, which is no longer there`,
    );
  const { declared, listed } = steps(
    fs.readFileSync(path.join(root, TYPOGRAPHY), "utf8"),
  );
  if (!declared.length)
    problems.push(`${TYPOGRAPHY}: KozmosTextStep declares no steps`);
  for (const name of declared)
    if (!listed.includes(name))
      problems.push(
        `${TYPOGRAPHY}: KozmosTextStep.${name} is not in \`all\`, so no test draws it`,
      );
  for (const test of TESTS)
    if (
      !/for step in KozmosTextStep\.all\b/.test(
        fs.readFileSync(path.join(root, test), "utf8"),
      )
    )
      problems.push(`${test}: does not draw every step in KozmosTextStep.all`);
  return { problems, files, texts, declared };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { problems, files, texts, declared } = check(
    path.resolve(process.argv[2] ?? process.cwd()),
  );
  if (problems.length) {
    console.error(
      `${problems.length} text(s) off KozmosTextStep's steps:\n${problems.map((p) => `  ${p}`).join("\n")}`,
    );
    process.exit(1);
  }
  console.log(
    `${texts} texts in ${files} Swift files take their size, line and weight from KozmosTextStep, whose ${declared.length} steps are each drawn by ${TESTS.map((t) => path.basename(t, ".swift")).join(" and ")}. ${EXCEPTIONS.length} exceptions, none of them a text that grows.`,
  );
}
