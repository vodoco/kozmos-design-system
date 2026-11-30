---
"@kozmos-ds/react": patch
---

PaginationEllipsis is read as "More pages" (GAP-305): the whole ellipsis was `aria-hidden`, which hid the words meant for a screen reader with the mark. Now only the mark is hidden.
