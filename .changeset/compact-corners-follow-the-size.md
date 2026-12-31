---
"@kozmos-ds/tokens": minor
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

In compact density, a button's corner follows its size. On touch, the default, every corner is 16 as it was, and SDK parts, which stay touch at any density, do not change.

- **IconButton** has 10, 12 and 14 on its 28, 32 and 40. **Button**, **ToggleButton** and **SplitButton** have 12 on 32 and 14 on 40, and keep 16 on 48. At 16, a 32 one had round ends.
- **A close** is 32 with a corner of 12, so it is 12 from the top and the side of its card, where it was 14, and the title is level with it. Dialog keeps its height; the header of a Drawer, a BottomSheet or a TourStep is 2 shorter.
- **SegmentedControl** at `sm` has a track of 14 and segments of 10. Its corners are the control role's now, at any density, where they were written as 16 and 12: they look the same unless your product sets that role, and then they follow it as a button's do.
- The 24 buttons in a Notice and a Toast have 8.
- At a reader's larger text, a title is level with the close beside it. At twice the size a TourStep's was 8 higher and the others' 4 lower.
- The corners are the density's tokens, `--density-control-radius-share-*` and `--density-icon-control-radius-share-*`, each a share of `--semantics-radius-control`, so a product that sets that role still sets every button's corner with it.
