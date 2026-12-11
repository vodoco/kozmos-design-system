---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Radix moves, every primitive together, to its 30 June 2026 releases (the owner's rulings of 9 and 10 Dec), from the
pins of 0.18.0: Dialog, Popover and Toast 1.1.18, 1.1.18 and 1.2.18, DropdownMenu 2.1.19, ContextMenu 2.3.2, Select
2.3.2, RadioGroup 1.4.2, Slot 1.3.0 and the rest of the set, each at one version. Its 15 June releases, which made
these changes, broke an app's type-checking (`react-primitive` 2.1.6 declared `--radix-*` style keys twice for a
node16 or nodenext app, TS2374); their 30 June patches take that out. What an app sees:

- **A press outside a Popover, a Dialog or a Drawer closes it on the click that ends it**, not as the press starts
  (Radix's DismissableLayer 1.1.13). `onPointerDownOutside` and `onInteractOutside` are called then, with the press's
  `pointerdown` as `originalEvent`. A press whose events something outside stopped on their way (a toast, a map that
  takes its own drags) closes nothing, and focus moving outside while the press is held does not close it either. A
  touch press was already heard on its click. Tests that close one with `fireEvent.pointerDown` alone need the whole
  press: `pointerDown`, `pointerUp`, then `click`.
- **SegmentedControl is a `radiogroup` of `radio` segments**, as Radix's single-choice ToggleGroup (1.1.13) now draws
  itself; it was a `group`. Queries by role change from `group` to `radiogroup`.
- **A trigger names what it opens in `aria-controls` only while it is open**: Dialog, Drawer, Popover, Menu,
  ContextMenu, a submenu's row and Accordion's triggers. Select's trigger still names its listbox open or closed
  (GAP-337).
- **A popper's anchor says where its content was placed**, in `data-radix-popper-side` and `data-radix-popper-align`,
  while the content is drawn: a Popover's, a Menu's or a Select's trigger, a Tooltip's, a submenu's row, and the field
  of a Combobox or a MultiSelect.
- **ContextMenu takes `open` and `onOpenChange`**, so an app can hold its state.
- **SelectContent takes `forceMount`**, to stay drawn while closed for an exit an app animates.
- **A part drawn `asChild`, or a portal, throws for children that are not one element** (Radix's Slot 1.3), where it
  drew nothing before: give it one element.
- **RadioGroupItem's own `checked` is deprecated and ignored**: the group's value alone chooses an item, as Radix's
  RadioGroup 1.4.1 decides it (it was an override in 1.3). Kozmos no longer hands it to Radix, which would write it on
  the button as an attribute.
- **Types.** DialogContent, PopoverContent and DrawerContent do not take Radix's new `deferPointerDownOutside`, which
  their content always sets. MenuSubContent and ContextMenuSubContent do not take Radix's new `align`: a submenu stays
  aligned at its row's start, as Vue's Reka UI holds it.
- **A popover, a menu or a TourStep closing inside a Dialog gives focus back as it says it does** (to what had focus
  as it opened, or its anchor), where the Dialog's content used to take it first: Radix's focus scopes no longer
  re-stack on each render (their 30 June refs), so the Dialog's stays paused under the closing one until it is gone.
- The form's hidden input of a Switch or a radio keeps the state it was drawn with as its default (`checked`
  attribute), what a form's reset returns to; Select's hidden native select draws its empty option as chosen while no
  value is.
