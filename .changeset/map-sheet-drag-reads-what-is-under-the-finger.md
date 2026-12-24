---
"@kozmos-ds/react": patch
---

AdaptiveMapShell's sheet and a finger, put right in four places. There is no new prop.

- **On an iPhone, and in Firefox, the sheet's list scrolls once the sheet has grown.** The shell asked for a `touch-action` only Chromium knows, and the others kept the one before it, which held the list still: only a sheet that started at its tallest detent could be scrolled by a finger.
- **A drag down is read off what is under the finger.** At the tallest detent anything in the content that scrolls, a box of the product's own included, is scrolled back first, then the content, and only then is the sheet pulled. Below it a drag is the sheet's, in such a box too, where Chromium scrolled the box instead. A box that scrolls sideways still does, at every detent.
- **The grip pulls the sheet however far its content has scrolled,** as the header does.
- **A menu or a dialog the content draws outside the sheet** no longer moves the sheet when it is dragged.
