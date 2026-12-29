---
"@kozmos-ds/react": minor
"@kozmos-ds/styles": minor
---

Everything disabled is drawn in one grey and never faded, every read-only field is grey, and Rating's stars are easier to press. No prop changes. Three to look for in your own screens:

- **Rating's stars are 44 apart, under a mouse as on touch.** Each star to choose is a target of 44 by 44 with the star, still 24, in its middle, so five are 220 wide and 44 tall; under a mouse they were 136 by 24. Where a longer scale has less room than it needs, ten stars on a phone, they go on to a second row. A read-only rating is as it was, and so are the thumbs.
- **A read-only field is filled grey**, the disabled field's fill, with its value in full ink: Input, PasswordInput, Textarea, NumberInput, OTPInput, Search, Combobox, MultiSelect, ChipInput, ColorPicker and the date and time fields. It was white, as a field you can type in is. SearchBar stays white.
- **A disabled part shows no colour of its own.** A chosen Checkbox, Radio, Switch, Chip, ToggleButton or day was a pale blue; it is grey. A chip or a tile with a category's or an emotion's colour is grey too.

What a disabled part is drawn with: the fill, the words and the icons of a disabled Button, `--semantics-disabled-fill` and `--semantics-disabled-foreground`, with the subtle border. A field keeps its own border. If you theme those two tokens, the controls follow. A few parts take the grey beside them, from the background and foreground scales: a chosen segment, a switch that is on, a radio's dot, a slider's range and ring, a lone disabled tab, and a ToggleButton that is not pressed. By part:

- **Fields:** Textarea and Select were white at half strength; they are filled grey as the others are. A field's label and the message under it stay as they are, as before. A colour field's swatch shows its colour in full.
- **Checkbox, Radio, their cards and tiles, and RouteOptionCard:** not chosen, no fill and a pale edge; chosen, filled grey.
- **Switch:** pale off, a step darker on.
- **SegmentedControl:** the chosen segment is a step darker than its track.
- **NumberInput:** its two steppers take the field's fill, so a mixed number's are white and a disabled or read-only one's grey.
- **Calendar, DatePicker and DateRangePicker:** a month arrow that works is in full ink, with the hover fill under a mouse, and one at its limit is grey; both were grey, the second faded; a disabled calendar's days are grey, the chosen one filled grey.
- **Listbox, Menu, Tabs, Tree, NavigationItem, Slider, FileUpload, LanguageSwitcher, CategoryTile, LocationPin and a POIResultCard that cannot be chosen:** grey words and icons at full strength, a menu row's shortcut too. A logo or a photo in one is still dimmed.

In Windows' high contrast mode, which keeps only the system's own colours, everything disabled is the system's grey.

A stylesheet of yours that undid the old fading, `disabled:opacity-100` on a Kozmos control, does nothing now and can go.
