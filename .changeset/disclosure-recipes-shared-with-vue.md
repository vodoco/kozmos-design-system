---
"@kozmos-ds/react": patch
---

Accordion's classes move into the package's shared `recipes` module (the root's, item's, header's, trigger's, label's, chevron's, spinner's, content's and body's, in both forms), which `@kozmos-ds/vue` builds its own Accordion from, so the two draw the same element (wave V3, disclosure). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/accordion.mjs`.
