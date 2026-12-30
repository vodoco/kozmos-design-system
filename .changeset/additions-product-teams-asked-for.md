---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Additions product teams asked for. Each is off until you ask for it, but for one fix:

- **Tree:** with `metaPlacement="below"` a row's meta stands 4 under its name. It stood straight under it, so a Tag there touched the name. Such a row is 4 taller; a row with no meta is as tall as it was.
- **NavigationItem:** `badgeVariant="count"` or `"dot"` draws a rail item's `badge` on its icon's corner, where it was a line under the label. A count reads "3" or "99+" and never covers the icon; a dot stands for the words you give in `badge`. Both are read after the item's name.
- **Table:** `density="compact"` pads a cell by 8 above and below its words, not 16, so a row of one line is 36, not 52. **An app that is compact today will see this:** a Table given no `density` follows the density it is in, as a Button does, so in a compact ThemeProvider or DensityScope its rows and header get shorter. Pass `density="default"` to keep one roomy.
- **Rating:** `size="sm"` draws the marks for a line of small controls, each 44 to press on touch and 28 in compact density, and `thumbsUpFirst` draws thumbs up before down. The values keep their meaning, 1 down and 2 up, and the arrow keys follow the order drawn.
- **Dialog and Icon:** `tone` on DialogHeader says what the dialog is about: `warning`, for what may be lost, such as changes that are not saved, `critical`, `success` or `info`. The status's mark stands before the title and a tint of its colour fades out behind it, in the title's area alone. A screen reader hears "Warning", "Critical", "Success" or "Information" before the title, in your language with `toneLabel`. Icon takes `color="warning"`, the same ink.
- **Tree:** `checkDisabled` on an item of a `checkable` tree turns off its check alone. The row still opens and takes focus, so its rows can be reached; `disabled` closes the whole row, as before. A screen reader hears that the check is off, and no parent counts it.
- **ResizeHandle** is new: the edge of a side panel, dragged to resize it. Put it between the panel and your page, pass `min` and `max`, and give the panel the width it says in `onValueChange`; `onValueCommit` says it once, when the drag is done. It works by mouse, by finger and by the arrow keys, Home and End. With `collapsible` a drag past half the least width, a press or Enter puts the panel away, and a press or Enter brings it back as wide as it was.
- **ContextMenu:** `header` on ContextMenuContent holds the picker of what the menu acts on, a Combobox or a Select, for when several things lie under the pointer. It takes the focus as the menu opens; the down arrow goes to the first item and the up arrow back. Choosing leaves the menu open and Escape closes it. Name the menu for the one chosen with `aria-label`, and a screen reader hears the new name once. The header is outside the menu's items, where a field may stand. A menu without one is as it was.
