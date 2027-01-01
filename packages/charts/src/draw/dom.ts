import { nearestStep, partAt, ringSegments, stepForKey } from "../core";
import type { DonutPart } from "../core";
import { DONUT_SIZE, type DonutSize } from "./donut";
import type { Drawn } from "./plot";

/** Calls `changed` with the element as it is now, and each time its size changes. */
export function watchSize(
  element: HTMLElement,
  changed: (element: HTMLElement) => void,
): () => void {
  changed(element);
  if (typeof ResizeObserver === "undefined") return () => {};
  const observer = new ResizeObserver(() => changed(element));
  observer.observe(element);
  return () => observer.disconnect();
}

/** The names' own widths, a pixel over so none is cut. */
export const widthsOf = (row: HTMLElement) =>
  Array.from(row.children, (name) => (name as HTMLElement).offsetWidth + 1);

/** An element's own width and height. */
export const boxOf = (element: HTMLElement) => [
  element.offsetWidth,
  element.offsetHeight,
];

export const sameSizes = (one: readonly number[], other: readonly number[]) =>
  one.length === other.length && one.every((width, at) => width === other[at]);

/** The page's own language, for the numbers of a chart that is given none. */
export const pageLocale = () => document.documentElement.lang || undefined;

const rightToLeft = (element: Element) =>
  getComputedStyle(element).direction === "rtl";

/** The step of a plot under the pointer. */
export function stepUnder(
  { along, centres }: Drawn,
  event: PointerEvent,
  control: HTMLElement,
): number {
  const box = control.getBoundingClientRect();
  // A chart in a panel that is scaled in is measured at its own size.
  const scale = control.offsetWidth / box.width || 1;
  const at =
    along === "down"
      ? event.clientY - box.top
      : rightToLeft(control)
        ? box.right - event.clientX
        : event.clientX - box.left;
  return nearestStep(at * scale, centres);
}

/** The part of a donut under the pointer, on its ring or by its name. -1 for none. */
export function partUnder(
  parts: readonly DonutPart[],
  size: DonutSize,
  event: PointerEvent,
  control: HTMLElement,
): number {
  const inside = (box: DOMRect) =>
    event.clientX >= box.left &&
    event.clientX <= box.right &&
    event.clientY >= box.top &&
    event.clientY <= box.bottom;
  const rows = Array.from(control.querySelectorAll(".kozmos-chart-part"));
  const row = rows.findIndex((one) => inside(one.getBoundingClientRect()));
  if (row >= 0) return row;
  const ring = control.querySelector(".kozmos-chart-ring");
  if (!ring) return -1;
  const box = ring.getBoundingClientRect();
  const [across, thickness] = DONUT_SIZE[size];
  const scale = across / box.width || 1;
  const around = Math.PI * (across - thickness);
  const found = partAt(
    (event.clientX - box.left) * scale,
    (event.clientY - box.top) * scale,
    ringSegments(parts, around),
    {
      size: across,
      thickness,
      // A finger covers more than the ring is wide.
      reach: event.pointerType === "touch" ? 12 : 2,
    },
  );
  return parts.findIndex(({ id }) => id === found);
}

/** What the reader knows as an event comes: asked each time, so it is never old. */
export interface Reading {
  count: number;
  along: Drawn["along"];
  at: number;
  under: (event: PointerEvent, control: HTMLElement) => number;
}

/**
 * How a person reads a chart: a pointer over it or a finger on it, or the
 * arrows from one Tab stop. `read` is told the step, or -1 when nothing is
 * read any longer.
 */
export function readerEvents(now: () => Reading, read: (step: number) => void) {
  const point = (event: PointerEvent) =>
    read(now().under(event, event.currentTarget as HTMLElement));
  return {
    pointerdown: point,
    pointermove: point,
    // A finger that lifts leaves too: what it read stays until the next press.
    pointerleave: (event: PointerEvent) => {
      if (event.pointerType !== "touch") read(-1);
    },
    pointercancel: () => read(-1),
    focus: (event: FocusEvent) => {
      if ((event.currentTarget as HTMLElement).matches(":focus-visible"))
        read(now().at);
    },
    blur: () => read(-1),
    keydown: (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const { at, count, along } = now();
      const next = stepForKey(event.key, at, count, {
        along,
        rtl: rightToLeft(event.currentTarget as HTMLElement),
      });
      if (next === undefined) return;
      event.preventDefault();
      read(next);
    },
  };
}

/** A narrow table scrolls sideways with the arrows, which Safari leaves to the page. */
export function scrollTable(
  event: Pick<
    KeyboardEvent,
    | "key"
    | "altKey"
    | "ctrlKey"
    | "metaKey"
    | "currentTarget"
    | "preventDefault"
  >,
) {
  const room = event.currentTarget as HTMLElement;
  const way = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
  if (!way || event.altKey || event.ctrlKey || event.metaKey) return;
  if (room.scrollWidth <= room.clientWidth) return;
  event.preventDefault();
  room.scrollBy({ left: way * Math.max(40, room.clientWidth / 10) });
}

/** While a step is read: a press elsewhere, or Escape, ends it. */
export function endsReading(
  control: () => HTMLElement | null | undefined,
  end: () => void,
): () => void {
  const away = (event: Event) => {
    if (!control()?.contains(event.target as Node)) end();
  };
  const escape = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    end();
    // The first Escape closes what is read, not the dialog the chart is in.
    if (control()?.contains(document.activeElement)) event.stopPropagation();
  };
  document.addEventListener("pointerdown", away, true);
  // On the window, so it comes before a dialog's own listener.
  window.addEventListener("keydown", escape, true);
  return () => {
    document.removeEventListener("pointerdown", away, true);
    window.removeEventListener("keydown", escape, true);
  };
}
