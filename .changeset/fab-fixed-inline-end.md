---
"@kozmos-ds/react": patch
---

A FloatingActionButton with `placement="fixed"` sits at the inline end (`end-6`), so it moves to the left in a right-to-left layout (GAP-308): it was drawn at `right-6`, a physical side.
