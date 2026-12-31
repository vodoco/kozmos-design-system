---
"@kozmos-ds/react": patch
---

The eight Dashboard modules' framework-free rules move into modules beside them, `src/dashboard/recipes`, which `@kozmos-ds/vue/dashboard` builds its own from, so the two run one implementation: how the page is covered and given back, a rating checked and written out, a value carried into another type, a week's hours read and stepped, which of the toolbar's items fit and where its arrow keys go, which properties a search finds and under what, and an image's file, web address, frame and object URL. Nothing changes for a product: every export of `@kozmos-ds/react/dashboard` is as before, `dist/dashboard/index.d.ts` and the main entry's `dist/index.d.ts`, `kozmos-react.mjs` and `style.css` are byte-identical to the build before the move (cmp), and the modules' tests pass unchanged. The published files gain eight modules under `dist/esm/dashboard/recipes/`.
