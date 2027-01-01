import { checkJson, type JsonError } from "../core";

/** How long typing rests before an error is shown. */
export const REST_MS = 600;

const same = (one: JsonError | null, other: JsonError | null) =>
  one === other ||
  (!!one &&
    !!other &&
    one.kind === other.kind &&
    one.line === other.line &&
    one.column === other.column);

const breaks = (text: string) => text.split("\n").length;

/**
 * Checks a text as it is typed. `tell` has its first error at once; `show` has
 * it once typing rests, and has it gone as soon as it is put right, even where
 * another is found: that one waits its turn.
 */
export function watchErrors(
  first: string,
  show: (error: JsonError | null) => void,
  tell: (error: JsonError | null) => void,
) {
  let text = first;
  let found = checkJson(first);
  let shown = found;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const look = (next: string) => {
    if (next === text) return;
    text = next;
    const was = found;
    found = checkJson(next);
    if (!same(was, found)) tell(found);
  };
  const set = (error: JsonError | null) => {
    clearTimeout(timer);
    if (same(shown, error)) return;
    shown = error;
    show(error);
  };
  const settle = (next = text) => {
    look(next);
    set(found);
    return found;
  };

  return {
    /** The text last checked. */
    text: () => text,
    shown: () => shown,
    /** Says the error the text starts with. */
    start: () => tell(found),
    /** The text as it is being typed. */
    typed(next: string) {
      const more = shown ? breaks(next) - breaks(text) : 0;
      look(next);
      // The same one still, if on a line that others were put in above.
      const stays =
        shown &&
        found?.kind === shown.kind &&
        (found.line === shown.line || found.line === shown.line + more);
      set(stays ? found : null);
      if (found && !stays) timer = setTimeout(settle, REST_MS);
    },
    /** Shows what is wrong now: typing is over, or the text is another. */
    settle,
    stop: () => clearTimeout(timer),
  };
}
