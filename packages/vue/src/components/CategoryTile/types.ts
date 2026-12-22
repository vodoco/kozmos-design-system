/**
 * A category's colours, React's `CategoryTint`: the accent draws the icon,
 * the strokes and the wash; the fill fills the count, with the ink that
 * reads on it. The taxonomy's eight quick-access colours are the
 * `--semantics-category-accent-*`, `-fill-*` and `-on-fill-*` variables.
 */
export interface KozmosCategoryTint {
  accent: string;
  fill: string;
  onFill: string;
}
