---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

A left or right Drawer never covers the whole page. At least 48 of the page stays beside it, at every width, density and text size, and a press there closes it, unless your `onInteractOutside` keeps it open. On a phone 360 wide the drawer is 312; it was 360, with nothing to press beside it.

It is a `max-width`, so it also holds a `w-*` class or an inline `width` of your own on a narrow window, and takes nothing from a wider drawer on a wide one. A `max-w-*` class of your own replaces it. Top and bottom drawers, BottomSheet and an inline drawer are as they were.
