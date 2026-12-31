---
"@kozmos-ds/react": minor
"@kozmos-ds/product-contracts": minor
"@kozmos-ds/styles": patch
---

A phone on its side, a tablet and a wide window: the map's parts fit the screen they are on.

- **A category's name takes its tile's whole width** before it breaks. The tile kept 4 empty at each side, so "Accessibility" broke in two beside a tablet's map. A name in a CategoryTile can now stand on one line where it took two, and its row is then 14 shorter. Names still stand 8 apart in BrowseCategoriesPanel.
- **AdaptiveMapShell says what screen it is on.** `onLayoutChange` reports `screen`: `"phone"`, `"tablet"` or `"desktop"`, by the shell's own box, and the same value is on its element as `data-map-screen`. A phone is under 600 wide, or under 480 tall and under 1024 wide, so one on its side is a phone while its panel stands beside the map. If you decide by `presentation` alone what a phone's map leaves out, such as Exit building or a language switcher, add `screen !== "phone"`. `MapScreen` is the type. An object of yours typed `AdaptiveMapLayoutSnapshot`, in a test for example, now needs `screen`.
- **MapAttribution draws the logo alone on a phone on its side**, as it does on one held upright. Where the credits' only other place is your information panel, show its button there too, or set `showCredits`. A map 600 to 1023 wide and under 480 tall is read as a phone wherever it stands, on a page too.
- **A phone on its side has its panel beside the map from 600 wide**, where AdaptiveMapShell drew a sheet over half of a 375 tall screen until 720. A side panel is at least 312 wide while the map keeps half the width: on a map 720 to 742 wide it is up to 10 wider than it was. `panelPresentation="bottom"` still asks for a sheet at any size; if you ask for one while a route is set up, previewed or walked, take it away, and that panel stands beside a wide map as browse and a place's details do.
- **MapInfo stands beside the map from 704 wide**, where it covered the whole page until 1104: on a tablet either way up, on a folding phone open and on its side, and on a phone on its side. The map keeps at least 320, and AdaptiveMapShell lays itself out in the width it is left, so on a map 704 to 1103 wide its own panel is a sheet while the information is open. There the information is not modal: the map keeps working beside it.
- **A notice in MapStatusPill takes one line where the map has room for it.** It broke at 256 at every width; it now grows to 416 (26rem) before it breaks, or to the gap between AdaptiveMapShell's bottom corners where that is less, as on an upright phone, which looks as it did.
- **Back and Start are in view without a drag on a short screen.** In AdaptiveMapShell's panel, RoutePreviewPanel's buttons and RouteSetupPanel's Continue stay at the panel's edge while the part is taller than the panel, and the rest scrolls under them. RouteSetupPanel's Continue now sits in a `div` of its own.
