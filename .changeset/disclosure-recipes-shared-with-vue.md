---
"@kozmos-ds/react": patch
---

Accordion's, Tabs', Stepper's and Pagination's classes, Tabs' scrolling track and the dots' position move into the package's shared `recipes` module (Accordion's root, item, header, trigger, label, chevron, spinner, content and body classes in both forms; Tabs' list, tab, icon and panel classes, `revealTab` and the list's watch, `watchTabsList`; Stepper's steps, connectors and dots, and `stepperDots`; Pagination's landmark, list, item, link, Previous, Next and ellipsis classes), which `@kozmos-ds/vue` builds its own Accordion, Tabs, Stepper and Pagination from, so the two draw the same element and scroll the same track (wave V3, disclosure). Nothing changes for a product: every export is as before, `dist/index.d.ts`, `index.d.mts`, `index.d.cts` and `style.css` are byte-identical to main's, and the parts' tests pass unchanged. The published files gain `dist/esm/recipes/accordion.mjs`, `pagination.mjs`, `stepper.mjs` and `tabs.mjs`.
