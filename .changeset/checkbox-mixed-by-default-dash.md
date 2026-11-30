---
"@kozmos-ds/react": patch
---

Checkbox draws its dash whenever it is mixed, held or not: a box made mixed with `defaultChecked="indeterminate"` drew a tick, as its mark followed the `checked` prop alone (GAP-295). A press still checks it, and the tick follows.
