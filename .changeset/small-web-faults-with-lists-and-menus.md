---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

A selectable `Table`'s checkbox stands 16 before its row's first words at any width. The column of checkboxes took a share of the table's spare width, so the words started 35 after the box in a narrow table and 171 in a wide one. A width you give the cell, by a `w-` class or a style, still wins. Right to left, the box is 16 in from the table's edge, where it was at the edge, and a column's header starts where its words start.

A side `NavigationItem`'s words start beside its icon right to left. They stood at the row's far end.

A `Button` of `size="icon"` shows its spinner in its icon's place while `isLoading`, as `IconButton` does. The two stood side by side, both off the middle.

A disabled row that would open another menu, `MenuSubTrigger` or `ContextMenuSubTrigger`, is drawn in the disabled grey, as every other disabled row is, and takes no pointer. It was drawn as a row that works.

A `Toast` has 24 on every side of what it holds, its line of 1 in it, as in Figma and on the phones: it is 2 less tall, and its action and its cross stand 1 nearer its end. The cross of `ToastClose` is the muted grey of every other close, `foreground/400`; it was half of the ink. `disabled`, it takes no press.

A `Tree` row with actions is as tall as the rows beside it. With small `IconButton`s, 44 each, in `renderActions`, it was 56 where the others were 40, or 44 on touch; it is 44 now. On touch such buttons stand 44 apart, as on the phones, where they were 60; the first one's target begins where what stands before it ends, and the last one's ends where the row does. An action of 28 stands where it did.

A row that opens another menu, `MenuSubTrigger` or `ContextMenuSubTrigger`, has white words while it is chosen and while its menu is open, as every other chosen row has. They stayed black on the blue, 3.7 to 1.
