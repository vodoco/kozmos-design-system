---
"@kozmos-ds/react": patch
---

Toast and Toaster draw from a shared recipe (`src/recipes/toast.ts`): their classes, each tone's icon and ink, the announcement type, and `toast()`'s queue, which `@kozmos-ds/vue`'s native `KozmosToast` parts, `KozmosToaster` and `toast()` draw from too (each framework keeps a queue of its own). React's output is byte-identical: the built declarations and `style.css` are unchanged.
