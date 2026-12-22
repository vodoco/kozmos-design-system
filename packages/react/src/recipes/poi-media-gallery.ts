/**
 * POIMediaGallery's recipe: the index it holds, how it lines its strip up,
 * which photo a scroll lands on and what a key asks for, and its classes, for
 * every framework that draws one. React's `POIMediaGallery` and Vue's
 * `KozmosPOIMediaGallery` draw from it. Framework-free
 * (`recipes.framework-free.test.ts`): it reads the strip's DOM, as both
 * frameworks' galleries do once they are drawn.
 */

/** An index held to the photos there are: whole, and 0 when there are none. */
export const poiMediaBoundedIndex = (index: number, length: number) =>
  Math.min(
    Math.max(Number.isFinite(index) ? Math.trunc(index) : 0, 0),
    Math.max(length - 1, 0),
  );

/** Scroll only the gallery, never its enclosing detail panel or document. */
export function alignPOIMediaImage(list: HTMLElement | null, index: number) {
  const item = list?.children[index];
  if (!list || !item) return;
  const viewport = list.getBoundingClientRect();
  const image = item.getBoundingClientRect();
  const rtl = getComputedStyle(list).direction === "rtl";
  const delta = rtl ? image.right - viewport.right : image.left - viewport.left;
  // The owned scrollport has scroll-behavior:auto. No forced motion, including
  // under reduced motion. At the last image the browser clamps to its scroll range.
  if (Math.abs(delta) > 1) list.scrollBy?.({ left: delta, behavior: "auto" });
}

/**
 * The photo a scroll left nearest the strip's leading edge (its right, right
 * to left): the one shown.
 */
export function nearestPOIMediaImage(list: HTMLElement) {
  const bounds = list.getBoundingClientRect();
  const rtl = getComputedStyle(list).direction === "rtl";
  let nearest = 0;
  let distance = Infinity;
  Array.from(list.children).forEach((item, index) => {
    const rect = item.getBoundingClientRect();
    const next = Math.abs(
      rtl ? bounds.right - rect.right : rect.left - bounds.left,
    );
    if (next < distance) {
      nearest = index;
      distance = next;
    }
  });
  return nearest;
}

/**
 * The index a key on the strip asks for: the arrows step by the strip's
 * direction (ArrowRight goes back, right to left), Home is the first and End
 * the last. Null for any other key, or one with a modifier, or one pressed
 * on something inside the strip, which the gallery leaves alone.
 */
export function poiMediaKeyIndex(
  event: {
    key: string;
    target: EventTarget | null;
    currentTarget: EventTarget | null;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    shiftKey: boolean;
  },
  currentIndex: number,
  length: number,
): number | null {
  if (
    event.target !== event.currentTarget ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey
  )
    return null;
  const rtl =
    getComputedStyle(event.currentTarget as Element).direction === "rtl";
  const offset =
    event.key === "ArrowRight"
      ? rtl
        ? -1
        : 1
      : event.key === "ArrowLeft"
        ? rtl
          ? 1
          : -1
        : 0;
  if (!offset && event.key !== "Home" && event.key !== "End") return null;
  return event.key === "Home"
    ? 0
    : event.key === "End"
      ? length - 1
      : currentIndex + offset;
}

/**
 * Lines the strip up again when it is resized or its writing direction
 * changes (an ancestor's `dir`, `class` or `style`), at the index `latest`
 * gives then. Returns what stops watching.
 */
export function watchPOIMediaStrip(list: HTMLElement, latest: () => number) {
  if (typeof ResizeObserver === "undefined") return () => {};
  let width = list.clientWidth;
  let direction = getComputedStyle(list).direction;
  const observer = new ResizeObserver(() => {
    if (list.clientWidth !== width) {
      width = list.clientWidth;
      alignPOIMediaImage(list, latest());
    }
  });
  observer.observe(list);
  const directionObserver = new MutationObserver(() => {
    const next = getComputedStyle(list).direction;
    if (next !== direction) {
      direction = next;
      alignPOIMediaImage(list, latest());
    }
  });
  for (
    let ancestor: HTMLElement | null = list;
    ancestor;
    ancestor = ancestor.parentElement
  ) {
    directionObserver.observe(ancestor, {
      attributes: true,
      attributeFilter: ["dir", "class", "style"],
    });
  }
  return () => {
    observer.disconnect();
    directionObserver.disconnect();
  };
}

/** A failed photo's name: its own, then the unavailable words. */
export const poiMediaUnavailableName = (
  alt: string | undefined,
  unavailableLabel: string,
) => (alt ? `${alt}: ${unavailableLabel}` : unavailableLabel);

/** The gallery's section, before a caller's class. Owned CSS draws it. */
export const POI_MEDIA_GALLERY_CLASS = "kozmos-reset kozmos-poi-gallery";
export const POI_MEDIA_GALLERY_TOOLBAR_CLASS = "kozmos-poi-gallery-toolbar";
export const POI_MEDIA_GALLERY_POSITION_CLASS =
  "kozmos-reset kozmos-poi-gallery-position";
export const POI_MEDIA_GALLERY_CONTROLS_CLASS = "kozmos-poi-gallery-controls";
export const POI_MEDIA_GALLERY_ARROW_CLASS = "kozmos-poi-gallery-arrow";
export const POI_MEDIA_GALLERY_LIST_CLASS =
  "kozmos-reset kozmos-poi-gallery-list";
export const POI_MEDIA_GALLERY_ITEM_CLASS =
  "kozmos-reset kozmos-poi-gallery-item";
export const POI_MEDIA_GALLERY_IMAGE_CLASS =
  "kozmos-reset kozmos-poi-gallery-image";
export const POI_MEDIA_GALLERY_UNAVAILABLE_CLASS =
  "kozmos-reset kozmos-poi-gallery-unavailable";
