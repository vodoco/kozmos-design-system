/**
 * Tabs' recipe: the classes its list, triggers, their icons and panels are
 * drawn with, and the list's scrolling track (GAP-254, decision 182), for
 * every framework that draws one. React's `Tabs` parts build their elements
 * from it, and so do Vue's `KozmosTabs` parts. Framework-free
 * (`recipes.framework-free.test.ts`): the track reads and scrolls the DOM
 * alone.
 */

import { ownBox } from "./kiosk";
import { motionReduced } from "./reduced-motion";

/**
 * The list. A tab with an icon stacks it over its words (GAP-152). Then
 * every tab in the list takes the stacked height, so the raised segment
 * fills the track whichever tab is active, and a tab of words alone centres
 * them (the tabs stretch, flex's default); a list of words alone stays 40
 * with its tabs centred. Both rules are in :where(), so a caller's own
 * height or alignment class wins over them. kozmos-tabs-list (owned CSS)
 * keeps the track inside its space and centres the tabs, and scrolls a list
 * wider than it. Under 640 it makes the list a block that fills its space,
 * its tabs one width; beside something else it still hugs them.
 */
export const TABS_LIST_CLASS =
  "kozmos-tabs-list inline-flex rounded-control bg-muted p-1 text-muted-foreground [:where(&:not(:has([data-slot=tabs-trigger-icon])))]:h-10 [:where(&:not(:has([data-slot=tabs-trigger-icon])))]:items-center";

/** A tab, before the app's class. */
export const TABS_TRIGGER_CLASS =
  "kozmos-tap-target inline-flex items-center justify-center whitespace-nowrap rounded-[calc(var(--semantics-radius-control)_*_1px_-_4px)] px-3 py-1.5 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:text-[color:var(--primitives-colors-foreground-500)] aria-selected:bg-background aria-selected:text-foreground aria-selected:shadow-raised";

/** A tab with an icon: the icon over its words, 4 apart. */
export const TABS_TRIGGER_WITH_ICON_CLASS = "flex-col gap-1";

/** The icon's box over a tab's words: 20 square, hidden from assistive technology. */
export const TABS_TRIGGER_ICON_CLASS =
  "flex h-5 w-5 shrink-0 items-center justify-center [&>svg]:h-5 [&>svg]:w-5";

/** The icon's box's `data-slot`, which the list's height rules look for. */
export const TABS_TRIGGER_ICON_SLOT = "tabs-trigger-icon";

/** A panel, before the app's class. */
export const TABS_CONTENT_CLASS =
  "mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2";

const ACTIVE_TAB = '[role="tab"][data-state="active"]';

/**
 * Scrolls a list that is wider than its track (GAP-254, decision 182) so a
 * tab is inside it, by the least distance ("nearest"): a tab already in view
 * leaves the list where it is. Only the list scrolls, never the page, and
 * the track's scroll-padding stays between the tab and its edge. The offset
 * is physical, so it holds right to left, where scrollLeft runs negative.
 */
export function revealTab(list: HTMLElement, tab: Element, animate: boolean) {
  if (list.scrollWidth <= list.clientWidth) return;
  const style = getComputedStyle(list);
  const frame = ownBox(list);
  const start = frame.left + list.clientLeft;
  const left = start + (parseFloat(style.scrollPaddingLeft) || 0);
  const right =
    start + list.clientWidth - (parseFloat(style.scrollPaddingRight) || 0);
  const box = ownBox(tab);
  // Past the start edge, the start goes to it; past the end edge, the end,
  // unless that would push the start out: a tab wider than the track shows
  // its start.
  const toLeft = box.left - left;
  const toRight = box.right - right;
  let distance = 0;
  if (style.direction === "rtl") {
    if (toRight > 0) distance = toRight;
    else if (toLeft < 0) distance = Math.max(toLeft, toRight);
  } else if (toLeft < 0) distance = toLeft;
  else if (toRight > 0) distance = Math.min(toRight, toLeft);
  // Whole pixels, rounded outwards: WebKit keeps scrollLeft whole, and a
  // fraction left behind would leave the tab's edge just out of view.
  if (Math.abs(distance) < 0.05) return;
  distance = distance > 0 ? Math.ceil(distance) : Math.floor(distance);
  const reduced = !animate || motionReduced(list);
  const to = list.scrollLeft + distance;
  if (typeof list.scrollTo === "function")
    list.scrollTo({ left: to, behavior: reduced ? "auto" : "smooth" });
  else list.scrollLeft = to;
}

/**
 * Watches a tab list once it is drawn, and returns what stops it. A list
 * wider than its space is marked data-scrollable, and its owned CSS makes
 * the track a scrollport; one that fits is left as it was. The selected tab
 * is in view when the list is first shown or starts to overflow, at once,
 * and again, animated unless motion is reduced, whenever the selection
 * moves. The list watches its tabs' state rather than the root's value, so
 * it holds under any Tabs root, controlled or not. A list first laid out at
 * no width (in a closed sheet, say) is measured when it gets one.
 */
export function watchTabsList(list: HTMLElement): () => void {
  const reveal = (animate: boolean) => {
    const tab = list.querySelector(ACTIVE_TAB);
    if (tab) revealTab(list, tab, animate);
  };
  const measure = () => {
    if (list.clientWidth === 0) return;
    const overflows = list.scrollWidth > list.clientWidth;
    if (overflows === list.hasAttribute("data-scrollable")) return;
    if (overflows) {
      list.setAttribute("data-scrollable", "");
      reveal(false);
    } else list.removeAttribute("data-scrollable");
  };
  measure();
  // The list's own size, and each tab's: a tab's words can change, or
  // its font arrive, while the list stays as wide as its space.
  const resize =
    typeof ResizeObserver === "function" ? new ResizeObserver(measure) : null;
  const observeTabs = () => {
    if (!resize) return;
    resize.disconnect();
    resize.observe(list);
    for (const child of Array.from(list.children)) resize.observe(child);
  };
  observeTabs();
  const changes =
    typeof MutationObserver === "function"
      ? new MutationObserver((records) => {
          if (records.some((record) => record.type === "childList")) {
            observeTabs();
            measure();
          }
          if (
            records.some(
              (record) =>
                record.type === "attributes" &&
                record.target instanceof Element &&
                record.target.matches(ACTIVE_TAB),
            )
          )
            reveal(true);
        })
      : null;
  changes?.observe(list, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-state"],
  });
  return () => {
    resize?.disconnect();
    changes?.disconnect();
  };
}

/**
 * Focus moving to a tab out of view brings it in, as the browser's own
 * focus scroll would, without moving the page (a tab focused with
 * preventScroll included): the list's focus listener, after the app's.
 */
export function revealFocusedTab(list: HTMLElement | null, target: unknown) {
  if (list && target instanceof Element && target !== list)
    revealTab(list, target, true);
}
