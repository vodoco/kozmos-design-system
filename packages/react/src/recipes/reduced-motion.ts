/**
 * Whether motion is reduced where `element` draws: under
 * DesignConfigProvider's `data-kozmos-motion="reduced"` mark (GAP-50), or by
 * the system's setting, read in `view`. What scrolls itself (Tabs,
 * POIResultList, AIMessageList) or glides (Backdrop's cut-out) asks this
 * before it animates. Framework-free, so Vue's ports ask it too.
 */
export const motionReduced = (element: Element, view: Window = window) =>
  !!(
    element.closest('[data-kozmos-motion="reduced"]') ||
    view.matchMedia?.("(prefers-reduced-motion: reduce)").matches
  );
