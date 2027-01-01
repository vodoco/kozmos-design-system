import type { JsonError } from "../src/core";

/** The texts the tests and the stories show, in React and in Vue alike. */
export const ZONE = `{
  "zone": "Gate A",
  "levels": [0, 1, 2],
  "open": true,
  "area": 1520.25,
  "opens": null
}`;

/** A comma is missing at the end of line 3. */
export const WRONG = `{
  "zone": "Gate A",
  "levels": [0, 1, 2]
  "open": true
}`;

/** Format sets this out. */
export const TIGHT = `{"zone":"Gate A","levels":[0,1],"rules":{},"hours":[{"day":"Mon"}]}`;

/** So many lines, keys and lists in turn. */
export const longText = (lines: number) =>
  `{\n${Array.from({ length: lines - 2 }, (_, line) => {
    const end = line === lines - 3 ? "" : ",";
    return line % 7 === 3
      ? `  "list${line}": [${line}, 1.5, true, null, "x"]${end}`
      : `  "key${line}": "a value of line ${line + 2}"${end}`;
  }).join("\n")}\n}`;

/** One line of so many numbers. */
export const wideText = (numbers: number) =>
  `{\n  "w": [${Array.from({ length: numbers }, (_, n) => n).join(", ")}]\n}`;

/** Texts with something wrong, and the first thing wrong in each. */
export const MISTAKES: readonly (readonly [
  name: string,
  text: string,
  error: JsonError,
])[] = [
  ["a comma missing", WRONG, { line: 3, column: 22, kind: "missing-comma" }],
  ["a comma too many", "[1, 2,]", { line: 1, column: 6, kind: "extra-comma" }],
  ["a colon missing", '{"a" 1}', { line: 1, column: 5, kind: "missing-colon" }],
  ["a value missing", '{"a":}', { line: 1, column: 6, kind: "missing-value" }],
  [
    "a quote not closed",
    '{\n  "a": "b\n}',
    { line: 2, column: 8, kind: "open-string" },
  ],
  [
    "a bracket not closed",
    '{\n  "a": [1, 2\n}',
    { line: 2, column: 8, kind: "open-bracket" },
  ],
  [
    "something after the end",
    "{}\n{}",
    { line: 2, column: 1, kind: "after-end" },
  ],
  ["no JSON", "{a: 1}", { line: 1, column: 2, kind: "not-json" }],
];
