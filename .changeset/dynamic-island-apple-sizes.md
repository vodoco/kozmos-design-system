---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

DynamicIsland matches Apple's Live Activity specification (decision 240; GAP-343, GAP-344, GAP-346). Compact is
36.67 tall where it was 44, still 240 wide, and a glyph that starts its leading slot sits (36.67 − 16) / 2 ≈ 10.33
from the round end, concentric with it. Minimal is 36.67 tall and as wide as its content, from 36.67, a circle, to
45, an oval, where it was a 56 circle. Expanded is the window less 11 at each side, at most 408 (371 on a 393
phone), and as tall as its content from 84 to 160, clipped beyond, where it was at most 360 wide and always 160
tall. Four new optional props, `expandedLeading`, `expandedTrailing`, `expandedCenter` and `expandedBottom`, are
ActivityKit's expanded regions: leading and trailing at the ends of a top row, center under them, bottom across the
width; any one given draws them in place of `expandedContent`, which stays the free-form alternative. The island's
size moves only once it has changed state, as its content layers do, so the first state, measured, is drawn still.
