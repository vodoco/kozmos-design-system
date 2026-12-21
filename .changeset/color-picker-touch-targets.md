---
"@kozmos-ds/styles": patch
"@kozmos-ds/react": patch
---

ColorPicker holds a 44 tap target for every control on a touch device (GAP-523), its look unchanged, as Calendar's days do (GAP-313). Under a coarse pointer at the touch density the swatch (32 × 32), the open button (36 × 36), the panel's format, value and palette controls (36 tall), the hue and opacity sliders (with their words, 44 tall in Chromium and 40 in WebKit) and the presets (32 tall) each take a 44 hit area centred on them, and the presets stand 12 apart instead of 8, so their targets meet and do not cross; a narrow panel can lose a column of presets. An `<input>` or a `<select>` draws no `::after`, so the swatch and each of the panel's fields now sit in a `<label>` that draws the target, and a press there reaches the control as a press on its label does (`.kozmos-color-picker-swatch-label` and `.kozmos-color-picker-target`; the recipes gain `COLOR_PICKER_SWATCH_LABEL_CLASS` and `COLOR_PICKER_TARGET_CLASS`, the presets' grid is the owned `.kozmos-color-picker-presets`, and the open button's place, 4 from the inline end, the owned `.kozmos-color-picker-toggle`).

A press on a label only focuses a `<select>` or a range: its list does not open and its value does not move. So each `<select>` and slider stands over its label's target, and a press or a finger's drag on its own box opens its list or moves it, while the rest of the 44 focuses it. The `<select>`s open from their own 36 and the sliders move from their own 20: neither can take more and draw as it does, and decision 288 keeps them so (GAP-525 rebuilds them on Kozmos's Select and Slider).

Under a fine pointer and under the compact mark nothing moves. Under a coarse pointer at the touch density only the presets move, 12 apart instead of 8, so an open panel grows by 4 for each row of them after the first; nothing else ColorPicker draws changes in Chromium, Firefox or WebKit, though Chromium may draw the colour area a few levels apart.
