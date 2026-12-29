---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

A button in a card's corner is as far from the top as from the side, and the card's corner runs parallel to the button's. Every card with a close, or another button, in its top corner now has a corner of 24, its button 8 from both edges, its title level with the button, and its contents 16 in. One prop changes: RouteSummary's `onEndRoute` is optional in both layouts.

**Dialog and Drawer: your content is 16 in from the edges, not 24.** It is 16 wider, and a dialog or a drawer is shorter by about 24 and 14. A child of yours that reached the edges with `-mx-6` or `-mb-6` needs `-mx-4` or `-mb-4`.

- **Dialog, Drawer and BottomSheet** had a corner of 20. The close was 24 in on a Dialog and 16 in on a Drawer. A BottomSheet's was at the sheet's very edge, its cross out of the middle of its target; its title now sits beside it, so the sheet is 19 shorter. Without a close, a title starts where it does with one.
- **POIDetailPanel** on a card of its own (`inline` and `panel`) had a corner of 16, and its close was 16 in with the name above it. In the map shell's sheet it is as it was.
- **WayfindingCard** had a corner of 20, and **RouteSetupPanel** and **RouteSummary** on a card of their own had their button 16 in or in the middle of the side. Hosted, they are as they were.
- **RouteSummary's estimate layout** draws End only when you pass `onEndRoute`, which is now optional; an app that passes it keeps it. It is a rounded square of 48 in the middle of the card's height, 8 from the top, the foot and the side, and the card is 16 shorter with it. It was a circle of 44 at the top.
- **SaveLocationCard**'s contents are 16 in, not 20, with the note's button in the corner.
- **TourStep** had a corner of 16.
