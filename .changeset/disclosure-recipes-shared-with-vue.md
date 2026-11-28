---
"@kozmos-ds/react": patch
---

Accordion's and Tabs' classes, and Tabs' scrolling track, move into the package's shared `recipes` module (Accordion's root, item, header, trigger, label, chevron, spinner, content and body classes in both forms; Tabs' list, tab, icon and panel classes, `revealTab` and the list's watch, `watchTabsList`), which `@kozmos-ds/vue` builds its own Accordion and Tabs from, so the two draw the same element and scroll the same track (wave V3, disclosure). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/accordion.mjs` and `tabs.mjs`.
