import { formatJson } from "../core";

/** Selects, from elsewhere: Safari takes all that is typed until the caret is put elsewhere for one step. */
function select(field: HTMLTextAreaElement, start: number, end = start) {
  const away = start ? 0 : field.value.length;
  field.setSelectionRange(away, away);
  field.setSelectionRange(start, end);
}

/** Has the browser type a text where the field's selection is. */
function type(page: Document, text: string) {
  // Chromium and Safari type line by line, each slower than the last: a minute
  // for nine thousand. As HTML, in which it is nothing but text, it goes in at
  // once. Firefox has that for no field, and is quick without.
  if (text.includes("\n", 1))
    try {
      const html = text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");
      if (page.execCommand("insertHTML", false, html)) return true;
    } catch {
      // A page that trusts no HTML has it the slow way.
    }
  return page.execCommand("insertText", false, text);
}

/**
 * Puts text in a field as typing does, which the browser's undo takes back in
 * one step and the framework hears as typing. The field has the focus.
 */
function insert(
  field: HTMLTextAreaElement,
  text: string,
  start: number,
  end: number,
) {
  select(field, start, end);
  if (!type(field.ownerDocument, text)) {
    field.setRangeText(text, start, end, "end");
    field.dispatchEvent(new Event("input", { bubbles: true }));
  }
  select(field, field.selectionEnd);
}

/** Enter keeps the line's depth, one deeper after an open bracket. */
export function enter(event: KeyboardEvent, field: HTMLTextAreaElement) {
  if (
    event.key !== "Enter" ||
    event.defaultPrevented ||
    // The Enter that ends a composed word is the keyboard's own.
    event.isComposing ||
    event.keyCode === 229 ||
    event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    field.readOnly
  )
    return;
  const { selectionStart: start, selectionEnd: end, value } = field;
  const line = value.slice(0, start).split("\n").pop()!;
  const depth = /^[ \t]*/.exec(line)![0];
  const deeper = /[{[]$/.test(line.trimEnd());
  if (!depth && !deeper) return;
  event.preventDefault();
  const step = depth.includes("\t") ? "\t" : "  ";
  insert(field, `\n${depth}${deeper ? step : ""}`, start, end);
}

/** Sets the field's text out, and leaves the focus and the caret's line where they were. */
export function formatField(field: HTMLTextAreaElement) {
  const text = field.value;
  const set = formatJson(text);
  if (set === text) return set;
  const { activeElement } = field.getRootNode() as Document | ShadowRoot;
  // The caret stays after the same character, spaces aside.
  const before = text.slice(0, field.selectionStart).replace(/\s/g, "").length;
  field.focus({ preventScroll: true });
  insert(field, set, 0, text.length);
  let at = 0;
  for (let passed = 0; passed < before; at += 1)
    if (!/\s/.test(set[at])) passed += 1;
  field.setSelectionRange(at, at);
  if (activeElement === field) return set;
  field.blur();
  (activeElement as HTMLElement | null)?.focus({ preventScroll: true });
  return set;
}
