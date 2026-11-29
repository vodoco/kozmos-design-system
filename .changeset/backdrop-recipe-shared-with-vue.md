---
"@kozmos-ds/react": patch
---

Backdrop draws from a shared recipe (`src/recipes/backdrop.ts`): its classes and its cut-out, which `@kozmos-ds/vue`'s native `KozmosBackdrop` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
