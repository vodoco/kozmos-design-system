---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

ColorPicker holds a 44 tap target for every control on a touch device (GAP-523), its look unchanged, as Calendar's days do (GAP-313). Under a coarse pointer at the touch density the swatch (32 × 32), the open button (36 × 36), the panel's format, value and palette controls (36 tall), the hue and opacity sliders (with their words, 44 tall in Chromium and 40 in WebKit) and the presets (32 tall) each take a 44 hit area centred on them, and the presets stand 12 apart instead of 8, so their targets meet and do not cross; a narrow panel can lose a column of presets. An `<input>` or a `<select>` draws no `::after`, so the swatch and each of the panel's fields now sit in a `<label>` that draws the target, and a press there reaches the control as a press on its label does (`.kozmos-color-picker-swatch-label` and `.kozmos-color-picker-target`; the recipes gain `COLOR_PICKER_SWATCH_LABEL_CLASS` and `COLOR_PICKER_TARGET_CLASS`, and the presets' grid is the owned `.kozmos-color-picker-presets`). Under a fine pointer and under the compact mark nothing moves: ColorPicker draws as before, pixel for pixel.
