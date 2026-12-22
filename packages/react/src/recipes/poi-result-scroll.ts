import { motionReduced } from "./reduced-motion";

/**
 * How the POI results scroll what they sit in, for every framework that
 * draws them: POIResultList bringing its selected result into view (row 70),
 * and POIResultGroup going back to itself once it is folded (decision 293).
 * Framework-free (`recipes.framework-free.test.ts`): it reads the page's
 * DOM, as both frameworks' parts do once they are drawn.
 */

/** The group's box, by which a result in it finds the header it must clear. */
export const POI_RESULT_GROUP_MARK = "kozmos-poi-result-group";
/** An open group's header, which sticks to the top of what scrolls (owned CSS). */
export const POI_RESULT_GROUP_HEADER_CLASS = "kozmos-poi-result-group-header";

/** What scrolls: a box, or the page. */
interface Scroller {
  node: HTMLElement;
  page: boolean;
}

/** Room left beside a result brought into view: the gap between two results. */
const REVEAL_MARGIN = 12;

/**
 * What the list scrolls to bring a result into view: the nearest ancestor
 * that scrolls, or, when nothing around the list does, the page.
 *
 * A box that hides its overflow scrolls only when it says so with
 * `data-kozmos-scroller`. AdaptiveMapShell's sheet does: below its largest
 * detent it hides its overflow and every touch moves the sheet, so a finger
 * cannot scroll it, yet only script can bring a result into it. Any other box
 * that hides its overflow is clipping — a group's rounded corners — and a
 * pixel of rounding must not make it the one that moves.
 */
function scrollerOf(element: HTMLElement): Scroller | null {
  const document = element.ownerDocument;
  const view = document.defaultView;
  if (!view) return null;
  for (
    let node = element.parentElement;
    node && node !== document.body && node !== document.documentElement;
    node = node.parentElement
  ) {
    if (node.scrollHeight <= node.clientHeight) continue;
    const { overflowY } = view.getComputedStyle(node);
    if (
      /^(auto|scroll|overlay)$/.test(overflowY) ||
      (overflowY === "hidden" && node.hasAttribute("data-kozmos-scroller"))
    )
      return { node, page: false };
  }
  // A page that hides its overflow is an app frame, not a document to scroll.
  const page = document.scrollingElement ?? document.documentElement;
  if (
    page instanceof view.HTMLElement &&
    page.scrollHeight > page.clientHeight &&
    ![document.documentElement, document.body].some(
      (node) =>
        node && /^(hidden|clip)$/.test(view.getComputedStyle(node).overflowY),
    )
  )
    return { node: page, page: true };
  return null;
}

/** Where a result can be read in what scrolls, in the viewport's pixels. */
function viewOf({ node, page }: Scroller) {
  if (page) return { top: 0, bottom: node.clientHeight };
  const style = getComputedStyle(node);
  const top = node.getBoundingClientRect().top + node.clientTop;
  // The scroller's padding is not somewhere a result can be read: the
  // sheet's bottom padding is the device's home indicator.
  return {
    top: top + (parseFloat(style.paddingTop) || 0),
    bottom: top + node.clientHeight - (parseFloat(style.paddingBottom) || 0),
  };
}

/** Moves what scrolls by `distance`, and nothing around it. */
function scrollBy(
  { node, page }: Scroller,
  target: HTMLElement,
  distance: number,
  behavior?: ScrollBehavior,
) {
  if (Math.abs(distance) < 1) return;
  const view = target.ownerDocument.defaultView!;
  behavior ??= motionReduced(target, view) ? "auto" : "smooth";
  if (page) view.scrollBy({ top: distance, behavior });
  else if (typeof node.scrollBy === "function")
    node.scrollBy({ top: distance, behavior });
  else node.scrollTop += distance;
}

/** The header of the open group `element` is, or is in: null when it has none. */
const headerOf = (element: Element) =>
  element
    .closest(`.${POI_RESULT_GROUP_MARK}`)
    ?.querySelector<HTMLElement>(
      `:scope > .${POI_RESULT_GROUP_HEADER_CLASS}`,
    ) ?? null;

/** How far below the top of what scrolls the header sticks: 0 by default. */
const headerTop = (header: HTMLElement | null) =>
  (header && parseFloat(getComputedStyle(header).top)) || 0;

/**
 * The least distance that brings `target` into view, `room` kept clear at
 * its top. A target taller than the view keeps its top in view, where its
 * name is.
 */
function distanceTo(scroller: Scroller, target: HTMLElement, room: number) {
  const view = viewOf(scroller);
  const top = view.top + room;
  const box = target.getBoundingClientRect();
  const toTop = box.top - top - REVEAL_MARGIN;
  if (box.top < top) return toTop;
  return box.bottom > view.bottom
    ? Math.min(box.bottom - view.bottom + REVEAL_MARGIN, toTop)
    : 0;
}

/**
 * Scroll `target` into its scroller's view by the least distance, and only
 * that scroller: `scrollIntoView` would also move every scrolling ancestor,
 * the sheet and the page included. A member of an open group is brought in
 * below the group's header, which sticks over the top of the view (decision
 * 293).
 */
export function revealWithin(target: HTMLElement, behavior?: ScrollBehavior) {
  const scroller = scrollerOf(target);
  if (!scroller) return;
  const header = headerOf(target);
  scrollBy(
    scroller,
    target,
    distanceTo(
      scroller,
      target,
      header ? headerTop(header) + header.offsetHeight : 0,
    ),
    behavior,
  );
}

/**
 * Focus reached `target`, in an open group, by the keyboard: bring it out
 * from under the group's header (WCAG 2.4.11). To the browser a control
 * there is in view already, so it scrolls nothing, `scroll-margin` or not.
 * At once, as a browser's own scroll to focus is. Not for a press, which
 * would lose the control it is on.
 */
export function clearPOIResultGroupHeader(target: EventTarget | null) {
  const control = target as HTMLElement;
  const header = headerOf(control);
  if (header && !header.contains(control) && control.matches(":focus-visible"))
    revealWithin(control, "instant");
}

/** What a press on Hide leaves to do. */
export interface POIResultGroupReturn {
  /** The group has folded: go back to it, with focus on its Show more. */
  go: () => void;
  /** It has not, and the reader has moved on. */
  drop: () => void;
}

/**
 * Hide was pressed, in either place (decision 293). Read before the group
 * folds: what scrolls, since a list folded short enough no longer scrolls and
 * the page behind it must not move for it; and whether the group's start was
 * scrolled past, since a browser that anchors its scroll holds the control
 * where it was, with the groups below out of view.
 *
 * `go`, once the group has folded, puts focus on the control that shows the
 * members again, and the group back at the top of what scrolls when its
 * start had been scrolled past; else it moves only as far as brings the
 * group into view. A product that holds the group open may answer late, or
 * never: the next key or press is the reader moving on, and drops it.
 */
export function returnToPOIResultGroup({
  currentTarget,
  detail,
}: {
  currentTarget: EventTarget | null;
  detail: number;
}): POIResultGroupReturn {
  const group = (currentTarget as HTMLElement).closest<HTMLElement>(
    `.${POI_RESULT_GROUP_MARK}`,
  )!;
  const { ownerDocument } = group;
  const scroller = scrollerOf(group);
  const room = headerTop(headerOf(group));
  const past =
    !!scroller &&
    group.getBoundingClientRect().top < viewOf(scroller).top + room - 1;
  let waiting = true;
  const drop = () => {
    waiting = false;
    ownerDocument.removeEventListener("pointerdown", drop, true);
    ownerDocument.removeEventListener("keydown", drop, true);
  };
  ownerDocument.addEventListener("pointerdown", drop, true);
  ownerDocument.addEventListener("keydown", drop, true);
  return {
    drop,
    go() {
      if (!waiting) return;
      drop();
      group.querySelector<HTMLElement>(":scope > button")?.focus({
        preventScroll: true,
        // Ringed after a key and not after a press, as the press itself
        // would: WebKit does not focus a button that is pressed, so on its
        // own it takes this for a script's focus, and rings it.
        focusVisible: !detail,
      } as FocusOptions);
      if (!scroller) return;
      scrollBy(
        scroller,
        group,
        past
          ? group.getBoundingClientRect().top -
              viewOf(scroller).top -
              room -
              REVEAL_MARGIN
          : distanceTo(scroller, group, room),
      );
    },
  };
}
