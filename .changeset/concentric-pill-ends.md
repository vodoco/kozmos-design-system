---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Chip, Badge and Tag draw an icon, counter or remove at a pill's end concentric with the pill's round end (decision
238, GAP-340): each is as far from the end as from the top and bottom, where it sat 8 to 10 further out. A Chip's
leading icon is (height − 16) / 2 from its start and its remove's 24 disc (height − 24) / 2 from its end; a Badge's
leading icon and its counter sit the same way at every size and density, inside the outline's edge too; a Tag's remove
is its vertical padding from its end. Words at an end with none of these keep the size's padding. Right to left, a
Chip's remove no longer sits 2 further out: its margin and padding are logical.
