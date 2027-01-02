import { describe, expect, it } from "vitest";
import {
  BLOCK,
  checkJson,
  formatJson,
  lineStarts,
  numberBlocks,
  plain,
  textBlocks,
  tokenise,
} from "../src/core";
import { longText, MISTAKES, TIGHT, WRONG, ZONE } from "../fixtures/samples";

const deep = (times: number) => "[".repeat(times) + "]".repeat(times);

/** Texts JSON has, and the ones that only look like it. */
const RIGHT = [
  ZONE,
  TIGHT,
  longText(300),
  "0",
  "-0",
  "-0.0e-0",
  "1E+2",
  "6.02e23",
  "123456789012345678901234567890",
  "true",
  "null",
  '""',
  '"\\"\\\\\\/\\b\\f\\n\\r\\t"',
  '"\\u00e9\\uD83D\\ude00 é 😀"',
  '"\u007f\u2028"',
  '{"a":1,"a":2}',
  '{"":{"":[]}}',
  "[[],{},[{}]]",
  ' \t\n\r {"a" : [ 1 , 2 ] } \r\n',
  deep(500),
];
const NOT = [
  "01",
  "+1",
  ".5",
  "1.",
  "1e",
  "- 1",
  "0x10",
  "NaN",
  "Infinity",
  "True",
  "undefined",
  "'a'",
  '"\\x41"',
  '"\\u12g4"',
  '"\\u123"',
  '"a\tb"',
  '"a\nb"',
  '"a',
  '"\\"',
  "{a:1}",
  '{"a":1,}',
  '{"a":,"b":1}',
  '{"a"}',
  '{"a" 1}',
  '{"a":1 "b":2}',
  '{"a":1:2}',
  "{1:2}",
  '{,"a":1}',
  "[,1]",
  "[1,,2]",
  "[1 2]",
  "[1,]",
  "[1}",
  "{]",
  "]",
  ",",
  ":",
  "1 2",
  "{} {}",
  "[1] // one",
  "/* one */ 1",
  "\u00a01",
  "\ufeff1",
  deep(3).slice(0, -1),
  ...MISTAKES.map(([, text]) => text),
];

describe("checkJson", () => {
  it.each(RIGHT.map((text) => [text.slice(0, 40), text]))(
    "%s is right, as JSON.parse has it",
    (_, text) => {
      expect(() => JSON.parse(text)).not.toThrow();
      expect(checkJson(text)).toBeNull();
    },
  );

  it.each(NOT.map((text) => [text.slice(0, 40), text]))(
    "%j is wrong, as JSON.parse has it",
    (_, text) => {
      expect(() => JSON.parse(text)).toThrow();
      expect(checkJson(text)).not.toBeNull();
    },
  );

  it("agrees with JSON.parse on a right text with any one sign taken out or put in", () => {
    const text = '{"a": [1, -2.5e3, "x\\n"], "b": {"c": null}}';
    const wrong: string[] = [];
    const look = (next: string) => {
      let parses = true;
      try {
        JSON.parse(next);
      } catch {
        parses = false;
      }
      if (parses !== !checkJson(next)) wrong.push(next);
    };
    for (let at = 0; at <= text.length; at += 1) {
      look(text.slice(0, at) + text.slice(at + 1));
      look(text.slice(0, at));
      for (const sign of '{}[]:,"\\0-.eut \n')
        look(text.slice(0, at) + sign + text.slice(at));
    }
    // A text cut down to nothing is no error yet.
    expect(wrong.filter((next) => next.trim())).toEqual([]);
  });

  it.each(MISTAKES)("%s: what it is, and where", (_, text, error) => {
    expect(checkJson(text)).toEqual(error);
  });

  it.each([
    ["nothing", ""],
    ["spaces", "  \n\t\n "],
  ])("a text of %s is no error", (_, text) => {
    expect(checkJson(text)).toBeNull();
  });

  it("counts a Windows line break as one", () => {
    expect(checkJson(WRONG.replaceAll("\n", "\r\n"))).toEqual(checkJson(WRONG));
    expect(checkJson("[\r\n\r\n1 2]")).toEqual({
      line: 3,
      column: 2,
      kind: "missing-comma",
    });
  });

  it("says a byte order mark is no JSON, where it stands", () => {
    expect(checkJson("\ufeff{}")).toEqual({
      line: 1,
      column: 1,
      kind: "not-json",
    });
  });

  it.each([
    ["[1, 2,,]", "extra-comma", 7],
    ['{"a": 1,, "b": 2}', "extra-comma", 9],
    ['{"a":, "b": 1}', "missing-value", 6],
    ['{"a": [1, 2}', "open-bracket", 7],
    ['{"a"', "missing-colon", 5],
    ['{"a": "b', "open-string", 7],
    ['{"a": 1', "open-bracket", 1],
    ['{"a": tru}', "not-json", 7],
  ])("%s: %s", (text, kind, column) => {
    expect(checkJson(text)).toEqual({ line: 1, column, kind });
  });

  it("takes brackets in brackets that would end JSON.parse", () => {
    expect(checkJson(deep(200_000))).toBeNull();
  });
});

describe("formatJson", () => {
  it.each(
    RIGHT.filter(
      (text) => !/123456789012|e23|"a":1,"a"|-0|E\+|\\[/u]/.test(text),
    )
      .concat(ZONE)
      .map((text) => [text.slice(0, 40), text]),
  )("%s is set out as JSON.stringify would", (_, text) => {
    const nested = text === deep(500);
    const set = formatJson(text);
    if (!nested) expect(set).toBe(JSON.stringify(JSON.parse(text), null, 2));
    expect(JSON.parse(set)).toEqual(JSON.parse(text));
    expect(formatJson(set)).toBe(set);
  });

  it("changes nothing but the spaces", () => {
    const text =
      '{"b":123456789012345678901234567890,"a":1,"a":-0,"u":"\\u00e9\\/","e":1E+2}';
    expect(formatJson(text)).toBe(
      '{\n  "b": 123456789012345678901234567890,\n  "a": 1,\n  "a": -0,\n  "u": "\\u00e9\\/",\n  "e": 1E+2\n}',
    );
  });

  it.each(NOT.map((text) => [text.slice(0, 40), text]))(
    "leaves %j alone, which is wrong",
    (_, text) => {
      expect(formatJson(text)).toBe(text);
    },
  );

  it.each(["", "  \n "])("leaves %j alone, which is empty", (text) => {
    expect(formatJson(text)).toBe(text);
  });

  it("sets brackets past a hundred deep no deeper", () => {
    const set = formatJson(deep(5000));
    expect(set.length).toBeLessThan(5000 * 2 * 210);
    expect(set.replace(/\s/g, "")).toBe(deep(5000));
  });
});

describe("tokenise", () => {
  const kinds = (text: string) =>
    tokenise(text).map(({ kind, start, end }) => [
      kind,
      text.slice(start, end),
    ]);

  it("names each piece", () => {
    expect(kinds('{"a" : ["b", -1e5, null], c}')).toEqual([
      ["punctuation", "{"],
      ["key", '"a"'],
      ["punctuation", ":"],
      ["punctuation", "["],
      ["string", '"b"'],
      ["punctuation", ","],
      ["number", "-1e5"],
      ["punctuation", ","],
      ["literal", "null"],
      ["punctuation", "]"],
      ["punctuation", ","],
      ["invalid", "c"],
      ["punctuation", "}"],
    ]);
  });

  it("ends a string that is not closed with its line", () => {
    expect(kinds('"a\n1')).toEqual([
      ["string", '"a'],
      ["number", "1"],
    ]);
  });

  it("reads lines from the middle as it reads them in the whole", () => {
    const text = longText(120);
    const starts = lineStarts(text);
    const parts = [
      tokenise(text, 0, starts[40]),
      tokenise(text, starts[40], starts[90]),
      tokenise(text, starts[90]),
    ].flat();
    expect(parts).toEqual(tokenise(text));
  });
});

describe("lines", () => {
  it("has one for an empty text, and one after a last break", () => {
    expect(lineStarts("")).toEqual([0]);
    expect(lineStarts("a\n")).toEqual([0, 2]);
  });

  it("keeps a break as a field does", () => {
    expect(plain("a\r\nb\rc\n")).toBe("a\nb\nc\n");
  });

  it.each([1, BLOCK, BLOCK + 1, 3 * BLOCK])(
    "draws %i lines, each once and numbered",
    (count) => {
      const text = Array.from({ length: count }, (_, n) => `${n}`).join("\n");
      const blocks = textBlocks(text, lineStarts(text));
      expect(blocks.join("")).toBe(`${text}\n`);
      const numbers = numberBlocks(count);
      expect(numbers.map((block) => block.split("\n").length)).toEqual(
        blocks.map((block) => block.split("\n").length),
      );
      expect(numbers.join("").trim().split("\n").at(-1)).toBe(`${count}`);
    },
  );
});

// The best of three, and time to spare: the whole workspace's tests run beside
// it in CI, and what it measures is how the time grows, not how long it is.
it(
  "reads and sets out a long text in time that grows with it alone",
  {
    timeout: 60_000,
  },
  () => {
    const time = (lines: number) => {
      const text = longText(lines);
      const runs = Array.from({ length: 3 }, () => {
        const from = performance.now();
        checkJson(text);
        tokenise(text);
        formatJson(text);
        return performance.now() - from;
      });
      return Math.min(...runs);
    };
    time(5_000);
    // Ten times the lines: a hundred times the time if it grew with the square.
    expect(time(50_000)).toBeLessThan(Math.max(time(5_000), 1) * 40);
  },
);
