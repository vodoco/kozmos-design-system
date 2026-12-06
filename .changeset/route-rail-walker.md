---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
"@kozmos-ds/icons": minor
---

RouteProgressRail's route mode follows decision 237: only the next waypoint draws its symbol, on the bar; the rest
ahead are points and a passed one is gone; the bar is 4 tall and ends in plain dots; and the visitor is a marker in the
theme's primary fill drawn over them all. The marker is a walking figure whose walk cycle turns only while the position
moves and `motion` is `"directional"` (still with `motion="none"`, the default, and under reduced motion), or, with the new `traveller="wheelchair"`, the Accessible Icon's wheelchair, which
never animates. Icons adds `WalkCycle1` to `WalkCycle8` and `WheelchairAccessible`.
