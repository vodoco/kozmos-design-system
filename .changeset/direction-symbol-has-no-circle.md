---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

A direction's symbol has no circle behind it. In RouteSummary's estimate layout the transport icon, and in DirectionStep the arrow, are drawn straight on the card, 24 in the theme's primary colour. The words beside them start 8 nearer. No card changes height, and no prop changes.

**RouteSummary draws an `svg` in `transportModeIcon` at 24, whatever size class it has.** An icon you pass at `h-5 w-5` grows from 20 to 24, so pass it with no size of its own. A background you gave the icon to show on the grey circle now shows on the card.
