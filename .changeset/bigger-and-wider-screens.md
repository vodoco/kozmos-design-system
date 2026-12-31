---
"@kozmos-ds/react": minor
"@kozmos-ds/product-contracts": minor
"@kozmos-ds/styles": patch
---

A phone on its side, a tablet and a wide window: the map's parts fit the screen they are on.

- **A category's name takes its tile's whole width** before it breaks. The tile kept 4 empty at each side, so "Accessibility" broke in two beside a tablet's map. A name in a CategoryTile can now stand on one line where it took two, and its row is then 14 shorter. Names still stand 8 apart in BrowseCategoriesPanel.
- **AdaptiveMapShell says what screen it is on.** `onLayoutChange` reports `screen`: `"phone"`, `"tablet"` or `"desktop"`, by the shell's own box, and the same value is on its element as `data-map-screen`. A phone is under 600 wide, or under 480 tall and under 1024 wide, so one on its side is a phone while its panel stands beside the map. If you decide by `presentation` alone what a phone's map leaves out, such as Exit building or a language switcher, add `screen !== "phone"`. `MapScreen` is the type. An object of yours typed `AdaptiveMapLayoutSnapshot`, in a test for example, now needs `screen`.
- **MapAttribution draws the logo alone on a phone on its side**, as it does on one held upright. Where the credits' only other place is your information panel, show its button there too, or set `showCredits`. A map 600 to 1023 wide and under 480 tall is read as a phone wherever it stands, on a page too.
