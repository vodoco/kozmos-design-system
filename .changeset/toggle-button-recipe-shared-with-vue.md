---
"@kozmos-ds/react": patch
---

ToggleButton draws from a shared recipe (`src/recipes/toggle-button.ts`): its classes, its mixed dash's and its reset's, which `@kozmos-ds/vue`'s native `KozmosToggleButton` draws from too. React's output is byte-identical: the built declarations and `style.css` are unchanged.
