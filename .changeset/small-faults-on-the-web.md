---
"@kozmos-ds/react": patch
"@kozmos-ds/styles": patch
---

Ten small faults are fixed. No prop changes, and one thing looks different at rest: an empty date or time.

- **DatePicker, DateRangePicker and TimePicker** write an empty field's "dd/mm/yyyy" in the hint's grey, as every other field does. It was the value's black. A date typed in part is in full ink, and the grey follows a value your code sets and a form's reset.
- **Combobox** opens on every option when it holds a choice, with the choice marked and in view. It opened on that choice alone, until its text was cleared.
- **MapEditToolbar** fits its items again when its field appears, goes or changes size. They ran past the end of the bar.
- **RadioGroup** is named by its `label`, so a screen reader says which question it asks. Your own `aria-label` or `aria-labelledby` still wins.
- **Select, Menu and its submenus, and ContextMenu** no longer fade and zoom in when the visitor asks for less motion, by the system's setting or `DesignConfigProvider`'s.
- **FileUpload**'s hint, its size limit or your `emptyDescription`, is read with the drop area.
- **ImageField** keeps a picked image's URL until the image leaves `value`. It gave it back as Remove was pressed, so an image you kept, to ask first or to undo, showed broken.
- **POIDetailPanel** draws no empty band for a child that is `false`, as in `{open && <Hours />}`.
- **A small Button** (`size="sm"`) takes a press 44 wide on touch, however short its words. It is drawn as it was, and in a compact `DensityScope` the target is still the button's own box.
- **In forced colours** (Windows' high contrast), a filled Button has an edge, where its words stood alone, and SearchBar is one box, ringed when focused.
