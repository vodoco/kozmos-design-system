/**
 * Every SwiftUI `Button` Kozmos draws has a style of Kozmos's choosing.
 *
 * A `Button` with no style takes SwiftUI's `.automatic`, which is borderless
 * on iOS and a bordered push button on macOS and on Mac-idiom Catalyst, both
 * of which the package declares: a grey bezel with its own padding, drawn
 * round the part and making it bigger. Until 2026-12-15 every ghost,
 * outline, link and glass `KozmosButton` and `KozmosIconButton` drew that
 * bezel on a Mac, and so did the unstyled buttons of twelve parts: TourStep's
 * close sat in a grey box in the card's corner, and a Mac test had been
 * written round it.
 *
 * So, in packages/ios/Sources, each `Button(` and `Button {`:
 *
 * - sets a style in its own modifier chain (`.buttonStyle`, or one of
 *   Kozmos's modifiers that always sets one, below), and not one of
 *   SwiftUI's that a Mac draws as AppKit's: `.automatic`, `.bordered` and
 *   `.borderedProminent` draw a bezel, and `.borderless` draws a label's own
 *   words grey and cannot be drawn by `ImageRenderer` (use
 *   `kozmosBorderlessButtonStyle`, which is `.borderless` on iOS); or
 * - is inside a view whose chain sets one, as a style set on a container
 *   reaches every button in it; or
 * - is an item of a system menu, dialog or alert (`Menu`, `.contextMenu`,
 *   `.confirmationDialog`, `.alert`), which draws its items itself and takes
 *   no button style, or an accessibility action or representation
 *   (`.accessibilityActions`, `.accessibilityRepresentation`), which is read
 *   and never drawn; or
 * - is listed below, with the reason.
 *
 * Code Connect files (`*.figma.swift`) are left out: they are the product's
 * code shown in Figma's Dev Mode, never drawn by Kozmos.
 *
 * Usage: node scripts/check-ios-button-styles.mjs [<root>]
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { stripSwift } from "./check-ios-shape-direction.mjs";

/** Kozmos's modifiers that set a button style on every path through them. */
export const STYLE_MODIFIERS = new Set([
  "buttonStyle",
  "kozmosFillButtonStyle",
  "kozmosBorderlessButtonStyle",
]);

/** `ViewModifier`s, used through `.modifier(...)`, that set one on every path. */
export const STYLE_VIEW_MODIFIERS = new Set(["KozmosMapControlButtonStyle"]);

/** SwiftUI's styles that a Mac draws as AppKit's buttons. */
const APPKIT_ON_A_MAC =
  /^\s*(\.automatic|\.bordered|\.borderedProminent|\.borderless|DefaultButtonStyle\s*\(|BorderedButtonStyle\s*\(|BorderedProminentButtonStyle\s*\(|BorderlessButtonStyle\s*\()/;

/** Calls whose content the system draws, or reads and never draws. */
const SYSTEM_DRAWN = new Set([
  "Menu",
  "contextMenu",
  "confirmationDialog",
  "alert",
  "accessibilityActions",
  "accessibilityRepresentation",
]);

/** Buttons the rule does not fit, by file and the type they are in: the reason. */
export const LISTED = {
  "Components/Menu/Menu.swift:KozmosMenuRows":
    "the rows of KozmosMenu and kozmosContextMenu, drawn only inside SwiftUI's Menu and .contextMenu, which draw their items",
  "Components/SplitButton/SplitButton.swift:KozmosSplitButtonMenuRows":
    "the split button's menu rows, drawn only inside its SwiftUI Menu, which draws its items",
  "Components/Select/Select.swift:KozmosSelectItem":
    "KozmosSelect's items, drawn inside its SwiftUI Menu, which draws its items",
};

const OPENERS = { "(": ")", "[": "]", "{": "}" };

/** The offset of the bracket that closes the one at `open`. */
function closeOf(code, open) {
  const stack = [];
  for (let i = open; i < code.length; i++) {
    const c = code[i];
    if (OPENERS[c]) stack.push(OPENERS[c]);
    else if (c === ")" || c === "]" || c === "}") {
      stack.pop();
      if (stack.length === 0) return i;
    }
  }
  return code.length;
}

/** Past spaces, line breaks and `#if`/`#else`/`#endif` lines, as a chain may hold them. */
function skipSpace(code, i) {
  for (;;) {
    while (i < code.length && /\s/.test(code[i])) i++;
    const directive = /^#(if|elseif|else|endif)\b[^\n]*/.exec(
      code.slice(i, i + 400),
    );
    if (!directive) return i;
    i += directive[0].length;
  }
}

/** Past a call's arguments and its trailing closures, labelled or not. */
function pastCall(code, i) {
  let j = skipSpace(code, i);
  if (code[j] === "(") i = closeOf(code, j) + 1;
  let closures = 0;
  for (;;) {
    j = skipSpace(code, i);
    if (code[j] === "{") {
      i = closeOf(code, j) + 1;
      closures++;
      continue;
    }
    const labelled =
      closures > 0 && /^[A-Za-z_]\w*\s*:\s*\{/.exec(code.slice(j, j + 200));
    if (labelled) {
      i = closeOf(code, j + labelled[0].length - 1) + 1;
      continue;
    }
    return i;
  }
}

/** The modifiers chained on the expression that ends at `i`: name and argument text. */
export function chainAfter(code, i) {
  const found = [];
  for (;;) {
    const j = skipSpace(code, i);
    const member = /^\.([A-Za-z_]\w*)/.exec(code.slice(j, j + 200));
    if (!member) return found;
    const afterName = j + member[0].length;
    const open = skipSpace(code, afterName);
    const argument =
      code[open] === "(" ? code.slice(open + 1, closeOf(code, open)) : "";
    found.push({ name: member[1], argument });
    i = pastCall(code, afterName);
  }
}

const lineOf = (code, offset) => code.slice(0, offset).split("\n").length;

/** Whether a chain sets a style, and whether that style draws a bezel. */
function styleIn(chain) {
  for (const { name, argument } of chain) {
    if (STYLE_MODIFIERS.has(name))
      return {
        styled: true,
        bezel: name === "buttonStyle" && APPKIT_ON_A_MAC.test(argument),
      };
    if (name === "modifier") {
      const type = /^\s*([A-Za-z_]\w*)/.exec(argument)?.[1];
      if (type && STYLE_VIEW_MODIFIERS.has(type))
        return { styled: true, bezel: false };
    }
  }
  return { styled: false, bezel: false };
}

/** Every bracketed range in the code: where it opens and closes, and the name of the call it belongs to. */
function containers(code) {
  const ranges = [];
  const stack = [];
  for (let i = 0; i < code.length; i++) {
    const c = code[i];
    if (OPENERS[c]) stack.push(i);
    else if (c === ")" || c === "]" || c === "}") {
      const open = stack.pop();
      if (open !== undefined) ranges.push({ open, close: i, kind: code[open] });
    }
  }
  return ranges;
}

/** The name of the call whose argument list or trailing closure opens at `open`. */
function calleeOf(code, open) {
  let i = open - 1;
  while (i >= 0 && /\s/.test(code[i])) i--;
  if (code[open] === "{" && code[i] === ")") {
    // `Menu(...) {`: the name before the argument list.
    let depth = 0;
    for (; i >= 0; i--) {
      if (code[i] === ")") depth++;
      else if (code[i] === "(" && --depth === 0) break;
    }
    i--;
    while (i >= 0 && /\s/.test(code[i])) i--;
  }
  const name = /([A-Za-z_]\w*)$/.exec(code.slice(Math.max(0, i - 80), i + 1));
  return name?.[1] ?? "";
}

/** Type bodies, to name where a button is. */
function types(code) {
  const found = [];
  for (const match of code.matchAll(
    /\b(struct|class|enum|extension)\s+([A-Za-z_][\w.]*)[^{}]*?\{/g,
  )) {
    const open = match.index + match[0].length - 1;
    found.push({ name: match[2], start: open, end: closeOf(code, open) });
  }
  return found;
}

/** What one Swift file's buttons are drawn with. */
export function scan(source, file) {
  const code = stripSwift(source);
  const ranges = containers(code);
  const declared = types(code);
  const buttons = [];
  for (const match of code.matchAll(/(?<![\w.])(?:SwiftUI\.)?Button\s*[({]/g)) {
    const at = match.index;
    const bracket = at + match[0].length - 1;
    const owner =
      declared
        .filter((t) => t.start < at && at < t.end)
        .sort((a, b) => b.start - a.start)[0]?.name ?? "(file scope)";
    const own = styleIn(chainAfter(code, pastCall(code, bracket)));
    const button = { key: `${file}:${owner}`, line: lineOf(code, at), owner };
    if (own.styled) {
      buttons.push({ ...button, how: own.bezel ? "bezel" : "own" });
      continue;
    }
    const around = ranges
      .filter((r) => r.open < at && at < r.close)
      .sort((a, b) => b.open - a.open);
    const system = around.find((r) => SYSTEM_DRAWN.has(calleeOf(code, r.open)));
    const container = around.find(
      (r) => styleIn(chainAfter(code, pastCall(code, r.close + 1))).styled,
    );
    if (system && (!container || system.open > container.open)) {
      buttons.push({
        ...button,
        how: "system",
        by: calleeOf(code, system.open),
      });
    } else if (container) {
      const inherited = styleIn(
        chainAfter(code, pastCall(code, container.close + 1)),
      );
      buttons.push({
        ...button,
        how: inherited.bezel ? "bezel" : "container",
        by: lineOf(code, container.close),
      });
    } else {
      buttons.push({ ...button, how: "none" });
    }
  }
  return buttons;
}

function swiftFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return swiftFiles(full);
    return entry.name.endsWith(".swift") && !entry.name.endsWith(".figma.swift")
      ? [full]
      : [];
  });
}

export function check(root) {
  const sources = path.join(root, "packages/ios/Sources");
  const problems = [];
  const passes = [];
  const listedSeen = new Set();
  for (const full of swiftFiles(sources)) {
    const file = path.relative(sources, full);
    for (const b of scan(fs.readFileSync(full, "utf8"), file)) {
      const where = `${b.key} (line ${b.line})`;
      if (b.how === "own") passes.push(`${where} sets its style`);
      else if (b.how === "container")
        passes.push(`${where} takes the style set at line ${b.by}`);
      else if (b.how === "system")
        passes.push(
          `${where} is an item of ${b.by}, which the system draws or reads`,
        );
      else if (b.how === "bezel")
        problems.push(
          `${where} is styled with one a Mac draws as AppKit's button: give it a Kozmos style (kozmosBorderlessButtonStyle, which is .borderless on iOS) or .plain`,
        );
      else if (LISTED[b.key]) {
        listedSeen.add(b.key);
        passes.push(`${where} is listed: ${LISTED[b.key]}`);
      } else {
        problems.push(
          `${where} is a Button with no style, so a Mac draws it as a bordered push button: give it one (kozmosBorderlessButtonStyle draws what iOS's automatic style does), or one on a view round it`,
        );
      }
    }
  }
  for (const key of Object.keys(LISTED)) {
    if (!listedSeen.has(key))
      problems.push(
        `${key} is listed but has no unstyled button there: take it off the list`,
      );
  }
  return { problems, passes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { problems, passes } = check(
    path.resolve(process.argv[2] ?? process.cwd()),
  );
  for (const line of passes) console.log(`  ok    ${line}`);
  for (const line of problems) console.log(`  FAIL  ${line}`);
  if (problems.length) {
    console.error(
      `\n${problems.length} SwiftUI button(s) take the system's style, which draws a bezel on a Mac. See the header of scripts/check-ios-button-styles.mjs.`,
    );
    process.exit(1);
  }
  console.log(
    `\nEvery SwiftUI button Kozmos draws has a style of its own choosing (${passes.length}).`,
  );
}
