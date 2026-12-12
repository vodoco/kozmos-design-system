---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Review fixes to the unreleased Dialog close, Notice dismiss and step status (decisions 243 to 245):

- Over a header's media inside the padding, as over bled media, Dialog's close sits on the dialog's surface, so its
  grey × no longer lies on the picture.
- With `showClose={false}` the dialog's title keeps no room for a close and takes the full width, as on iOS, Android
  and in Figma.
- Dialog's close is named "Close dialog" by default (`closeLabel`), as Drawer's is "Close drawer"; it was "Close".
- Notice's close sits 16 from what is drawn before it and flush with the row's end, as on iOS, Android and in Figma;
  its 44 target still stops at More's edge, and the row keeps its height.
- A running step sets only its own title semibold: a List of sub-steps inside a running row keeps its titles medium.

Vue's `KozmosDialog`, `KozmosNotice` and `KozmosListItem` take the same.
