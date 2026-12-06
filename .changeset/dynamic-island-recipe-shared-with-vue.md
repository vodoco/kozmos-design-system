---
"@kozmos-ds/react": patch
---

DynamicIsland's shared recipe (`src/recipes/dynamic-island.ts`) writes each state's size as CSS lengths (`"240px"` for `240`), so `@kozmos-ds/vue`'s native `KozmosDynamicIsland`, which draws from it, writes what React writes. Nothing changes for a product: React renders the same `style`, and `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the GAP-293 fix's (cmp).
