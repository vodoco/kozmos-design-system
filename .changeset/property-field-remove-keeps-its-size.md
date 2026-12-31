---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

PropertyField's remove button keeps its size in a narrow panel (`dashboard.css`). Beside a wide editor it gave its width to it: 42 of its 44 in a panel of 480, and 24 in one of 280, too narrow to touch and with its icon off its middle. The editor takes the room that is left.

`dashboard.css` also loses `.kozmos-key-value-mixed`, which nothing drew.
