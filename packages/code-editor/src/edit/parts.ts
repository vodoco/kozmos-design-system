import {
  errorWords,
  sayAgain,
  type CodeEditorLabels,
  type JsonError,
} from "../core";
import type { Done } from "./editor";

/** What React's editor and Vue's both draw, so the two can't come to differ. */

/** The field is JSON, not words: nothing is corrected or looked up in it. */
export const FIELD = {
  wrap: "off",
  autocomplete: "off",
  autocapitalize: "none",
  autocorrect: "off",
  spellcheck: "false",
} as const;

export const ROWS = 4;
export const MAX_ROWS = 16;

/** How tall the code is at least and at most, in lines. */
export const heights = (rows: number, maxRows: number) => ({
  "--kozmos-code-rows": String(rows),
  "--kozmos-code-max-rows": String(Math.max(rows, maxRows)),
});

export interface State {
  error: boolean | string | undefined;
  readOnly: boolean;
  disabled: boolean;
}

/** The editor's own error gives way to words of the app's. */
export const ownError = (
  error: State["error"],
  shown: JsonError | null,
): JsonError | null => (typeof error === "string" && error ? null : shown);

export const boxState = (state: State, own: JsonError | null) => ({
  "data-invalid": state.error || own ? "" : undefined,
  "data-readonly": state.readOnly ? "" : undefined,
  "data-disabled": state.disabled ? "" : undefined,
});

/** As many empty lines as stand above an error, which set it at its own. */
export const linesAbove = (error: JsonError) => "\n".repeat(error.line - 1);

/** What the field is described by: the app's own, the description, and what is wrong. */
export const describedBy = (
  ...ids: (string | false | null | undefined)[]
): string | undefined => ids.filter(Boolean).join(" ") || undefined;

/** What is said of a button just pressed. */
export function doneWords(
  labels: CodeEditorLabels,
  done: Done | undefined,
  again: number,
  own: JsonError | null,
) {
  if (!done) return "";
  const words =
    done === "wrong" ? own && errorWords(labels, own) : labels[done];
  return sayAgain(words ?? "", again);
}
