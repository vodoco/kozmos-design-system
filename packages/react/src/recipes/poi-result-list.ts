import { COLUMNS_CLASS, type ColumnsLook, columnsStyle } from "./columns";
import { revealWithin } from "./poi-result-scroll";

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
/** Side by side, in a list wide enough for them (`kozmos-result-columns`). */
export const poiResultListItems = (columns: number): ColumnsLook =>
  columns > 1
    ? {
        class: `${COLUMNS_CLASS} kozmos-result-columns`,
        style: columnsStyle(columns),
      }
    : { class: POI_RESULT_LIST_ITEMS_CLASS };

/**
 * The empty slot's box. Pad a string; never pad a component: EmptyState
 * pads itself, and the two together made a one-line no-result into a 222px
 * box.
 */
export const poiResultListEmptyClasses = (padded: boolean) => [
  "kozmos-muted-text rounded-container border border-dashed border-border bg-muted/40 text-center text-sm",
  padded && "p-6",
];
