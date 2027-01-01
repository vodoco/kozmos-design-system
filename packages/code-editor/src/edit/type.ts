import { formatJson } from "../core";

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
  field.setSelectionRange(start, end);
  if (field.ownerDocument.execCommand("insertText", false, text)) return;
  field.setRangeText(text, start, end, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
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
