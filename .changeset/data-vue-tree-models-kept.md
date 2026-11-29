---
---

No package release: a note for `@kozmos-ds/vue`'s next prerelease, which is versioned by hand. Vue's native `KozmosTree` keeps the bridge's models by their names: `v-model:selected-id` (React's `selectedId` with `onSelectionChange`, the chosen row's id) and `v-model:expanded-ids` (React's `expandedIds` with `onExpandedChange`), each emitted just before React's `@selection-change` and `@expanded-change`, which stay, beside `v-model:selected-ids`. `KozmosTable`'s `v-model:selected-ids` is the bridge's too.
