import type { JsonError, JsonErrorKind } from "./check";

/** Every word the editor says by itself. */
export interface CodeEditorLabels {
  copy: string;
  copied: string;
  format: string;
  formatted: string;
  /** An error's sentence, from its line and what is wrong there. */
  error: (line: number, what: string) => string;
  /** What is wrong, by kind: "a comma is missing." */
  errors: Readonly<Record<JsonErrorKind, string>>;
}

/** The words an app puts in its own language. Those left out stay English. */
export type CodeEditorWords = Partial<Omit<CodeEditorLabels, "errors">> & {
  errors?: Partial<CodeEditorLabels["errors"]>;
};

const ENGLISH: CodeEditorLabels = {
  copy: "Copy",
  copied: "Copied",
  format: "Format",
  formatted: "Formatted",
  error: (line, what) => `Line ${line}: ${what}`,
  errors: {
    "missing-comma": "a comma is missing.",
    "extra-comma": "there is a comma too many.",
    "missing-colon": "a colon is missing.",
    "missing-value": "a value is missing.",
    "open-string": "a quote is not closed.",
    "open-bracket": "a bracket is not closed.",
    "after-end": "there is something after the end.",
    "not-json": "this is not JSON.",
  },
};

export const wordsOf = (labels: CodeEditorWords = {}): CodeEditorLabels => ({
  ...ENGLISH,
  ...labels,
  errors: { ...ENGLISH.errors, ...labels.errors },
});

/** "Line 4: a comma is missing." */
export const errorWords = (words: CodeEditorLabels, error: JsonError) =>
  words.error(error.line, words.errors[error.kind]);

/** The same words twice are read twice only if they are not quite the same: every second time ends in a no-break space. */
export const sayAgain = (words: string, again: number) =>
  again % 2 ? `${words}\u00a0` : words;
