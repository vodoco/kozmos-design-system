---
"@kozmos-ds/react": patch
---

A virtualised Tree's scroller is out of the Tab order (`tabindex="-1"`), so Tab reaches the tree's first row in every browser (GAP-312): Firefox made the scroller a Tab stop of its own before the rows, where End scrolled the box instead of reaching the last row.
