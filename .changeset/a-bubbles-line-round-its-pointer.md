---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

**A popover's, a tooltip's and a tour step's pointer carry the bubble's thin line.** In dark mode, over a page as black as the bubble, the pointer could not be seen: it was only a gap in the bubble's line. `PopoverArrow`, `TooltipContent` and `TourStep` now draw the line down both its sides, in light and dark, at any `width` and `height`. An inverse tooltip has no line, so its pointer has none, and an arrow of your own (`asChild`) is drawn as you give it. If you give a popover another border, give its pointer the same one: set `--kozmos-arrow-edge` on `PopoverContent`. A tour pointer's soft shade no longer falls on its card.
