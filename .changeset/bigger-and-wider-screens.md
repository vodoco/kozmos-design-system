---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": patch
---

A phone on its side, a tablet and a wide window: the map's parts fit the screen they are on.

- **A category's name takes its tile's whole width** before it breaks. The tile kept 4 empty at each side, so "Accessibility" broke in two beside a tablet's map. A name in a CategoryTile can now stand on one line where it took two, and its row is then 14 shorter. Names still stand 8 apart in BrowseCategoriesPanel.
