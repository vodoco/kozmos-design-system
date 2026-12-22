---
"@kozmos-ds/react": patch
"@kozmos-ds/tokens": none
---

SearchBar's, AISearchButton's, CategoryTile's, CategoryField's, BrowseCategoriesPanel's and SaveLocationCard's framework-free rules move into the package's shared `recipes` module, which `@kozmos-ds/vue` builds its own six parts from, so the two run one implementation (Vue SDK S3): the bar's classes, when its clear is inert and the row a trailing control shares with it (`recipes/search-row.ts`, which CategoryField's row draws too); the assistant button's ring, disc and mark; the tile's square, counter and label rule for CJK names; the field's classes, name and count words; the panel's header, tiles' box, grid and empty state (`recipes/panel-status-box.ts`, which RoutePreviewPanel draws too); and the saved card's classes and words. One public default changes its form, not its words: `CategoryField`'s `countLabel` defaults to the named function `defaultCategoryFieldCountLabel` from the recipe (`` (count) => `${count} places` ``) where it was the same arrow written inline. Nothing else changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts` and `index.d.cts`, `style.css`, `dashboard.css` and `reset.css` are byte-identical to the base's (cmp), and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/` modules for each.

`@kozmos-ds/tokens` is named with no release: its check data (`src/contrast-contract.json`, which its tarball does not carry) points at AISearchButton's recipe.
