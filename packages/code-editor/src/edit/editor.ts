import type { JsonError } from "../core";
import { createCaret } from "./caret";
import { createPainter } from "./paint";
import { enter, formatField } from "./type";
import { watchErrors } from "./watch";

/** How long "Copied" is said and seen, as CodeBlock's is. */
const SAID_MS = 2000;

/** What a button has done: what Format found wrong is said again, shown already. */
export type Done = "copied" | "formatted" | "wrong";

/** What the editor tells the framework, which draws it. */
export interface Told {
  /** Whether the editor keeps the text, and not the app. */
  keeps: () => boolean;
  /** The text in the field, as it is typed. */
  text: (text: string) => void;
  /** The first error, as soon as it is another: `onCheck`. */
  found: (error: JsonError | null) => void;
  /** The error to draw. */
  shown: (error: JsonError | null) => void;
  /** What to say, until it has been. `again` is how often it was done in a row. */
  done: (done: Done | undefined, again: number) => void;
  formatted: (text: string) => void;
}

/** What the framework has drawn. */
export interface Parts {
  room: HTMLElement;
  field: HTMLTextAreaElement;
  drawn: HTMLElement;
}

/** All the editor does, for React and for Vue. It has no part in a page made on a server. */
export function createEditor(first: string, told: Told) {
  const errors = watchErrors(first, told.shown, told.found);
  let field: HTMLTextAreaElement | undefined;
  let painter: ReturnType<typeof createPainter> | undefined;
  let caret: ReturnType<typeof createCaret> | undefined;
  let text = first;
  let inks = false;
  let last: Done | undefined;
  let again = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const done = (what: Done) => {
    clearTimeout(timer);
    again = last === what ? again + 1 : 0;
    last = what;
    told.done(what, again);
    timer = setTimeout(() => {
      last = undefined;
      told.done(undefined, 0);
    }, SAID_MS);
  };
  const typed = () => {
    if (!field) return;
    errors.typed(field.value);
    told.text(field.value);
  };

  return {
    /** Starts in what is drawn. Returns what ends it. */
    start({ room, field: typedIn, drawn }: Parts) {
      field = typedIn;
      painter = createPainter(room, drawn);
      caret = createCaret(room, typedIn, drawn);
      painter.paint(text, inks);
      errors.start();
      // A form put back to how it began tells its fields nothing.
      const page = typedIn.ownerDocument;
      const reset = (event: Event) => {
        if (event.target !== typedIn.form) return;
        setTimeout(() => {
          if (!field || event.defaultPrevented) return;
          field.value = told.keeps() ? first : text;
          if (told.keeps()) typed();
        });
      };
      page.addEventListener("reset", reset);
      return () => {
        page.removeEventListener("reset", reset);
        clearTimeout(timer);
        errors.stop();
        painter?.stop();
        caret?.stop();
        field = painter = caret = undefined;
      };
    },
    /** The text has been drawn: the field has it too, and it gets its colours. */
    drawn(next: string, coloured: boolean) {
      if (field && field.value !== next) field.value = next;
      if (next === text && coloured === inks && errors.text() === next) return;
      text = next;
      inks = coloured;
      // Another text than was typed is not being typed: what is wrong shows now.
      if (errors.text() !== next) errors.settle(next);
      painter?.paint(next, coloured);
    },
    typed,
    key(event: KeyboardEvent) {
      if (!field) return;
      enter(event, field);
      caret?.key(event);
    },
    /** The field is left: typing is over. */
    left: () => void errors.settle(),
    async copy() {
      if (!field) return;
      try {
        await field.ownerDocument.defaultView!.navigator.clipboard.writeText(
          field.value,
        );
      } catch {
        return;
      }
      done("copied");
    },
    format() {
      if (!field) return;
      const shown = errors.shown();
      if (errors.settle(field.value)) {
        // Shown only now, its words say themselves.
        if (shown) done("wrong");
        return;
      }
      const set = formatField(field);
      done("formatted");
      told.formatted(set);
    },
  };
}
