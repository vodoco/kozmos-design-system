---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Under a mouse, three controls that drew no hover now draw the quiet buttons':
the hover fill, by its role, in both themes. AISearchButton draws it on the
disc inside its ring, and SaveLocationCard's note button as any quiet button
does. CategoryTile draws it on its icon's square, wherever on the tile the
pointer is, and a selected tile keeps its edge, its ring and its tint. A finger
draws none, and at rest each looks as it did.
