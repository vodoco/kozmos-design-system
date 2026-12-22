---
"@kozmos-ds/react": minor
---

**Breaking default:** AdaptiveMapShell's side panel opens at the start, no longer at the end (decision 297): the left in English, the right in a right-to-left page, as Pointr's web SDK opens its search, results and place details. To keep the panel where it was, pass `panelPlacement="end"`. An app that already passes `panelPlacement` sees no change, and neither does a bottom sheet, which spans the map. What the shell places against the panel changes sides with it: the `controls` column stands at the end beside a side panel, as it does over a sheet, and the camera's padding for the panel moves to the start's edge. With two regions around a vertical hinge, the panel takes the start one. The top start is now the panel's, so the Exit building recipe goes to `controlsTopEnd`, above the map's information, and the search goes inside the panel.
