---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

An open POIResultGroup has a header above its members, its name, its count and Hide, which stays at the top of whatever the list scrolls in for as long as the group is in view: a search that finds 250 places of one name is folded from anywhere in them (decision 293). With two groups open the one in view has its header at the top, and the next group's pushes it out. A closed group, and a group with nothing to fold, are drawn as before.

- **New props, both optional:** `name`, the group's name in its header (left out, the first member's), and `resultCountLabel`, the count in the visitor's words (left out, the number of members). A `POIResultList` group entry takes the same two. `hideLabel` is the word on both Hides; a screen reader hears "Hide Starbucks" for the header's.
- **Hide, in the header or at the group's end, goes back to the group:** the list scrolls to it, with the groups below in view, and focus is on its Show more. It scrolls what the list scrolls and nothing further out, jumps when motion is reduced, and waits for `expanded` to change when the product holds it.
- **`--kozmos-poi-result-group-header-top`** (0 by default) is how far down the header sticks, for a product that pins its own search field at the top of the same scroller.
- **A selected result comes into view below the header,** and so does a control the keyboard reaches.

The group clips its corners with `overflow: clip` where it was `overflow: hidden`, which would have held the header inside the group. Under a header, the first member's corner tab has a square top-start corner, as the others have.
