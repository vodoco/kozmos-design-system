/**
 * TourStep's recipe (GAP-188): where its card is placed and its arrow
 * drawn, how a target is read and measured, as Backdrop lights it, and the
 * position's words, for every framework that draws a step. React's
 * `TourStep` and Vue's `KozmosTourStep` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

// The arrow's tip from what it points at, past Backdrop's cut-out: the
// cut-out's padding (Backdrop's default, layout.spacing.100), the 2 of its
// focus ring, and 3 between the ring and the tip, as the MAP-64 boards
// draw the arrow beside their ring (09, 22 and 43, measured). PopoverArrow
// overlaps the card by 1, over its border (site GAP-74), so Radix, which
// sets the card the arrow's 12 past its offset, sets it 14 past the ring.
// scripts/check-tour-step.mjs measures the 3 against the drawn ring.
const CUTOUT_PADDING = 8;
const CUTOUT_RING = 2;
const ARROW_GAP = 3;
const ARROW_OVERLAP = 1;
/** The card's offset from its target. */
export const TOUR_STEP_TARGET_OFFSET =
  CUTOUT_PADDING + CUTOUT_RING + ARROW_GAP - ARROW_OVERLAP;
/** The arrow: 24 across and 12 deep, as the boards draw it. */
export const TOUR_STEP_ARROW_WIDTH = 24;
export const TOUR_STEP_ARROW_HEIGHT = 12;
/** From the window's edges, the card keeps layout.spacing.200. */
export const TOUR_STEP_EDGE_PADDING = 16;

/** Anything that says where it is when asked. */
export type TourMeasurable = { getBoundingClientRect(): DOMRect };
/** A rect in the viewport's coordinates. */
export interface TourRect {
  top: number;
  left: number;
  width: number;
  height: number;
}
/** What a target names: an element, something that measures, or a rect. */
export type TourSource = Element | TourMeasurable | TourRect;

const isElement = (value: unknown): value is Element =>
  !!value && (value as Node).nodeType === 1;

const measures = (value: unknown): value is TourMeasurable =>
  typeof (value as TourMeasurable | null)?.getBoundingClientRect === "function";

/** What a target names now: a ref (`{ current }`) is read as it stands. */
export function readTourTarget(target: unknown): TourSource | null {
  let item: unknown = target;
  if (item && typeof item === "object" && !isElement(item) && "current" in item)
    item = (item as { current: unknown }).current;
  if (isElement(item) || measures(item)) return item;
  if (item && Number.isFinite((item as TourRect).width))
    return item as TourRect;
  return null;
}

/** The elements that draw an element's box, as Backdrop reads them. */
export function tourTargetDrawers(element: Element): Element[] {
  const view = element.ownerDocument.defaultView;
  return view?.getComputedStyle(element).display === "contents"
    ? Array.from(element.children).flatMap(tourTargetDrawers)
    : [element];
}

/** A DOMRect-shaped box. */
export function tourRect(
  left: number,
  top: number,
  width: number,
  height: number,
) {
  return {
    x: left,
    y: top,
    left,
    top,
    width,
    height,
    right: left + width,
    bottom: top + height,
    toJSON: () => ({}),
  } as DOMRect;
}

/**
 * Where the target is, as Backdrop lights it: an element's box (or, for one
 * with `display: contents`, the box round its children), a virtual element's
 * rect, or a rect. Null when it is not on the page.
 */
export function tourTargetBox(source: TourSource | null) {
  if (!source) return null;
  if (isElement(source)) {
    const boxes = tourTargetDrawers(source)
      .map((element) => element.getBoundingClientRect())
      .filter((box) => box.width > 0 || box.height > 0);
    if (boxes.length === 0) return null;
    const left = Math.min(...boxes.map((box) => box.left));
    const top = Math.min(...boxes.map((box) => box.top));
    const right = Math.max(...boxes.map((box) => box.right));
    const bottom = Math.max(...boxes.map((box) => box.bottom));
    return tourRect(left, top, right - left, bottom - top);
  }
  const box = measures(source) ? source.getBoundingClientRect() : source;
  return tourRect(box.left, box.top, box.width, box.height);
}

/**
 * The anchor a step's card is placed by, and the point in the middle of the
 * window it is placed by with nothing to point at. `placing` reads what it
 * is placed by now: its anchor when that is on the page, else its target
 * (decision 198). An element with a box of its own is handed over as
 * itself, so it is the anchor focus can go back to, as is the one element a
 * display: contents wrapper draws; a virtual element, a rect, or an element
 * drawn by several children, through one measuring stand-in that reads the
 * target as it is now; nothing, or a target with no box, through the
 * middle of the window. `resolve()` is read after every render and every
 * frame while the step is open; the card is placed in the middle while it
 * gives `middle`.
 */
export function createTourAnchor(
  placing: () => TourSource | null,
  view: () => Window | null | undefined,
) {
  const measured: TourMeasurable = {
    getBoundingClientRect: () =>
      tourTargetBox(placing()) ?? tourRect(0, 0, 0, 0),
  };
  const middle: TourMeasurable = {
    getBoundingClientRect: () => {
      const win = view() ?? window;
      const root = win.document.documentElement;
      return tourRect(
        (root.clientWidth || win.innerWidth) / 2,
        (root.clientHeight || win.innerHeight) / 2,
        0,
        0,
      );
    },
  };
  const resolve = (): TourMeasurable => {
    if (typeof window === "undefined") return middle;
    const source = placing();
    if (!tourTargetBox(source)) return middle;
    if (isElement(source)) {
      // One element draws it (itself, or the one child of a wrapper with
      // display: contents, as a Vue component's is): that element.
      const drawn = tourTargetDrawers(source);
      if (drawn.length === 1) return drawn[0] as unknown as TourMeasurable;
    }
    return measured;
  };
  return { middle, resolve };
}

/** The place a target or anchor reads, for `createTourAnchor`'s `placing`. */
export function tourPlacing(anchor: unknown, target: unknown) {
  const anchored = readTourTarget(anchor);
  return tourTargetBox(anchored) ? anchored : readTourTarget(target);
}

/**
 * The position, drawn after the tour's name and beside the progress bar: a
 * template with `{step}` and `{count}`, or a function of them. "{step} of
 * {count}" by default.
 */
export function formatTourPosition(
  label: string | ((step: number, count: number) => string) | undefined,
  step: number,
  count: number,
) {
  if (typeof label === "function") return label(step, count);
  return (label ?? "{step} of {count}")
    .replace(/\{step\}/g, String(step))
    .replace(/\{count\}/g, String(count));
}

/**
 * How many steps the tour has (0 for none), this step from 1, and the step
 * shown, which past `stepCount` reads as the last.
 */
export function tourStepCount(stepCount: number | undefined, step: number) {
  const count =
    typeof stepCount === "number" && Number.isFinite(stepCount)
      ? Math.max(0, Math.floor(stepCount))
      : 0;
  const at = Number.isFinite(step) ? Math.floor(step) : 1;
  const shown = Math.min(Math.max(at, 1), count);
  return { count, at, shown };
}

/** The step's classes, its owned rules (owned-tour-step.css). */
export const TOUR_STEP_CLASS = "kozmos-tour-step";
export const TOUR_STEP_BACKDROP_CLASS = "kozmos-tour-step-backdrop";
export const TOUR_STEP_ARROW_CLASS = "kozmos-tour-step-arrow";
export const TOUR_STEP_SECTIONS_CLASS = "kozmos-tour-step-sections";
export const TOUR_STEP_HEADER_CLASS = "kozmos-tour-step-header";
export const TOUR_STEP_EYEBROW_CLASS = "kozmos-tour-step-eyebrow";
/** In the card's corner (decision 313, owned-corner.css). */
export const TOUR_STEP_CLOSE_CLASS =
  "kozmos-tour-step-close kozmos-corner-close";
export const TOUR_STEP_TITLE_CLASS = "kozmos-tour-step-title";
export const TOUR_STEP_BODY_CLASS = "kozmos-tour-step-body";
export const TOUR_STEP_STATUS_CLASS = "kozmos-tour-step-status";
export const TOUR_STEP_INSTRUCTION_CLASS = "kozmos-tour-step-instruction";
export const TOUR_STEP_CONTENT_CLASS = "kozmos-tour-step-content";
export const TOUR_STEP_PROGRESS_CLASS = "kozmos-tour-step-progress";
export const TOUR_STEP_PROGRESS_BAR_CLASS = "kozmos-tour-step-progress-bar";
export const TOUR_STEP_PROGRESS_TEXT_CLASS = "kozmos-tour-step-progress-text";
export const TOUR_STEP_FOOTER_CLASS = "kozmos-tour-step-footer";
export const TOUR_STEP_DISMISS_CLASS = "kozmos-tour-step-dismiss";
export const TOUR_STEP_ACTIONS_CLASS = "kozmos-tour-step-actions";
/** The instruction's pointer icon's class (Notice's icon at 16). */
export const TOUR_STEP_POINTER_CLASS = "h-4 w-4";
