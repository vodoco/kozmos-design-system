---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

`DialogContent` takes `showClose`, true by default, as `DrawerContent` does (decision 245, GAP-360). A dialog its own
buttons close, such as a confirmation's Keep it and Delete, passes `showClose={false}`: no close is drawn, and Escape
and a `DialogClose` in the footer still close it, giving focus back to the trigger.

Every Dialog's close changes look: it is now Drawer's and BottomSheet's, borderless and clear, its glyph 16 in muted
grey and filled on hover, with the same 44 target in the same place, 24 in on the title's first line. It was an
outline `IconButton`. It is a plain button named by visually hidden words (`closeLabel`, "Close dialog" by default,
as Drawer's is "Close drawer"), and no longer carries the IconButton's `kozmos-button` classes; over a header's media,
bled or inside the padding, it sits on the dialog's surface. With `showClose={false}` the title takes the full width. The recipe exports `MODAL_CLOSE_CLASS`, the one close both draw from.
