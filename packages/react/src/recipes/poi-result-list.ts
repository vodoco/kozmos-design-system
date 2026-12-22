import { motionReduced } from "./reduced-motion";

/**
 * POIResultList's recipe: what tells a group from a result, the list's
 * classes, and how it brings the selected result into view (row 70), for
 * every framework that draws one. React's `POIResultList` and Vue's
 * `KozmosPOIResultList` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`): it reads the page's DOM, as both
 * frameworks' lists do once they are drawn.
 */

/** A result the list draws, as far as the list reads it. */
interface ListedResult {
  poi: { id: string };
}
/** A group the list draws: several results that are one place to a visitor. */
interface ListedGroup {
  id: string;
  items: readonly ListedResult[];
}
type ListedEntry = ListedResult | ListedGroup;

/** Whether an entry is a group, not a result. */
export const isPOIResultListGroup = <Group extends ListedGroup>(
  entry: ListedResult | Group,
): entry is Group => Array.isArray((entry as Group).items);

/**
 * Whether the selected result is in `items`: a boolean, so a product that
 * builds `items` during its render, a new array every time, re-runs nothing
 * until the result actually arrives or leaves.
 */
export function poiResultListHolds(
  items: readonly ListedEntry[],
  selectedPoiId: string | undefined,
) {
  return (
    selectedPoiId !== undefined &&
    items.some((entry) =>
      isPOIResultListGroup(entry)
        ? entry.items.some((item) => item.poi.id === selectedPoiId)
        : entry.poi.id === selectedPoiId,
    )
  );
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
function scrollerOf(
  element: HTMLElement,
): { node: HTMLElement; page: boolean } | null {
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

/**
 * Scroll `target` into its scroller's view by the least distance, and only
 * that scroller: `scrollIntoView` would also move every scrolling ancestor,
 * the sheet and the page included. A result taller than the view keeps its
 * top in view, where its name is.
 */
function revealWithin(target: HTMLElement) {
  const scroller = scrollerOf(target);
  if (!scroller) return;
  const view = target.ownerDocument.defaultView!;
  let top = 0;
  let bottom = scroller.node.clientHeight;
  if (!scroller.page) {
    const style = view.getComputedStyle(scroller.node);
    const frame = scroller.node.getBoundingClientRect();
    // The scroller's padding is not somewhere a result can be read: the
    // sheet's bottom padding is the device's home indicator.
    top =
      frame.top + scroller.node.clientTop + (parseFloat(style.paddingTop) || 0);
    bottom =
      frame.top +
      scroller.node.clientTop +
      scroller.node.clientHeight -
      (parseFloat(style.paddingBottom) || 0);
  }
  const box = target.getBoundingClientRect();
  let distance = 0;
  if (box.top < top) distance = box.top - top - REVEAL_MARGIN;
  else if (box.bottom > bottom)
    distance = Math.min(
      box.bottom - bottom + REVEAL_MARGIN,
      box.top - top - REVEAL_MARGIN,
    );
  if (Math.abs(distance) < 1) return;
  const behavior: ScrollBehavior = motionReduced(target, view)
    ? "auto"
    : "smooth";
  if (scroller.page) view.scrollBy({ top: distance, behavior });
  else if (typeof scroller.node.scrollBy === "function")
    scroller.node.scrollBy({ top: distance, behavior });
  else scroller.node.scrollTop += distance;
}

/**
 * What to bring in for the selected result, in the list's `section`: its
 * card, or, when it has not drawn the card (a collapsed group's member), the
 * group that holds it. Null when the list draws neither.
 */
export function poiResultListRevealTarget(
  section: HTMLElement,
  selectedPoiId: string | undefined,
  items: readonly ListedEntry[],
): HTMLElement | null {
  const cards = Array.from(
    section.querySelectorAll<HTMLElement>("[data-poi-id]"),
  );
  const group = items.find(
    (entry): entry is ListedGroup =>
      isPOIResultListGroup(entry) &&
      entry.items.some((item) => item.poi.id === selectedPoiId),
  );
  return (
    cards.find((card) => card.dataset.poiId === selectedPoiId) ??
    Array.from(
      section.querySelectorAll<HTMLElement>("[data-result-group]"),
    ).find((entry) => entry.dataset.resultGroup === group?.id) ??
    null
  );
}

/**
 * Bring `target` into view, and again once its action row has opened: a
 * selected card opens its action row as it animates, so it is only its full
 * height once that ends, and a card tapped near the bottom would open its
 * actions out of sight. Returns what stops listening for that end.
 */
export function revealPOIResult(target: HTMLElement) {
  revealWithin(target);
  const reveal = (event: AnimationEvent) => {
    if (event.target instanceof Node && target.contains(event.target))
      revealWithin(target);
  };
  target.addEventListener("animationend", reveal, { once: true });
  return () => target.removeEventListener("animationend", reveal);
}

/**
 * The list's section, before a caller's class. `kozmos-poi-result-list`
 * keeps the grip's clearance above the first result when the list is the top
 * of AdaptiveMapShell's sheet (owned CSS); it adds nothing anywhere else.
 */
export const POI_RESULT_LIST_CLASS = "kozmos-poi-result-list min-w-0";
/** The count, said politely, unseen. */
export const POI_RESULT_LIST_COUNT_CLASS = "sr-only";
export const POI_RESULT_LIST_HEADER_CLASS = "mb-3";
export const POI_RESULT_LIST_ITEMS_CLASS =
  "m-0 flex list-none flex-col gap-3 p-0";

/**
 * The empty slot's box. Pad a string; never pad a component: EmptyState
 * pads itself, and the two together made a one-line no-result into a 222px
 * box.
 */
export const poiResultListEmptyClasses = (padded: boolean) => [
  "kozmos-muted-text rounded-container border border-dashed border-border bg-muted/40 text-center text-sm",
  padded && "p-6",
];
