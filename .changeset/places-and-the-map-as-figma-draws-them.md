---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Places and the map look as Figma draws them, and as the phones' own do. SaveLocationCard gains four props for its words, and FloorSelector's stepper is deprecated. Five to look for in your own screens:

- **At the top of the map shell's panel, a close is in the panel's corner.** POIDetailPanel in its `sheet` presentation, and a hosted RouteSetupPanel and RouteSummary, start at the panel's very top: the button is 8 from the top and the side and the words 16 down. On a sheet the button is beside the grip, not under it. It holds for a part that is first in the panel, under no `panelHeader`; anywhere else the parts are as they were. RouteSetupPanel and RouteSummary measure from the 16 you give their sides. On a card under 352 wide, three buttons stand under the grip and the name comes down level with them.
- **The map shell's panel has a corner of 24.** It was 20.
- **A place's other buttons are black on a subtle edge, not grey.** Go is the one coloured button. This holds for POIDetailPanel's header and actions, a result's actions, the gallery's arrows, RouteSetupPanel's close and SaveLocationCard's Remove Location, which were blue, and a Button with `variant="outline" emotion="neutral"` in POICard's `actions`. Your neutral Buttons elsewhere are as they were.
- **A pin's name is outlined words.** `externalLabel` was drawn on a white pill with an edge and a shadow. It is 12 medium on one line, outlined in the background colour, as the map's own names are.
- **POICard is as tall as Figma's.** Its picture is 140, not 192, its words and actions are 16 from the edges, not 24, and its subtitle is regular. The name's letters are no longer drawn closer.

FloorSelector's `compact-stepper` is deprecated, with `previousFloorLabel` and `nextFloorLabel`: use `variant="collapsible"`. It draws as it did.

SaveLocationCard takes `saveLabel`, `removeLabel`, `routeLabel` and `editNoteLabel`, which keep the English words when they are left out.

The rest are smaller:

- FloorSelector's lists draw their levels in black, not the theme's colour, 4 apart; under the pointer a level is on the hover grey, where its words turned a darker blue. The level tile no longer stands 2 lower than its box where it is a page's own child.
- MapAttribution's credits are 11 on a line of 14, not 10 on 12.
- A place's card leaves 16 under whatever is last. It left 8 under a message, 24 under pictures, and 20 more under a restriction, services or pictures when `details` held no section. Pictures are 20 from the section after them, as sections are from each other, not 28.
- MapInfoPanel's credits are 8 apart. They touched, and each may be a link.
- RouteSetupPanel's close has an X of 20, as POIDetailPanel's, not 24.
- MapControlsGroup keeps its controls at the end, whatever their widths.
- Opening hours have a chevron of 16 at the end of their row, which turns as they open, not the browser's triangle at the start. In Safari the row is 44 tall, as elsewhere; it was 68.
- CategoryField's default count says "1 place", not "1 places".
- SaveLocationCard's title is drawn with the letters' own spacing.
- Right to left, CategoryField's room at its sides, CategoryTile's count and POICard's words mirror.
- In Windows' high contrast mode a pin's name stands on the system's background, and a disabled one is the system's grey.
