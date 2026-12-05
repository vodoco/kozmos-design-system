---
"@kozmos-ds/product-contracts": minor
"@kozmos-ds/react": patch
---

Three types the SDK parts take move into `@kozmos-ds/product-contracts`, so `@kozmos-ds/vue`'s SDK parts name the same types as React's (Vue SDK S0): `PanelDetent` (where AdaptiveMapShell's bottom sheet can rest), `AIMessageStatus` (AIMessage's `status`) and `AIVoiceState` (AIInputBar's `voiceState`). Each is declared as React declared it, doc comments included, and the contracts gain no runtime export. They are the web's own for now (`contracts:parity:check` names them in its web-only list): SwiftUI and Compose declare their detent beside the shell, and have no AIMessage or AIInputBar yet.

`@kozmos-ds/react` re-exports all three by the same names, so a product's imports do not change: its `dist/index.d.ts`, `index.d.mts` and `index.d.cts` now import the three from `@kozmos-ds/product-contracts` (already a dependency) where they declared them, and nothing else in them changes.
