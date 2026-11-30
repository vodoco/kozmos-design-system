---
"@kozmos-ds/react": patch
---

RadioGroupItem calls an app's `onKeyDown` (GAP-296): Radix's item set its own handler over it, so it was never called. The app's handler now runs first; then Enter is prevented and the arrows move focus and choose, as before, unless the app prevented the key. The radio's element and attributes are as before.
