---
"@kozmos-ds/react": patch
---

Table's and Tree's classes and rules move into the package's shared `recipes` module (Table's scroller, table, header, body, footer, row, highlight, head, numeric, sort button and arrow, cell, caption and checkbox classes, its default announcement and its selection rules; Tree's tree, scroller, row, row box, disclosure, check, icon, name, meta, actions, section and count classes, and its rows' rules: the rows drawn and their sets, checks and mixed parents, ranges, a collapse's hidden rows, type-ahead, paging and a virtualised tree's offsets), which `@kozmos-ds/vue` builds its own Table and Tree from, so the two draw the same element and keep the same rules (wave V4, data). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts`, `style.css` and `dashboard.css` are byte-identical to the base's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/table.mjs` and `tree.mjs`.
