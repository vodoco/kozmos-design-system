/**
 * MapStatusPill's recipe: one map status, a compact pill over the map in
 * one of six tones (decision 39), for every framework that draws one.
 * React's `MapStatusPill` and Vue's `KozmosMapStatusPill` draw from it,
 * each under a touch DensityScope (decision 89); its surface and tones are
 * owned CSS (`styles/owned-map-controls.css`), keyed to `data-tone`. Each
 * framework draws the tone's own mark. Framework-free
 * (`recipes.framework-free.test.ts`).
 */

/** How the pill reads (decision 39). */
export type MapStatusPillToneName =
  | "neutral"
  | "progress"
  | "success"
  | "danger"
  | "warning"
  | "info";

/** How loudly a change is announced: Alert's and Notice's three values. */
export type MapStatusPillLiveName = "off" | "polite" | "assertive";

/**
 * The most a pill should say, in characters of its English source (GAP-338,
 * 1 Dec 2026): three lines of the pill's 12/15 text in the 216pt between a
 * 360pt phone's bottom corners hold about 66, and translations run longer.
 * Past it the pill still draws, clamped to three lines with "…", and the full
 * words are still announced; in development it warns once.
 */
export const MAP_STATUS_PILL_MAX_CHARACTERS = 60;

/**
 * The pill's own classes, while it says something, before a caller's.
 * `kozmos-reset`, as the Button recipe carries it: without it the scoped
 * compiler defaults, nearer by scope, reset the elevation the owned surface
 * rule sets, and the pill cast no shadow.
 */
export const MAP_STATUS_PILL_CLASS = "kozmos-reset kozmos-map-status-pill";
/** The mark's box, 20px, in the tone's colour, never announced. */
export const MAP_STATUS_PILL_MARK_CLASS =
  "kozmos-reset kozmos-map-status-pill-mark";
/** The words, 12/15, three lines at most. */
export const MAP_STATUS_PILL_WORDS_CLASS =
  "kozmos-reset kozmos-map-status-pill-words";

/**
 * The live region's role and politeness: `polite`, the default, is
 * `role="status"`, read when the screen reader next pauses; `assertive`
 * `role="alert"`; `off` announces nothing. The politeness is said as well as
 * implied by the role: an open Select or Menu hides every box not marked
 * aria-live (GAP-193).
 */
export function mapStatusPillLive(live: MapStatusPillLiveName): {
  role: "status" | "alert" | undefined;
  "aria-live": "polite" | "assertive" | undefined;
} {
  return live === "off"
    ? { role: undefined, "aria-live": undefined }
    : { role: live === "assertive" ? "alert" : "status", "aria-live": live };
}

/** What development warns, once, for words past the most a pill should say. */
export const mapStatusPillTooLong = (length: number): string =>
  `Kozmos MapStatusPill: ${length} characters is more than the ${MAP_STATUS_PILL_MAX_CHARACTERS} a status should say; it is cut to three lines on screen.`;
