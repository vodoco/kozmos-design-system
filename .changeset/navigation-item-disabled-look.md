---
"@kozmos-ds/react": patch
---

A NavigationItem with `disabled` draws the disabled look, as `state="disabled"` does (GAP-303): the prop made it unusable but never dimmed it, and a rail item both `disabled` and `selected` drew the selected fill and its bar. `navigationItemVisualState` in the `recipes` module takes an optional `disabled`.
