---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

POIDetailPanel's Go says what it waits for after a tap (decision 248, GAP-370). Pointr's SDK waits for a position,
then calculates the route; set `loadingLabel` on Go's action state, `actionStates.navigate`, with `loading`: "Finding
your location…", then "Finding your route…", in the product's own words.

- **`POIActionState.loadingLabel`**, new and optional. While Go loads with it, Go draws the words under its label in
  its travel estimate's place and type, and keeps the 56px its estimate gives it. Without it a loading Go draws its
  estimate as before.
- **A loading action's spinner takes its icon's place**: Go's arrow and a host action's icon are no longer drawn
  beside it.
- **A screen reader hears the words** in the action's name, after its label ("Go Finding your location…"), and each
  phase politely from the status region the action keeps mounted, without moving focus. Any action takes
  `loadingLabel` and says it; only Go draws it.
- The stylesheet carries `.kozmos-poi-action-wait`, the visually hidden words in that status region.
