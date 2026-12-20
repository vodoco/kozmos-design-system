---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

ColorPicker holds a 44 tap target for every control on a touch device (GAP-523), its look unchanged, as Calendar's days do (GAP-313), and a press anywhere on a target presses its control. Under a coarse pointer at the touch density:

- **The open button (36 × 36) and the presets (32 tall)** each take a 44 hit area centred on them. The presets stand 12 apart instead of 8, so their targets meet and do not cross; a narrow panel can lose a column of presets.
- **The swatch (32 × 32) and the panel's text and number fields (36 tall)** sit in a `<label>` that draws the target, since an `<input>` draws no `::after`. A press on a label focuses a field, which is a field's own activation, and forwards its click to the swatch (`.kozmos-color-picker-swatch-label` and `.kozmos-color-picker-target`; the recipes gain `COLOR_PICKER_SWATCH_LABEL_CLASS` and `COLOR_PICKER_TARGET_CLASS`).
- **The format and palette `<select>`s and the hue and opacity sliders** hold the target in their own box. A press on a label only focuses a `<select>` or a range: its list does not open and its value does not move.
  - Each `<select>` is 44 tall and draws nothing itself. Its label draws the 36 box it fills, with its edge, its fill and its focus ring.
  - Each slider's range takes 24 of padding round its 20, 16 over its words and 8 below. It draws its fill in its content box alone and gives the room back, and its label draws its focus ring round the 20. The sliders' label no longer carries `kozmos-color-picker-target`.

Other owned classes: the presets' grid is `.kozmos-color-picker-presets`, and the open button's place, 4 from the inline end, is `.kozmos-color-picker-toggle`. Under a fine pointer and under the compact mark nothing moves: ColorPicker draws as before, pixel for pixel, at rest, focused and disabled.
