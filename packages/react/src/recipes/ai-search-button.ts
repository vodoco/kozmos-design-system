/**
 * AISearchButton's recipe: the 48 circle whose gradient ring is a band two
 * and a half wide round a white disc, with a 16 icon, for every framework
 * that draws one. React's `AISearchButton` and Vue's `KozmosAISearchButton`
 * draw it, each under a touch DensityScope (decision 89), with the mark
 * `stars-01` of the Pointr Icon Library, imported by itself: reaching it
 * through the icon registry would carry every icon. The ring's colours and
 * its band, cut out by a radial mask, are owned CSS
 * (`.kozmos-ai-search-ring`). Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/**
 * The button. overflow-clip: the ring turns as a square whose corners are
 * round, and layout counts the turned square, 68 wide at 45 degrees, so a
 * button at the end of a row widened the page for part of every turn.
 * Clipped to the button it draws the same; the focus ring is a shadow and
 * is not clipped.
 */
export const AI_SEARCH_BUTTON_CLASS =
  "kozmos-reset kozmos-ai-search group relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-clip rounded-pill bg-transparent p-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed";
/**
 * The disc, drawn first with the ring over it: the band is cut out of the
 * ring by a mask, and the disc is inset 2, inside the 2.5 band, so its own
 * edge is covered and never decides where the ring ends. It covers the
 * button, so the button's quiet hover is drawn on it (owned CSS, decision
 * 292).
 */
export const AI_SEARCH_DISC_CLASS =
  "kozmos-ai-search-disc absolute inset-[2px] rounded-pill bg-background transition-colors group-disabled:bg-[var(--semantics-disabled-fill)]";
/** The ring, over the disc. */
export const AI_SEARCH_RING_CLASS = "kozmos-ai-search-ring absolute inset-0";
/** The 16 mark on the disc. */
export const AI_SEARCH_MARK_CLASS =
  "relative h-4 w-4 text-primary group-disabled:text-[color:var(--semantics-disabled-foreground)]";
