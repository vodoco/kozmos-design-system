---
"@kozmos-ds/react": patch
---

A controlled ColorPicker's hex field, and its panel's Hex value field, keep what is typed while it is not yet a colour (GAP-318), as an uncontrolled one does, and call `onValueChange` once the text is a whole hex colour. A controlled field showed `value` alone, so every partial text was refused and put back: deleting one character of `#135BEC`, or typing `#0`, left `#135BEC`, and a controlled colour could only be pasted whole or chosen in the panel. The colour the swatch, the panel and `onValueChange` use is still the owner's: a whole colour the owner does not take is put back, and a colour the owner sets, or one chosen in the panel, replaces what was typed, which does not come back if the owner's first colour does. The recipes gain `colorPickerFieldText` and its `ColorPickerDraft`, which `@kozmos-ds/vue` draws the same field from.
