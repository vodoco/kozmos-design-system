import { BLOCK, lineStarts } from "../core";

/** The end of the selection that moves: the caret. */
const caretOf = (field: HTMLTextAreaElement) =>
  field.selectionDirection === "backward"
    ? field.selectionStart
    : field.selectionEnd;

const lineOf = (starts: readonly number[], at: number) => {
  let low = 0;
  let high = starts.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (starts[middle] <= at) low = middle;
    else high = middle - 1;
  }
  return low;
};

/** How far into its line a place is drawn, in the page's own measure: a kiosk's density zooms it, and what scrolls is counted without. */
function across(block: HTMLElement | undefined, from: number, to: number) {
  if (!block || from === to) return 0;
  const range = block.ownerDocument.createRange();
  let passed = 0;
  let started = false;
  for (const child of (block.firstElementChild ?? block).childNodes) {
    const node = child.firstChild ?? child;
    const length = node.textContent!.length;
    if (!started && from < passed + length) {
      range.setStart(node, from - passed);
      started = true;
    }
    if (to <= passed + length) {
      range.setEnd(node, to - passed);
      break;
    }
    passed += length;
  }
  const zoom = block.getBoundingClientRect().width / block.offsetWidth || 1;
  return range.getBoundingClientRect().width / zoom;
}

/**
 * Keeps the caret in view. The field is as tall and as wide as its text and
 * scrolls in `room`: Firefox leaves the room where it is as the caret leaves
 * it, no browser knows that the numbers stand over the code's start, and each
 * would take the field's own height for a page.
 */
export function createCaret(
  room: HTMLElement,
  field: HTMLTextAreaElement,
  drawn: HTMLElement,
) {
  let frame = 0;
  const places = () => {
    const starts = lineStarts(field.value);
    const { paddingTop, paddingLeft } = getComputedStyle(drawn);
    const top = parseFloat(paddingTop);
    return {
      starts,
      top,
      start: parseFloat(paddingLeft),
      height: (drawn.offsetHeight - 2 * top) / starts.length,
    };
  };

  const show = () => {
    const at = caretOf(field);
    const { starts, top, start, height } = places();
    const line = lineOf(starts, at);
    const block = Math.floor(line / BLOCK);
    const before = starts[block * BLOCK];
    const x =
      start +
      across(
        drawn.children[block] as HTMLElement | undefined,
        starts[line] - before,
        at - before,
      );
    const y = top + line * height;
    const width =
      room.clientWidth - (drawn.parentElement!.offsetLeft - room.offsetLeft);
    // The first line takes the room over it along, the last the room under it.
    if (y - top < room.scrollTop) room.scrollTop = y - top;
    else if (y + height + top > room.scrollTop + room.clientHeight)
      room.scrollTop = y + height + top - room.clientHeight;
    if (x - start < room.scrollLeft) room.scrollLeft = x - start;
    else if (x + start > room.scrollLeft + width)
      room.scrollLeft = x + start - width;
  };
  /** Once the browser has done what a key asks, and the new text is drawn. */
  const soon = (always?: boolean) => {
    const was = [field.selectionStart, field.selectionEnd].join();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const { selectionStart: from, selectionEnd: to } = field;
      // Selecting it all leaves the view where it is, as in any field.
      if (from === 0 && to > 0 && to === field.value.length) return;
      if (always || [from, to].join() !== was) show();
    });
  };
  const typed = () => soon(true);
  field.addEventListener("input", typed);

  return {
    /** A key pressed in the field, as the app left it. */
    key(event: KeyboardEvent) {
      if (event.defaultPrevented) return;
      const way = { PageDown: 1, PageUp: -1 }[event.key];
      if (!way || event.ctrlKey || event.metaKey || event.altKey) return soon();
      event.preventDefault();
      const { starts, top, height } = places();
      const lines = Math.max(1, Math.floor(room.clientHeight / height) - 1);
      room.scrollTop += way * lines * height;
      const at = caretOf(field);
      const line = lineOf(starts, at);
      // Read only, the arrows scroll and leave the caret: it follows the view.
      const next = Math.min(
        starts.length - 1,
        Math.max(
          0,
          field.readOnly
            ? Math.ceil((room.scrollTop - top) / height)
            : line + way * lines,
        ),
      );
      const to = Math.min(
        starts[next] + at - starts[line],
        (starts[next + 1] ?? field.value.length + 1) - 1,
      );
      const fixed =
        at === field.selectionEnd ? field.selectionStart : field.selectionEnd;
      if (!event.shiftKey) field.setSelectionRange(to, to);
      else if (to < fixed) field.setSelectionRange(to, fixed, "backward");
      else field.setSelectionRange(fixed, to, "forward");
      show();
    },
    stop() {
      cancelAnimationFrame(frame);
      field.removeEventListener("input", typed);
    },
  };
}
