/**
 * A category's colours, as its tile, its chip and its pin wear them: the
 * accent draws the icon, the strokes and the label; the fill fills a count
 * pill or counter, with the ink that reads on it. The taxonomy's eight
 * quick-access colours are the `--semantics-category-accent-*`, `-fill-*` and
 * `-on-fill-*` variables; `pnpm tokens:contrast:check` holds each fill's ink
 * to 4.5:1.
 */
export interface CategoryTint {
  accent: string;
  fill: string;
  onFill: string;
}

// The tint's drawings, shared with @kozmos-ds/vue's CategoryTile and
// CategoryField: inline styles, in the order React writes them, so both
// frameworks serialise the same `style`.

/** CategoryTile's icon square: the accent, and a 5 % wash when selected. */
export function categoryTileTintStyle(
  tint: CategoryTint | undefined,
  selected: boolean | undefined,
): Record<string, string> | undefined {
  if (!tint) return undefined;
  return {
    "--kozmos-category-tint": tint.accent,
    color: "var(--kozmos-category-tint)",
    ...(selected
      ? {
          borderColor: "var(--kozmos-category-tint)",
          backgroundColor:
            "color-mix(in srgb, var(--kozmos-category-tint) 5%, transparent)",
        }
      : {}),
  };
}

/** CategoryTile's counter: the tint's fill and its ink. */
export function categoryTileCounterStyle(
  tint: CategoryTint | undefined,
): Record<string, string> | undefined {
  return tint ? { backgroundColor: tint.fill, color: tint.onFill } : undefined;
}

/**
 * CategoryField's tint when the product gives none: the accent is the icon
 * and the edge on the surface, theme 600; the count pill is the theme fill
 * with the theme foreground on it, the same in both themes (decision 59).
 */
export const CATEGORY_FIELD_DEFAULT_TINT: CategoryTint = {
  accent: "var(--primitives-colors-theme-600)",
  fill: "var(--components-primary-buttons-themed-button-background-idle)",
  onFill:
    "var(--components-primary-buttons-themed-button-foreground-content-idle)",
};

/** CategoryField's box: the accent's 1-pixel edge and its 12 % wash. */
export function categoryFieldTintStyle(
  tint: CategoryTint,
): Record<string, string> {
  return {
    "--kozmos-category-tint": tint.accent,
    borderColor: "var(--kozmos-category-tint)",
    background:
      "color-mix(in srgb, var(--kozmos-category-tint) 12%, transparent)",
  };
}

/** CategoryField's count pill: the tint's fill and its ink. */
export function categoryFieldCounterStyle(
  tint: CategoryTint,
): Record<string, string> {
  return { background: tint.fill, color: tint.onFill };
}
