---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

POIDetailPanel's Go keeps its label and the travel estimate on one line, "Go · 1 min · 45 m", on one baseline, and
is as tall as Share beside it (decision 242, GAP-353): it stacked the estimate under its label and stood 56px tall.
Every button in the action strip is one height; a label that wraps makes its neighbours as tall. An estimate that
arrives after Go was drawn without one grows Go from its label's width to the pair's on the standard motion, at
once under reduced motion; a place opened with its estimate known draws it at once. Where the strip has no room for
Go on one line with its estimate, the estimate gives way before the label wraps (Go keeps the strip's width, its
label alone in it), and comes back when there is room. Go's accessible name says the estimate either way, now with
a pause between its parts: "Go, 1 min, 45 m" (it was "Go 1 min 45 m"), and "Go, 12 min, 400 m, Includes security
(about 8 min)" with a breakdown. No API changes.
