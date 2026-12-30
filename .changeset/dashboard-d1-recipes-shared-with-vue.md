---
"@kozmos-ds/react": patch
---

BrandLoader's, PropertyField's, RatingEditor's, KeyValueList's and OpeningHoursEditor's framework-free rules move into modules beside them, `src/dashboard/recipes`, which `@kozmos-ds/vue/dashboard` builds its own five from, so the two run one implementation: how the page is covered and given back, a rating checked and written out, a value carried into another type, a week's hours read and stepped. Nothing changes for a product: every export of `@kozmos-ds/react/dashboard` is as before, `dist/dashboard/index.d.ts` and the main entry's `dist/index.d.ts`, `kozmos-react.mjs`, `style.css` and `dashboard.css` are byte-identical to the build before the move (cmp), and the modules' tests pass unchanged. The published files gain five modules under `dist/esm/dashboard/recipes/`.
