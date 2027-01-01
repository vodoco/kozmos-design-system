/**
 * MapHeaderScrim's recipe (decision 283, GAP-243): the blur behind the words
 * at the top of a map, for every framework that draws one. React's
 * `MapHeaderScrim` and Vue's `KozmosMapHeaderScrim` are this class on a box
 * with nothing in it, as tall as it is asked to be; the stylesheet's rule holds
 * the look, which reduced transparency and a browser with no backdrop blur turn
 * into a plain fade. Framework-free (`recipes.framework-free.test.ts`).
 */
export const MAP_HEADER_SCRIM_CLASS = "kozmos-map-header-scrim";
