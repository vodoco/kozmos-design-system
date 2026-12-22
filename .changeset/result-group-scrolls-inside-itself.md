---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

An open POIResultGroup scrolls inside itself: Show more turns into Hide, in its place, and the members scroll between the group's top and it, so a search that finds 250 places of one name is folded from anywhere in them (decision 293). There is no new prop and nothing to turn on. A closed group, and a group with nothing to fold, are drawn as before.

- **As tall as there is room for:** an open group is at most as tall as what its list scrolls in shows, or the window where the page scrolls the list, and follows it when that changes. One that needs less takes less. Where one whole member and Hide do not fit together, it is as tall as it needs, as before.
- **It opens and closes in one movement, on the standard motion:** its height, and the list bringing its top into view. Pressed again on the way, it turns back. Its members stay drawn until it has closed. Only the list's own scroller moves, a scroll of the product's or the visitor's on the way has the list, and with reduced motion, or a duration scale of 0, it jumps. When the product holds `expanded`, it moves once the prop has changed.
- **At its last member the scroll goes on to the list,** so the next group is reached without Hide.
- **In AdaptiveMapShell's sheet Hide stays in view at every detent,** the peek included where it shows that much of the content, and the same member stays at the group's top as the sheet moves. Below the tallest detent the list cannot scroll, so there the members give way to Hide, down to less than one. A drag on the group is the sheet's below the tallest detent; at it, a drag down scrolls the group back, then the list, and only then pulls the sheet.
- **By keyboard, Escape goes from a member to Hide,** which says so (`aria-keyshortcuts`). A dialog around the list keeps its own Escape.
- **A selected result comes into view in its group,** and the group in the list. A group and a selected result both stay clear of what the list's scroller says a bar covers, with `scroll-padding`.
