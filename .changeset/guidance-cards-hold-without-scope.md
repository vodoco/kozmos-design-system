---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

Three faults of the guidance parts, none of which moves a card drawn with the whole stylesheet:

- **ManoeuvreCard** keeps its width in a page whose browser or build drops `@scope`. Its instruction row was 16 wide there, a letter to a line, and took the small card's sizes (GAP-582).
- **RouteSummary**, **RouteSetupPanel** and **SaveLocationCard**, straight after another of them, keep the 16 over their first row in such a page (GAP-583).
- **RouteSummary** with `destination` no longer writes the estimate's props (`etaText`, `state`, its labels and its icon) on its element when it is given them too (GAP-584).
