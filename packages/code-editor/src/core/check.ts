import { readToken, skipSpaces, type Token } from "./tokens";

/** What can be wrong with a text that should be JSON. */
export type JsonErrorKind =
  | "missing-comma"
  | "extra-comma"
  | "missing-colon"
  | "missing-value"
  | "open-string"
  | "open-bracket"
  | "after-end"
  | "not-json";

/** The first thing wrong, where it is to be put right: both counts start at 1. */
export interface JsonError {
  line: number;
  column: number;
  kind: JsonErrorKind;
}

/** The line and the column of a place in the text. */
function placeOf(text: string, at: number) {
  let line = 1;
  let start = 0;
  const breaks = /\r\n?|\n/g;
  for (let found = breaks.exec(text); found; found = breaks.exec(text)) {
    if (breaks.lastIndex > at) break;
    line += 1;
    start = breaks.lastIndex;
  }
  return { line, column: at - start + 1 };
}

/** What may stand at a place in the text. */
type Wanted = "value" | "first" | "key" | "colon" | "after";

function firstWrong(
  text: string,
): { at: number; kind: JsonErrorKind } | undefined {
  /** The brackets still open, and where. */
  const open: Token[] = [];
  const inObject = () => text[open[open.length - 1]?.start] === "{";
  let wanted: Wanted = "value";
  let last: Token | undefined;
  for (let at = skipSpaces(text, 0); at < text.length; ) {
    const token = readToken(text, at);
    const { kind, start } = token;
    const sign = kind === "punctuation" ? text[start] : "";
    const closes = sign === "}" || sign === "]";
    /** Where the missing thing goes: right after what came before it. */
    const before = last ? last.end : start;

    if (wanted === "after" && !open.length)
      return { at: start, kind: "after-end" };
    if (wanted === "colon") {
      if (sign !== ":") return { at: before, kind: "missing-colon" };
      wanted = "value";
    } else if (wanted === "after") {
      if (sign === ",") wanted = inObject() ? "key" : "value";
      else if (!closes)
        return sign === ":"
          ? { at: start, kind: "not-json" }
          : { at: before, kind: "missing-comma" };
    } else if (closes) {
      // A bracket may close at once; after a comma or a colon it may not.
      const from = last && text[last.start];
      if (from === ":") return { at: before, kind: "missing-value" };
      if (from === ",") return { at: last!.start, kind: "extra-comma" };
      if (!open.length) return { at: start, kind: "not-json" };
    } else if (sign === ",")
      return last && text[last.start] === ":"
        ? { at: before, kind: "missing-value" }
        : { at: start, kind: "extra-comma" };
    else if (kind === "invalid" || sign === ":")
      return { at: start, kind: "not-json" };
    else if (token.open) return { at: start, kind: "open-string" };
    else if (wanted === "key" || (wanted === "first" && inObject())) {
      if (kind !== "string") return { at: start, kind: "not-json" };
      wanted = "colon";
    } else if (!sign) wanted = "after";

    if (sign === "{" || sign === "[") {
      open.push(token);
      wanted = "first";
    } else if (closes) {
      const bracket = open.pop()!;
      if (text[bracket.start] !== (sign === "}" ? "{" : "["))
        return { at: bracket.start, kind: "open-bracket" };
      wanted = "after";
    }
    last = token;
    at = skipSpaces(text, token.end);
  }
  if (!last) return undefined;
  if (wanted === "colon") return { at: last.end, kind: "missing-colon" };
  if (text[last.start] === ":") return { at: last.end, kind: "missing-value" };
  if (open.length)
    return { at: open[open.length - 1].start, kind: "open-bracket" };
  return undefined;
}

/**
 * The first error in a text, or null: what `JSON.parse` takes is right here
 * too, and so is a text with nothing in it, which is not yet wrong.
 */
export function checkJson(text: string): JsonError | null {
  const wrong = firstWrong(text);
  return wrong ? { ...placeOf(text, wrong.at), kind: wrong.kind } : null;
}
