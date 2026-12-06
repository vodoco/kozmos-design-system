---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
"@kozmos-ds/icons": patch
---

RouteProgressRail's route form, after an audit of decision 237. In forced colours its end dots and points now draw in
`CanvasText`: the route's own rules had outweighed the forced-colours rule, leaving them in the token's grey. With no
position, the waypoints up to the active leg's start now count as passed, so the stairs a visitor took to reach the leg
no longer draw as the next waypoint. The route form no longer measures its width, which only the step form uses. The
docs say what was already true: the walk cycle turns only while the position moves and `motion` is `"directional"`. The
icons' generated header and README name the walk cycle and wheelchair as Kozmos's own glyphs, beside Pointr Maps -
Express's.
