---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

ColorPicker holds a 44 tap target for every control on a touch device (GAP-523), as Calendar's days do (GAP-313), and a press on a target presses its control. Under a coarse pointer at the touch density:

- **The open button (36 × 36) and the presets (32 tall)** each take a 44 hit area centred on them, their own `::after`. The presets stand 12 apart instead of 8, so their targets meet and do not cross; a narrow panel can lose a column of presets.
- **The swatch (32 × 32) and the panel's text and number fields (36 tall)** sit in a `<label>` whose `::after` is the target, since an `<input>` draws no `::after` (`.kozmos-color-picker-swatch-label` and `.kozmos-color-picker-target`; the recipes gain `COLOR_PICKER_SWATCH_LABEL_CLASS` and `COLOR_PICKER_TARGET_CLASS`). A press there focuses a field, a field's own activation, and forwards its click to the swatch. Chromium's touch adjustment, on Android, counts no pseudo-element and judges a text field by the line its text is typed on, so a finger's press over a field's top edge, to 2 px inside it, goes to the control above (the Opacity slider, or for Opacity's value the format `<select>`), and one 5 to 6 px past the swatch's end focuses the field's text.
- **The format and palette `<select>`s and the hue and opacity sliders** hold the target in their own box, since a press on a label only focuses a `<select>` or a range: its list does not open and its value does not move.
  - Each `<select>` is 44 tall and draws nothing itself. Its label draws the 36 box it fills, with its edge, its fill and its focus ring, in a `::before`.
  - Each slider's range takes 24 of padding round its 20, 16 over its words and 8 below, draws its fill in its content box alone and gives the room back below. Its label holds that room (`display: flow-root`), so it ends at the 20, and draws the range's focus ring round the 20.

Other owned classes: the presets' grid is `.kozmos-color-picker-presets`, and the open button's place, 4 from the inline end, is `.kozmos-color-picker-toggle`.

Under a fine pointer ColorPicker draws as before. Under a coarse pointer, at either density, what the `<select>`s and sliders draw moves: their focus ring is their label's, an `outline: auto` in the text colour at the engine's width, not the control's own ring; Chromium's and WebKit's slider track is drawn about 3 px higher against its thumb; WebKit's `<select>`s take the fields' round box for their own corners; and a disabled `<select>`'s edge and fill are no longer faded with it.
