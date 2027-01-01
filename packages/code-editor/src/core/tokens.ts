/** What a piece of JSON is. `invalid` is what JSON has no name for. */
export type TokenKind =
  | "key"
  | "string"
  | "number"
  | "literal"
  | "punctuation"
  | "invalid";

/** A piece of the text, from `start` up to `end`. */
export interface Token {
  kind: TokenKind;
  start: number;
  end: number;
  /** A string with no quote at its end: its line ended first. */
  open?: boolean;
}

const QUOTE = 34;
const BACKSLASH = 92;
const COLON = 58;
const NUMBER = /^-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?$/;
const ESCAPED = new Set('"\\/bfnrt');
const HEX = /^[\da-fA-F]{4}$/;

/** JSON's own four spaces: a no-break space or a byte order mark is none. */
const isSpace = (code: number) =>
  code === 32 || code === 10 || code === 13 || code === 9;
/** `{` `}` `[` `]` `:` `,` */
const isPunctuation = (code: number) =>
  code === 123 ||
  code === 125 ||
  code === 91 ||
  code === 93 ||
  code === COLON ||
  code === 44;

/** The next place at or after `at` that is no space. */
export function skipSpaces(text: string, at: number) {
  while (at < text.length && isSpace(text.charCodeAt(at))) at += 1;
  return at;
}

function readString(text: string, start: number): Token {
  let wrong = false;
  let at = start + 1;
  for (; at < text.length; at += 1) {
    const code = text.charCodeAt(at);
    if (code === QUOTE)
      return { kind: wrong ? "invalid" : "string", start, end: at + 1 };
    if (code === 10 || code === 13) break;
    if (code < 32) wrong = true;
    else if (code === BACKSLASH) {
      const next = text[at + 1];
      if (next === "u") {
        if (HEX.test(text.slice(at + 2, at + 6))) at += 5;
        else wrong = true;
      } else if (ESCAPED.has(next)) at += 1;
      else wrong = true;
    }
  }
  return { kind: "string", start, end: at, open: true };
}

/** The piece at `start`, which is no space. A key is a string like another here. */
export function readToken(text: string, start: number): Token {
  const first = text.charCodeAt(start);
  if (first === QUOTE) return readString(text, start);
  if (isPunctuation(first))
    return { kind: "punctuation", start, end: start + 1 };
  let end = start + 1;
  for (; end < text.length; end += 1) {
    const code = text.charCodeAt(end);
    if (isSpace(code) || isPunctuation(code) || code === QUOTE) break;
  }
  const word = text.slice(start, end);
  return {
    kind: NUMBER.test(word)
      ? "number"
      : word === "true" || word === "false" || word === "null"
        ? "literal"
        : "invalid",
    start,
    end,
  };
}

/**
 * The pieces of a text, or of the lines from `from` up to `to`: nothing in
 * JSON runs on from one line to the next, so any line can be read by itself.
 */
export function tokenise(text: string, from = 0, to = text.length): Token[] {
  const tokens: Token[] = [];
  for (let at = skipSpaces(text, from); at < to; ) {
    const token = readToken(text, at);
    at = skipSpaces(text, token.end);
    if (token.kind === "string" && !token.open && text.charCodeAt(at) === COLON)
      token.kind = "key";
    tokens.push(token);
  }
  return tokens;
}
