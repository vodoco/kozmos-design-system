import { BLOCK, lineStarts, textBlocks, tokenise, type Token } from "../core";

/** The lines coloured above and below those in view, so a short scroll finds them ready. */
const MORE = 20;
/** A block of more pieces than this stays in one ink, or a long line with no break in it would be slow to type in. */
const MOST = 2000;
const nameOf = (token: Token) => `kozmos-code-${token.kind}`;

/** Puts each piece in an element of its own. Returns what takes them out again. */
function inElements(block: Element, text: string, tokens: readonly Token[]) {
  const page = block.ownerDocument;
  // One element goes into the page, whole: each that goes in by itself has
  // WebKit look for every `:has()` in Kozmos's stylesheet again.
  const pieces = page.createElement("span");
  let at = 0;
  for (const token of tokens) {
    const piece = page.createElement("span");
    piece.className = nameOf(token);
    piece.textContent = text.slice(token.start, token.end);
    pieces.append(text.slice(at, token.start), piece);
    at = token.end;
  }
  pieces.append(text.slice(at));
  block.replaceChildren(pieces);
  return () => {
    block.textContent = text;
  };
}

/** Has the browser colour each piece where it stands (`::highlight()`, style.css). */
function inPlace(block: Element, _: string, tokens: readonly Token[]) {
  const node = block.firstChild!;
  const own = tokens.map((token) => {
    const name = nameOf(token);
    let all = CSS.highlights.get(name);
    if (!all) CSS.highlights.set(name, (all = new Highlight()));
    const range = new StaticRange({
      startContainer: node,
      startOffset: token.start,
      endContainer: node,
      endOffset: token.end,
    });
    all.add(range);
    return [all, range] as const;
  });
  return () => own.forEach(([all, range]) => all.delete(range));
}

/**
 * How this browser can colour a line and leave every letter where the field's
 * own stands. Chromium starts each element on a rounded place, so a line of a
 * hundred pieces would end a pixel or more away from what is typed: it colours
 * them in place. WebKit, which draws that slowly, and Firefox keep elements
 * exact. A browser that can do neither has its text in one ink.
 */
function wayIn(page: HTMLElement) {
  const line = page.ownerDocument.createElement("div");
  line.style.cssText = "position:absolute;visibility:hidden";
  const width = () => line.getBoundingClientRect().width;
  page.append(line);
  line.textContent = "1,".repeat(64);
  const whole = width();
  // Made as its own pieces are: a page that trusts no HTML lets none in.
  const pieces = Array.from({ length: 128 }, (_, at) => ({
    kind: "punctuation" as const,
    start: at,
    end: at + 1,
  }));
  inElements(line, line.textContent, pieces);
  const parted = width();
  line.remove();
  if (Math.abs(parted - whole) < 0.1) return inElements;
  return typeof Highlight === "function" && CSS.highlights
    ? inPlace
    : undefined;
}

/** Colours the text drawn in `drawn`, a block of lines at a time, as it scrolls in `room`. */
export function createPainter(room: HTMLElement, drawn: HTMLElement) {
  const way = wayIn(drawn.parentElement!);
  const done = new Map<
    number,
    { text: string; undo: (same: boolean) => void }
  >();
  let text = "";
  let starts: readonly number[] = [0];
  let blocks: readonly string[] = [];
  let inks = false;

  const look = () => {
    const line = drawn.offsetHeight / starts.length || 20;
    const first = room.scrollTop / line - MORE;
    const last = (room.scrollTop + room.clientHeight) / line + MORE;
    const wanted = (block: number) =>
      inks && (block + 1) * BLOCK > first && block * BLOCK < last;

    for (const [block, { text: was, undo }] of done) {
      const same = blocks[block] === was;
      if (same && wanted(block)) continue;
      // A block of another text has been drawn anew, in one run.
      undo(same);
      done.delete(block);
    }
    if (!way) return;
    const end = Math.min(blocks.length, Math.ceil(last / BLOCK));
    for (
      let block = Math.max(0, Math.floor(first / BLOCK));
      block < end;
      block += 1
    ) {
      const element = drawn.children[block];
      if (!wanted(block) || done.has(block) || !element) continue;
      const from = starts[block * BLOCK];
      const tokens = tokenise(text, from, starts[(block + 1) * BLOCK])
        .filter(({ kind }) => kind !== "punctuation")
        .map(({ kind, start, end }) => ({
          kind,
          start: start - from,
          end: end - from,
        }));
      const few = tokens.length <= MOST;
      // What is left between the pieces is punctuation, in its own colour.
      element.toggleAttribute("data-inks", few);
      const undo = few ? way(element, blocks[block], tokens) : () => {};
      done.set(block, {
        text: blocks[block],
        undo: (same) => {
          element.removeAttribute("data-inks");
          if (same || way === inPlace) undo();
        },
      });
    }
  };

  room.addEventListener("scroll", look, { passive: true });
  const sizes =
    typeof ResizeObserver === "function" ? new ResizeObserver(look) : undefined;
  sizes?.observe(room);
  return {
    /** Colours the text as it is now drawn, or leaves it in one ink. */
    paint(next: string, coloured: boolean) {
      text = next;
      starts = lineStarts(next);
      blocks = textBlocks(next, starts);
      inks = coloured;
      look();
    },
    stop() {
      inks = false;
      look();
      sizes?.disconnect();
      room.removeEventListener("scroll", look);
    },
  };
}
