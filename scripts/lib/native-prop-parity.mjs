/**
 * What a native part takes, read from its source, for the prop-parity check
 * (scripts/check-native-prop-parity.mjs).
 *
 *   SwiftUI  the argument labels of every `public init` that `Kozmos<Part>`
 *            declares, in its body or in an extension of it, and the names of
 *            the public methods it declares there (`.titleAddon { }`), which
 *            is how a part takes a prop as a modifier.
 *   Compose  the parameters of every public `fun Kozmos<Part>(…)`, overloads
 *            and receivers (`fun RowScope.KozmosX`) included.
 *
 * A signature is read from the source with its comments and the insides of
 * its string literals blanked, so a brace, a comma or a parenthesis in either
 * is never read as code. Blanked, not removed: every offset still points at
 * the same character, so a line number reads back true. Swift and Kotlin
 * both nest block comments, and both interpolate code into a string
 * (`"\(a ? "x" : "y")"`, `"${if (a) "x" else "y"}"`), whose own quotes do not
 * end the string they sit in.
 *
 * Nothing here knows a part. scripts/native-prop-parity.json says what a
 * difference means; this only reads what each signature says.
 */

/**
 * The source with comments and string contents replaced by spaces. Newlines
 * stay, and every other character keeps its offset. A string keeps its
 * opening and closing quotes, so `= ""` still reads as a default.
 */
export function maskSource(source, language) {
  const out = source.split("");
  const blank = (from, to) => {
    for (let i = from; i < to; i += 1) if (out[i] !== "\n") out[i] = " ";
  };
  const n = source.length;

  // Skip a string starting at `i` (its opening delimiter); return the index
  // just past its closing delimiter. Its contents are blanked, and code
  // interpolated into it is scanned as code, then blanked too: a signature
  // never needs what a string says.
  function skipString(i) {
    let hashes = 0;
    if (language === "swift") {
      while (source[i + hashes] === "#") hashes += 1;
    }
    const at = i + hashes;
    const triple = source.startsWith('"""', at);
    const quote = triple ? '"""' : '"';
    const close = quote + "#".repeat(hashes);
    let j = at + quote.length;
    while (j < n) {
      if (source.startsWith(close, j)) {
        blank(at + quote.length, j);
        return j + close.length;
      }
      const c = source[j];
      if (language === "swift") {
        // `\(…)` interpolates; in a raw string only `\#(…)` does.
        const escape = "\\" + "#".repeat(hashes);
        if (source.startsWith(escape, j)) {
          const after = j + escape.length;
          if (source[after] === "(") {
            j = skipCode(after + 1, ")");
            continue;
          }
          j = after + 1;
          continue;
        }
      } else {
        if (!triple && c === "\\") {
          j += 2;
          continue;
        }
        if (c === "$" && source[j + 1] === "{") {
          j = skipCode(j + 2, "}");
          continue;
        }
      }
      if (!triple && c === "\n") {
        // An unterminated single-line string: stop at the line's end.
        blank(at + 1, j);
        return j;
      }
      j += 1;
    }
    blank(at + quote.length, n);
    return n;
  }

  // Skip a block comment starting at `i` (`/*`); comments nest.
  function skipBlockComment(i) {
    let depth = 0;
    let j = i;
    while (j < n) {
      if (source.startsWith("/*", j)) {
        depth += 1;
        j += 2;
      } else if (source.startsWith("*/", j)) {
        depth -= 1;
        j += 2;
        if (depth === 0) break;
      } else j += 1;
    }
    blank(i, j);
    return j;
  }

  // Scan code from `i` until the bracket `end` closes at depth 0 (or the end
  // of the source when `end` is null), skipping comments and strings.
  function skipCode(i, end) {
    let depth = 0;
    let j = i;
    while (j < n) {
      const c = source[j];
      if (source.startsWith("//", j)) {
        const stop = source.indexOf("\n", j);
        const to = stop === -1 ? n : stop;
        blank(j, to);
        j = to;
        continue;
      }
      if (source.startsWith("/*", j)) {
        j = skipBlockComment(j);
        continue;
      }
      if (
        c === '"' ||
        (language === "swift" &&
          c === "#" &&
          /^#+"/.test(source.slice(j, j + 8)))
      ) {
        j = skipString(j);
        continue;
      }
      if (language === "kotlin" && c === "'") {
        // A character literal: 'a', '\n', '\'', '"', '\u0041'.
        const m = source
          .slice(j, j + 8)
          .match(/^'(?:\\u[0-9a-fA-F]{4}|\\.|[^\\'])'/);
        if (m) {
          blank(j + 1, j + m[0].length - 1);
          j += m[0].length;
          continue;
        }
      }
      if (end !== null) {
        if (c === "(" || c === "{" || c === "[") depth += 1;
        else if (c === ")" || c === "}" || c === "]") {
          if (depth === 0 && c === end) {
            // Interpolated code is blanked with the string around it.
            blank(i, j);
            return j + 1;
          }
          depth -= 1;
        }
      }
      j += 1;
    }
    return n;
  }

  skipCode(0, null);
  return out.join("");
}

/** The 1-based line of an offset. */
export function lineOf(source, offset) {
  let line = 1;
  for (let i = 0; i < offset && i < source.length; i += 1)
    if (source[i] === "\n") line += 1;
  return line;
}

const PAIRS = { "(": ")", "[": "]", "{": "}", "<": ">" };

/**
 * The offset of the bracket that closes the one at `open`, in masked code.
 * Angle brackets count only when `open` is one: inside generics, `->` and
 * `>=` are not closers.
 */
export function closingBracket(code, open) {
  const first = code[open];
  const angles = first === "<";
  const stack = [PAIRS[first]];
  for (let i = open + 1; i < code.length; i += 1) {
    const c = code[i];
    if (c === "-" && code[i + 1] === ">") {
      i += 1;
      continue;
    }
    if (c === "(" || c === "[" || c === "{" || (angles && c === "<"))
      stack.push(PAIRS[c]);
    else if (c === ")" || c === "]" || c === "}" || (angles && c === ">")) {
      if (c !== stack.at(-1)) return -1;
      stack.pop();
      if (!stack.length) return i;
    }
  }
  return -1;
}

/**
 * A parameter list split at its own commas: not at those inside brackets,
 * generics or a function type. `<` opens a generic only after a name (so
 * `a < b` in a default is a comparison), and `->` closes nothing.
 */
export function splitParameters(text) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === "-" && text[i + 1] === ">") {
      i += 1;
      continue;
    }
    if (c === "(" || c === "[" || c === "{") depth += 1;
    else if (c === ")" || c === "]" || c === "}") depth -= 1;
    else if (
      c === "<" &&
      /[\w?]$/.test(text.slice(0, i)) &&
      /^\s*[\w@([*]/.test(text.slice(i + 1))
    )
      depth += 1;
    else if (c === ">" && depth > 0) depth -= 1;
    else if (c === "," && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts.map((p) => p.trim()).filter(Boolean);
}

/** The offset of the first `ch` at depth 0 in `text`, or -1. */
function topLevelIndex(text, ch) {
  let depth = 0;
  for (let i = 0; i < text.length; i += 1) {
    const c = text[i];
    if (c === "-" && text[i + 1] === ">") {
      i += 1;
      continue;
    }
    if ("([{".includes(c)) depth += 1;
    else if (")]}".includes(c)) depth -= 1;
    else if (c === "<" && /\w$/.test(text.slice(0, i))) depth += 1;
    else if (c === ">" && depth > 0) depth -= 1;
    else if (depth === 0 && c === ch) return i;
  }
  return -1;
}

/** Leading attributes and annotations: `@ViewBuilder`, `@StringRes`, `@FloatRange(from = 0.0)`. */
function stripAttributes(text) {
  let rest = text.trim();
  for (;;) {
    const m = rest.match(/^@[\w.]+/);
    if (!m) return rest;
    rest = rest.slice(m[0].length);
    if (/^\s*\(/.test(rest)) {
      const open = rest.indexOf("(");
      const close = closingBracket(rest, open);
      rest = close === -1 ? "" : rest.slice(close + 1);
    }
    rest = rest.trim();
  }
}

/**
 * One Swift parameter: `[attributes] [label] name: Type [= default]`. The
 * label is what a caller writes; `_` writes none, and the parameter's own
 * name says what it is.
 */
export function swiftParameter(text) {
  const colon = topLevelIndex(text, ":");
  if (colon === -1) return null;
  const head = stripAttributes(text.slice(0, colon))
    .split(/\s+/)
    .filter(Boolean);
  const rest = text.slice(colon + 1);
  const eq = topLevelIndex(rest, "=");
  const type = (eq === -1 ? rest : rest.slice(0, eq)).trim();
  const fallback = eq === -1 ? null : rest.slice(eq + 1).trim();
  if (!head.length) return null;
  const name = head.at(-1);
  const label = head.length > 1 ? head[0] : name;
  return {
    label,
    name,
    // What the parameter is called for matching: its label, or its own name
    // where the label is `_`.
    key: label === "_" ? name : label,
    type,
    default: fallback,
  };
}

/** One Kotlin parameter: `[annotations] [vararg|noinline|crossinline] name: Type [= default]`. */
export function kotlinParameter(text) {
  const colon = topLevelIndex(text, ":");
  if (colon === -1) return null;
  const head = stripAttributes(text.slice(0, colon))
    .split(/\s+/)
    .filter((w) => w && !/^(?:vararg|noinline|crossinline|val|var)$/.test(w));
  const rest = text.slice(colon + 1);
  const eq = topLevelIndex(rest, "=");
  if (!head.length) return null;
  return {
    name: head.at(-1),
    key: head.at(-1),
    type: (eq === -1 ? rest : rest.slice(0, eq)).trim(),
    default: eq === -1 ? null : rest.slice(eq + 1).trim(),
  };
}

/**
 * Every type declaration in masked Swift code: its kind, its name (an
 * extension's is the type it extends), whether it is public, and its body's
 * offsets.
 */
function swiftTypeBodies(code) {
  const bodies = [];
  const pattern =
    /((?:\b(?:public|open|private|fileprivate|internal|final|indirect)\s+)*)\b(struct|class|enum|actor|protocol|extension)\s+([A-Za-z_][\w.]*)/g;
  for (const m of code.matchAll(pattern)) {
    // `class func` and `class var` declare members, not types.
    if (m[2] === "class" && /^(?:func|var|let|subscript)$/.test(m[3])) continue;
    const brace = code.indexOf("{", m.index + m[0].length);
    if (brace === -1) continue;
    // A declaration's header holds no `;` or `=` before its brace (a
    // `where` clause's `==` is allowed).
    const header = code.slice(m.index + m[0].length, brace);
    if (/=|;/.test(header.replace(/==/g, ""))) continue;
    const close = closingBracket(code, brace);
    if (close === -1) continue;
    bodies.push({
      kind: m[2],
      name: m[3].split(".").at(-1),
      public: /\b(?:public|open)\b/.test(m[1]),
      header: m.index,
      start: brace,
      end: close,
    });
  }
  return bodies;
}

/** The innermost type body around an offset. */
function enclosingType(bodies, offset) {
  let best = null;
  for (const body of bodies)
    if (body.start < offset && offset < body.end)
      if (!best || body.start > best.start) best = body;
  return best;
}

/**
 * What every SwiftUI type in a source takes from its callers, by type name:
 * each `public init`'s parameters, the public methods it declares (a
 * modifier that returns the part), and the environment values it reads
 * (`@Environment(\\.isEnabled)` gives `isEnabled`). A declaration belongs to
 * its innermost enclosing type, so a nested type's init (`KozmosAlert.Item`)
 * is not the part's; an extension's belong to the type it extends.
 *
 * `helpers` is what the file's non-public types read: a part that draws
 * itself through a private view of its own file reads the environment there,
 * and the part's look follows it. A public type's reads stay its own, so
 * `KozmosRadioGroup` reading `isEnabled` says nothing of `KozmosRadioGroupItem`.
 */
export function swiftIndex(source) {
  const code = maskSource(source, "swift");
  const bodies = swiftTypeBodies(code);
  const types = new Map();
  const helpers = new Set();
  const functions = new Map();
  const entry = (name) => {
    if (!types.has(name))
      types.set(name, {
        declared: false,
        inits: [],
        methods: [],
        environment: new Set(),
        spans: [],
      });
    return types.get(name);
  };
  for (const body of bodies) {
    if (body.kind !== "extension" && body.public)
      entry(body.name).declared = true;
    // Every body of the type, its declaration's and its extensions', from
    // its header: what a `source` mechanism may search.
    entry(body.name).spans.push([body.header, body.end + 1]);
  }
  for (const m of code.matchAll(SWIFT_INIT)) {
    // The match starts at the `{`, `;` or line before the declaration; the
    // init's own place is its end.
    let at = m.index + m[0].length;
    const owner = enclosingType(bodies, at);
    if (!owner || !reachable(m[1], owner)) continue;
    if (code[at] === "<") {
      const close = closingBracket(code, at);
      if (close === -1) continue;
      at = close + 1;
      while (/\s/.test(code[at])) at += 1;
    }
    if (code[at] !== "(") continue;
    const close = closingBracket(code, at);
    if (close === -1) continue;
    entry(owner.name).inits.push({
      line: lineOf(source, m.index + m[0].length),
      parameters: splitParameters(code.slice(at + 1, close))
        .map(swiftParameter)
        .filter(Boolean),
    });
  }
  for (const m of code.matchAll(SWIFT_FUNC)) {
    if (/\b(?:static|class)\b/.test(m[1])) continue;
    const at = m.index + m[0].length;
    const owner = enclosingType(bodies, at);
    if (!owner || !reachable(m[1], owner)) continue;
    const signature = functionSignature(code, at);
    entry(owner.name).methods.push({
      name: m[2],
      line: lineOf(source, at),
      parameters: signature
        ? signature.parameters.map(swiftParameter).filter(Boolean)
        : [],
    });
    // A modifier on every view (`extension View { func kozmosTourStep(…) }`)
    // is a part's API of its own: its parameters are what a caller passes.
    if (owner.kind !== "extension" || owner.name !== "View") continue;
    if (!signature) continue;
    if (!functions.has(m[2])) functions.set(m[2], []);
    functions.get(m[2]).push({
      line: lineOf(source, at),
      parameters: signature.parameters.map(swiftParameter).filter(Boolean),
      span: [m.index + m[0].length - m[2].length, signature.end],
    });
  }
  for (const m of code.matchAll(ENVIRONMENT_READ)) {
    const owner = enclosingType(bodies, m.index);
    if (!owner) continue;
    // A public type's own read is its own; a private type nested in a
    // public one reads for it; a private type at the top of the file is a
    // helper, which any part of the file may draw through.
    const outer = outermostType(bodies, m.index);
    const reader =
      owner.public || owner.kind === "extension"
        ? owner
        : outer.public || outer.kind === "extension"
          ? outer
          : null;
    if (reader) entry(reader.name).environment.add(m[1]);
    else helpers.add(m[1]);
  }
  types.helpers = helpers;
  types.functions = functions;
  // `public typealias KozmosFormField<Content: View> = KozmosFieldWrapper<Content>`:
  // a second public name for a type, which a caller writes as the first.
  types.aliases = new Map();
  for (const m of code.matchAll(SWIFT_TYPEALIAS))
    types.aliases.set(m[1], m[2].split(".").at(-1));
  return types;
}

const SWIFT_TYPEALIAS =
  /(?:^|[{};])\s*public\s+typealias\s+([A-Za-z_]\w*)\s*(?:<[^=]*>)?\s*=\s*([A-Za-z_][\w.]*)/gm;

/**
 * A function's parameters and where its declaration ends, from just after
 * its name: past generic parameters, the parameter list, then a body in
 * braces if one follows the return type (else the signature's end).
 */
export function functionSignature(code, at) {
  while (/\s/.test(code[at])) at += 1;
  if (code[at] === "<") {
    const close = closingBracket(code, at);
    if (close === -1) return null;
    at = close + 1;
    while (/\s/.test(code[at])) at += 1;
  }
  if (code[at] !== "(") return null;
  const close = closingBracket(code, at);
  if (close === -1) return null;
  const parameters = splitParameters(code.slice(at + 1, close));
  return { parameters, end: bodyEnd(code, close) };
}

/**
 * Where a declaration whose parameter list closes at `close` ends: its body
 * is the next `{`, unless a declaration comes first (a requirement with no
 * body), and an expression body (`= composed { … }`) ends where its braces
 * close. With no body, the signature's end.
 */
function bodyEnd(code, close) {
  const brace = code.indexOf("{", close + 1);
  const between = brace === -1 ? "" : code.slice(close + 1, brace);
  if (
    brace !== -1 &&
    !/\b(?:func|fun|var|val|let|init|struct|class|enum|object)\b/.test(between)
  ) {
    const bodyClose = closingBracket(code, brace);
    if (bodyClose !== -1) return bodyClose + 1;
  }
  return close + 1;
}

// An init or a method, with the modifiers written before it. Anchored at
// the start of a declaration (a line, or after `{`, `}` or `;`), so a call
// such as `self.init(…)` or `.init(…)` is never read as one.
const SWIFT_INIT =
  /(?:^|[{};])\s*((?:@\w+(?:\([^)]*\))?\s+|(?:public|open|private|fileprivate|internal|convenience|required|nonisolated|override)\s+)*)init\s*[?!]?\s*(?=[<(])/gm;
const SWIFT_FUNC =
  /(?:^|[{};])\s*((?:@\w+(?:\([^)]*\))?\s+|(?:public|open|private|fileprivate|internal|static|class|final|mutating|nonisolated|override)\s+)*)func\s+([A-Za-z_]\w*)/gm;

/**
 * Whether a caller outside the module reaches a member: it says `public` or
 * `open`, or it says nothing and sits in a `public extension`, whose members
 * are public by default.
 */
function reachable(modifiers, owner) {
  if (/\b(?:public|open)\b/.test(modifiers)) return true;
  if (/\b(?:private|fileprivate|internal)\b/.test(modifiers)) return false;
  return owner.kind === "extension" && owner.public;
}

const ENVIRONMENT_READ =
  /@Environment\s*\(\s*\\(?:EnvironmentValues)?\.([A-Za-z_]\w*)/g;

/** The outermost type body around an offset. */
function outermostType(bodies, offset) {
  let best = null;
  for (const body of bodies)
    if (body.start < offset && offset < body.end)
      if (!best || body.start < best.start) best = body;
  return best;
}

/** What one SwiftUI type takes: `swiftIndex` for a single name. */
export function swiftSignatures(source, type) {
  return (
    swiftIndex(source).get(type) ?? {
      declared: false,
      inits: [],
      methods: [],
      environment: new Set(),
    }
  );
}

/**
 * Every public Compose function in a source, by name: its receiver, if it
 * has one, and its parameters. A function marked `private`, `internal` or
 * `protected` is not a part's API.
 */
export function kotlinIndex(source) {
  const code = maskSource(source, "kotlin");
  const functions = new Map();
  const pattern =
    /(^|[\s;}])((?:(?:public|private|internal|protected|inline|override|actual|expect|suspend|open)\s+)*)fun\s+/g;
  for (const m of code.matchAll(pattern)) {
    if (/\b(?:private|internal|protected)\b/.test(m[2])) continue;
    let at = m.index + m[0].length;
    if (code[at] === "<") {
      const close = closingBracket(code, at);
      if (close === -1) continue;
      at = close + 1;
      while (/\s/.test(code[at])) at += 1;
    }
    const head = code
      .slice(at)
      .match(/^((?:[\w.]+(?:<[^(]*?>)?\??)\.)?([A-Za-z_]\w*)\s*\(/);
    if (!head) continue;
    const open = at + head[0].length - 1;
    const close = closingBracket(code, open);
    if (close === -1) continue;
    if (!functions.has(head[2])) functions.set(head[2], []);
    functions.get(head[2]).push({
      line: lineOf(source, at),
      receiver: head[1] ? head[1].slice(0, -1) : null,
      parameters: splitParameters(code.slice(open + 1, close))
        .map(kotlinParameter)
        .filter(Boolean),
      span: [m.index + m[1].length, bodyEnd(code, close)],
    });
  }
  // A public class's primary constructor is an API too: Compose's menu takes
  // its rows as `KozmosMenuItem(label = …, disabled = …)`, a data class.
  for (const m of code.matchAll(KOTLIN_CLASS)) {
    if (/\b(?:private|internal|protected)\b/.test(m[2])) continue;
    const name = m[3];
    let at = m.index + m[0].length;
    if (code[at] === "<") {
      const close = closingBracket(code, at);
      if (close === -1) continue;
      at = close + 1;
    }
    const constructor = code
      .slice(at)
      .match(
        /^\s*(?:(?:public|internal|private)\s+)?(?:@\w+\s+)*(?:constructor\s*)?\(/,
      );
    if (!constructor) continue;
    if (/\b(?:private|internal)\b/.test(constructor[0])) continue;
    const open = at + constructor[0].length - 1;
    const close = closingBracket(code, open);
    if (close === -1) continue;
    if (!functions.has(name)) functions.set(name, []);
    functions.get(name).push({
      line: lineOf(source, m.index + m[1].length),
      receiver: null,
      constructor: true,
      parameters: splitParameters(code.slice(open + 1, close))
        .map(kotlinParameter)
        .filter(Boolean),
      span: [m.index + m[1].length, bodyEnd(code, close)],
    });
  }
  return functions;
}

const KOTLIN_CLASS =
  /(^|[\s;}])((?:(?:public|private|internal|protected|data|open|sealed|abstract|inline|value|annotation|enum)\s+)*)class\s+([A-Za-z_]\w*)/g;

/** Every public Compose function called `name`: `kotlinIndex` for a single name. */
export function kotlinFunctions(source, name) {
  return kotlinIndex(source).get(name) ?? [];
}

/** The environment keys a SwiftUI source reads: `@Environment(\\.isEnabled)` gives `isEnabled`. */
export function swiftEnvironmentReads(source) {
  const code = maskSource(source, "swift");
  return [...new Set([...code.matchAll(ENVIRONMENT_READ)].map((m) => m[1]))];
}
