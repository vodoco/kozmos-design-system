/**
 * NavigationAnnouncer's recipe: the assertive live region that reads each
 * new wayfinding instruction, for every framework that draws one. React's
 * `NavigationAnnouncer` and Vue's `KozmosNavigationAnnouncer` draw from it,
 * each under a touch DensityScope (decision 89). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** The region: drawn for assistive technology only. */
export const NAVIGATION_ANNOUNCER_CLASS = "sr-only";

/**
 * What the region says next, from the message and whether guidance is
 * active, and the last thing it said: a message is said once, while it is
 * active, and the region empties when guidance stops or has no message, so
 * the same message, active again, is said again. `announce` is the message
 * to report (`A11y` `navigation_announced`), or null when nothing new is
 * said.
 */
export function nextNavigationAnnouncement(
  message: string,
  isActive: boolean,
  last: string,
): { text: string; announce: string | null } {
  if (!isActive || !message) return { text: "", announce: null };
  if (last === message) return { text: message, announce: null };
  return { text: message, announce: message };
}
