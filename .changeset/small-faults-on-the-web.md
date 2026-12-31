---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Small faults are fixed. No prop is added or taken away, and two things look different at rest: an empty date or time, and a SplitButton without a fill.

- **DatePicker, DateRangePicker and TimePicker** write an empty field's "dd/mm/yyyy" in the hint's grey, as every other field does. It was the value's black. A date typed in part is in full ink, and the grey follows a value your code sets and a form's reset.
- **Combobox** opens on every option when it holds a choice, with the choice marked and in view. It opened on that choice alone, until its text was cleared. The click that brings the focus selects the choice's name, as Tab does, so the first letter typed replaces it; it was added to the name. A second click puts the caret, and words the visitor typed are never selected.
- **Listbox and MultiSelect** keep the list's room, 12, over the first row and under the last one when the arrow keys, Home or End reach it. The row stood on the list's edge.
- **MapEditToolbar** fits its items again when its field appears, goes or changes size. They ran past the end of the bar.
- **RadioGroup** is named by its `label`, so a screen reader says which question it asks. Your own `aria-label` or `aria-labelledby` still wins.
- **Dialog, Drawer, BottomSheet, Popover, Tooltip, Select, Menu and its submenus, and ContextMenu** no longer fade, zoom or slide, opening or closing, when the visitor asks for less motion, by the system's setting or `DesignConfigProvider`'s.
- **FeedbackCard**'s thanks no longer fade and grow in for that visitor either.
- **IconButton and FloatingActionButton** show their spinner in the icon's place while `isLoading`, 16 in the middle of a button that keeps its size, in a browser without `@scope` too. It stood beside the icon, both off the middle. A **Button** keeps its spinner before its words.
- **Breadcrumb** draws the `separator` you give it between the names, where a `BreadcrumbSeparator` has no children of its own. It was never drawn, and was written on the `nav` as an attribute.
- **SplitButton**, `ghost` or `link`, has a thin pale edge round the pair. It had no fill and no edge, so the line between its halves stood alone. It is no larger, and the other variants are as they were.
- **SplitButton**'s inner line, on a disabled `outline`, is as light as on every other variant. It was as dark as the button's edge, so the halves read as two buttons.
- **SplitButton**'s menu half, on a compact `outline`, is 32 wide as on every other variant. It was 33.
- **NumberInput**'s focus ring is whole. It ran under the two steppers and was cut at both sides.
- **FileUpload**'s hint, its size limit or your `emptyDescription`, is read with the drop area.
- **ImageField** keeps a picked image's URL until the image leaves `value`. It gave it back as Remove was pressed, so an image you kept, to ask first or to undo, showed broken. Focus moves on only once the image has left, never after a removal you refused or from what the visitor has gone on to.
- **POIDetailPanel** draws no empty band for a child that is `false`, as in `{open && <Hours />}`.
- **A small Button** (`size="sm"`) takes a press 44 wide on touch, however short its words. It is drawn as it was, and in a compact `DensityScope` the target is still the button's own box.
- **In forced colours** (Windows' high contrast), a filled Button has an edge, where its words stood alone, and SearchBar is one box, ringed when focused.
