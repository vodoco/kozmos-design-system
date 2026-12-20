---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

AdaptiveMapShell no longer cuts the shadows of what floats in its top bar and controls column (GAP-334). Each was a scroll box exactly the size of what it held, so a map control's shadow was cut to a hard square at the control's edge (the information button in the map's corner showed grey square corners behind its rounded ones), as were the floor selector's and a search bar's. Each box now has room round it for the shadows' reach (`.kozmos-map-shell-room`, read from the floating, overlay and map-control elevation tokens), taken back with negative margins, as MapOverlay's stack has had since GAP-082, so nothing moves; the room takes presses only while the box scrolls. The controls column's `region` landmark is now the box's child, the size of what it holds. MapOverlay's scroll mark moves to a shared hook, unchanged. FloorSelector's horizontal list no longer cuts the chosen level's raised shadow 2px short below: it scrolls in a box of its own inside its surface (`.kozmos-floor-list-scroller`), padded by the shadow's reach, so the surface and the levels keep their size and place. No API changes.
