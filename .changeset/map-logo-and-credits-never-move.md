---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

AdaptiveMapShell's logo and credits never move (decision 296). They stand at the bottom of the map, or just above the sheet and move with it, and a status, a toast or a route notice in the `status` slot is drawn over them instead of raising them. A press on it is its own, on touch too, where credits with a link in them are drawn above the sheet's grip. A keyboard still reaches a credit's link: while its focus is in the credits, the status moves off them. On a narrow map, where the two bottom corners leave the credits no room between them, the corners now stand above the credits' row, where the credits stood above the corners, so a control that never leaves never covers them. `onLayoutChange`'s `occlusions` still lists both, and their `status` and `attribution` rectangles now overlap; the camera's padding is what it was without a status.
