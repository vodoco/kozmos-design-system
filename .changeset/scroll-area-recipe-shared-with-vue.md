---
"@kozmos-ds/react": patch
---

ScrollArea draws from a shared recipe (`src/recipes/scroll-area.ts`): its outer box's and its viewport's classes, which `@kozmos-ds/vue`'s native `KozmosScrollArea` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
