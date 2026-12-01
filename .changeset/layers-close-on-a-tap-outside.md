---
"@kozmos-ds/react": patch
---

A tap on empty space outside an open Popover, Menu, ContextMenu, Select list, Dialog or Drawer closes it in mobile WebKit, outside React's root as inside it (GAP-315). Radix closes a layer on the click that follows a touch press outside, and iOS Safari fires that click only on an element with a click listener on it or an ancestor below the document: while a layer is open, the page's root element now holds one listener that does nothing, so every tap fires its click and the layer closes as Radix intends (still preventable through `onPointerDownOutside` and `onInteractOutside`). The listener goes when the last layer closes.
