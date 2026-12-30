const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

/**
 * Tells `update` whether the reader asks for reduced motion, now and at each
 * change, until the undo it returns. A browser without `matchMedia` is never
 * asked, and says nothing.
 */
export function watchReducedMotion(update: (reduced: boolean) => void) {
  const query = window.matchMedia?.(REDUCED_MOTION);
  if (!query) return;
  const tell = () => update(query.matches);
  tell();
  query.addEventListener?.("change", tell);
  return () => query.removeEventListener?.("change", tell);
}

const SKIPPED = /^(?:SCRIPT|STYLE|LINK|META|TEMPLATE|NOSCRIPT)$/;

/**
 * Makes everything on the page but `keep` inert and busy, as a modal hides
 * the page: each sibling of `keep` and of each of its ancestors up to the
 * body. Returns the undo, which restores what it changed and only that, and
 * gives focus back to what had it when the page took it away.
 */
export function coverPage(keep: Element) {
  const document = keep.ownerDocument;
  const focused = document.activeElement as HTMLElement | null;
  const changed: Array<[Element, string | null]> = [];
  for (
    let node: Element | null = keep;
    node?.parentElement && node !== document.body;
    node = node.parentElement
  ) {
    for (const sibling of Array.from(node.parentElement.children)) {
      if (
        sibling === node ||
        SKIPPED.test(sibling.tagName) ||
        sibling.hasAttribute("inert")
      )
        continue;
      changed.push([sibling, sibling.getAttribute("aria-busy")]);
      sibling.setAttribute("inert", "");
      sibling.setAttribute("aria-busy", "true");
    }
  }
  return () => {
    for (const [element, busy] of changed) {
      element.removeAttribute("inert");
      if (busy === null) element.removeAttribute("aria-busy");
      else element.setAttribute("aria-busy", busy);
    }
    const now = document.activeElement;
    if (
      focused?.isConnected &&
      focused !== now &&
      (now === null || now === document.body)
    )
      focused.focus({ preventScroll: true });
  };
}
